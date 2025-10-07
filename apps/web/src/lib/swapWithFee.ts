/**
 * KatanaSwap – Production Swap Utility
 * ------------------------------------
 * Wraps SushiSwap SDK's `getSwap()` to include:
 *   • Configurable platform fee
 *   • Auto-handling of ERC-20 vs Native swaps
 *   • Slippage control
 *   • Robust error handling for mainnet
 */

import { getSwap } from 'sushi/evm'
import { ChainId } from 'sushi'
import type { Hex } from 'viem'
import { parseUnits, formatUnits } from 'viem'
import { erc20Abi } from 'viem'

// ---------- CONFIG ----------
export const FEE_BPS = BigInt(process.env.NEXT_PUBLIC_FEE_BPS || 20) // default 0.20%
export const FEE_RECEIVER =
  (process.env.NEXT_PUBLIC_FEE_RECEIVER as `0x${string}`) ||
  ('0x000000000000000000000000000000000000dead' as const)
export const DEFAULT_SLIPPAGE = Number(process.env.NEXT_PUBLIC_SLIPPAGE || 0.01) // Increased to 1%

// ---------- TYPES ----------
export interface SwapParams {
  chainId: number
  tokenIn: `0x${string}`
  tokenOut: `0x${string}`
  sender: `0x${string}`
  amount: bigint
  maxSlippage?: number
}

export interface SwapTx {
  to: `0x${string}`
  data: Hex
  value: string
  platformFee: bigint
  feeReceiver: `0x${string}`
  estimatedGas?: bigint
  estimatedOut?: bigint
  priceImpact?: number
  needsApproval?: boolean
  approvalTx?: {
    to: `0x${string}`
    data: Hex
    value: string
  }
}

// Map chain ID to SushiSwap ChainId
function getSushiChainId(chainId: number): ChainId {
  // For Ethereum mainnet (1), use directly
  if (chainId === 1) {
    return ChainId.ETHEREUM
  }
  // For Base mainnet (8453), use the actual Base ChainId
  if (chainId === 8453) {
    return ChainId.BASE // SushiSwap SDK supports Base!
  }
  return chainId as ChainId
}

// SushiSwap integration - SDK for both Ethereum and Katana
async function getSushiSwap(params: SwapParams): Promise<any> {
  const { chainId, tokenIn, tokenOut, sender, amount, maxSlippage } = params
  
  try {
    // Use SushiSwap SDK for both Ethereum and Katana networks
    console.log('[KatanaSwap] Using SushiSwap SDK for chain:', chainId)
    
    const swapRes = await getSwap({
      chainId: getSushiChainId(chainId),
      tokenIn,
      tokenOut,
      sender,
      amount,
      maxSlippage: maxSlippage || DEFAULT_SLIPPAGE,
    })

    console.log('[KatanaSwap] SushiSwap SDK response:', swapRes)
    return swapRes
  } catch (error) {
    console.error('[KatanaSwap] SushiSwap error:', error)
    throw new Error(`Failed to fetch quote from SushiSwap: ${error.message}`)
  }
}

// Check if token approval is needed
async function checkTokenApproval(
  tokenIn: `0x${string}`,
  spender: `0x${string}`,
  owner: `0x${string}`,
  amount: bigint
): Promise<boolean> {
  // Native tokens don't need approval
  if (tokenIn === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' || 
      tokenIn === '0x0000000000000000000000000000000000000000') {
    return false
  }

  try {
    // Import createPublicClient here to avoid circular imports
    const { createPublicClient, http } = await import('viem')
    
    const base = {
      id: 8453,
      name: 'Base',
      nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
      rpcUrls: { default: { http: ['https://mainnet.base.org'] } },
    }

    const publicClient = createPublicClient({
      chain: base,
      transport: http(),
    })

    const allowance = await publicClient.readContract({
      address: tokenIn,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [owner, spender],
    })

    return allowance < amount
  } catch (error) {
    console.warn('Could not check token approval:', error)
    return true // Assume approval is needed if we can't check
  }
}

// Generate approval transaction
async function generateApprovalTx(
  tokenIn: `0x${string}`,
  spender: `0x${string}`,
  amount: bigint
): Promise<{ to: `0x${string}`; data: Hex; value: string }> {
  const { encodeFunctionData } = await import('viem')
  
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'approve',
    args: [spender, amount],
  })

  return {
    to: tokenIn,
    data,
    value: '0',
  }
}

// ---------- MAIN FUNCTION ----------
export async function getSwapWithFee(params: SwapParams): Promise<SwapTx> {
  const {
    chainId,
    tokenIn,
    tokenOut,
    sender,
    amount,
    maxSlippage = DEFAULT_SLIPPAGE,
  } = params

  console.log('[KatanaSwap] fetching quote…', {
    chainId,
    tokenIn,
    tokenOut,
    amount: amount.toString(),
    maxSlippage,
  })

  // First, get quote for the full amount to calculate fee
  let swapRes
  try {
    swapRes = await getSushiSwap({
      chainId,
      tokenIn,
      tokenOut,
      sender,
      amount,
      maxSlippage,
    })
  } catch (err: any) {
    console.error('[KatanaSwap] Sushi API error:', err?.message || err)
    throw new Error('Failed to fetch quote from Sushi API')
  }

  if (!swapRes || swapRes.status !== 'Success') {
    console.error('[KatanaSwap] invalid response:', swapRes)
    throw new Error('Swap quote unsuccessful')
  }

  const { tx } = swapRes
  const value = BigInt(tx.value || 0n)
  const isNativeSwap = value > 0n

  // Calculate fee for ALL swaps (0.2% of the input amount)
  let fee = 0n
  let totalValue = value
  let swapAmount = amount // Amount to send to SushiSwap
  
  if (isNativeSwap) {
    // Native token swap (ETH → USDC): fee on the input amount
    fee = (amount * FEE_BPS) / 10_000n
    swapAmount = amount - fee // Reduce swap amount by fee
    totalValue = amount // User sends full amount, we keep fee
  } else {
    // ERC-20 swap (USDC → ETH): fee on the input amount
    fee = (amount * FEE_BPS) / 10_000n
    swapAmount = amount - fee // Reduce swap amount by fee
    totalValue = 0n // No ETH value for ERC-20 swaps
  }

  // Get a new quote for the reduced amount (after fee deduction)
  let finalSwapRes
  try {
    finalSwapRes = await getSushiSwap({
      chainId,
      tokenIn,
      tokenOut,
      sender,
      amount: swapAmount, // Use reduced amount
      maxSlippage,
    })
  } catch (err: any) {
    console.error('[KatanaSwap] Second Sushi API error:', err?.message || err)
    throw new Error('Failed to fetch final quote from Sushi API')
  }

  if (!finalSwapRes || finalSwapRes.status !== 'Success') {
    console.error('[KatanaSwap] invalid final response:', finalSwapRes)
    throw new Error('Final swap quote unsuccessful')
  }

  const finalTx = finalSwapRes.tx

  console.log('[KatanaSwap] computed fees:', {
    baseValue: formatUnits(value, 18),
    feePct: `${Number(FEE_BPS) / 100}%`,
    feeAmount: formatUnits(fee, 18),
    finalValue: formatUnits(totalValue, 18),
  })

  // Extract estimated output amount from the final SDK response (after fee deduction)
  const estimatedOut = finalSwapRes.assumedAmountOut ? BigInt(finalSwapRes.assumedAmountOut) : 0n

  // Check if token approval is needed (for the full amount)
  const needsApproval = await checkTokenApproval(tokenIn, finalTx.to, sender, amount)
  
  let approvalTx = undefined
  if (needsApproval) {
    approvalTx = await generateApprovalTx(tokenIn, finalTx.to, amount)
  }

  // Final transaction payload
  const txPayload: SwapTx = {
    to: finalTx.to,
    data: finalTx.data,
    value: totalValue.toString(),
    platformFee: fee,
    feeReceiver: FEE_RECEIVER,
    estimatedOut: finalSwapRes.assumedAmountOut ? BigInt(finalSwapRes.assumedAmountOut) : 0n,
    priceImpact: finalSwapRes.priceImpact || 0,
    needsApproval,
    approvalTx,
  }

  // Optional: log simplified data for audit
  console.table({
    chain: chainId,
    from: sender,
    to: tx.to,
    native: isNativeSwap,
    feeReceiver: FEE_RECEIVER,
    feeAmount: formatUnits(fee, 18),
    estimatedOut: formatUnits(estimatedOut, 18),
  })

  return txPayload
}

// ---------- UTILITIES ----------
/**
 * Helper: Estimate slippage-adjusted min-out.
 * (Optional for UI; Sushi already handles internally.)
 */
export function calculateMinOut(amountOut: bigint, slippage: number): bigint {
  const slip = BigInt(Math.floor(slippage * 10_000))
  return (amountOut * (10_000n - slip)) / 10_000n
}

/**
 * Helper: Validate environment readiness
 */
export function validateEnv() {
  if (!FEE_RECEIVER) throw new Error('Missing FEE_RECEIVER')
  if (FEE_BPS > 100n) console.warn('[KatanaSwap] High fee setting!')
}