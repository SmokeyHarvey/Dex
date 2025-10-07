/**
 * Direct SushiSwap Integration
 * ---------------------------
 * This provides a fallback that uses SushiSwap directly without our contract
 * for testing purposes when the contract integration fails.
 */

import { getSwap } from 'sushi/evm'
import { ChainId } from 'sushi'
import type { Hex } from 'viem'
import { parseUnits, formatUnits, encodeFunctionData } from 'viem'
import { erc20Abi } from 'viem'

// ---------- CONFIG ----------
export const FEE_BPS = BigInt(process.env.NEXT_PUBLIC_FEE_BPS || 20) // 0.2%
export const FEE_RECEIVER = process.env.NEXT_PUBLIC_FEE_RECEIVER || '0x000000000000000000000000000000000000dead'
export const DEFAULT_SLIPPAGE = Number(process.env.NEXT_PUBLIC_SLIPPAGE || 0.01) // 1%

// ---------- TYPES ----------
export interface DirectSushiParams {
  chainId: number
  tokenIn: `0x${string}`
  tokenOut: `0x${string}`
  sender: `0x${string}`
  amount: bigint
  maxSlippage?: number
}

export interface DirectSushiResult {
  to: `0x${string}`
  data: Hex
  value: string
  platformFee: bigint
  feeReceiver: `0x${string}`
  estimatedOut: bigint
  priceImpact: number
  needsApproval: boolean
  approvalTx?: {
    to: `0x${string}`
    data: Hex
    value: string
  }
  isDirectSushi: boolean
}

// Map chain ID to SushiSwap ChainId
function getSushiChainId(chainId: number): ChainId {
  if (chainId === 1) {
    return ChainId.ETHEREUM
  }
  if (chainId === 8453) {
    return ChainId.BASE
  }
  return chainId as ChainId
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
export async function getDirectSushiSwap(params: DirectSushiParams): Promise<DirectSushiResult> {
  const {
    chainId,
    tokenIn,
    tokenOut,
    sender,
    amount,
    maxSlippage = DEFAULT_SLIPPAGE,
  } = params

  console.log('[DirectSushi] Creating direct SushiSwap transaction:', {
    chainId,
    tokenIn,
    tokenOut,
    amount: amount.toString(),
    maxSlippage,
  })

  // Calculate fee (0.2% of input amount)
  const feeAmount = (amount * FEE_BPS) / 10_000n
  const swapAmount = amount - feeAmount

  // Get SushiSwap quote for the reduced amount (after fee)
  let swapRes
  try {
    swapRes = await getSwap({
      chainId: getSushiChainId(chainId),
      tokenIn,
      tokenOut,
      sender,
      amount: swapAmount, // Use reduced amount for actual swap
      maxSlippage,
    })
  } catch (err: any) {
    console.error('[DirectSushi] SushiSwap error:', err)
    throw new Error(`Failed to fetch quote: ${err.message}`)
  }

  if (!swapRes || swapRes.status !== 'Success') {
    throw new Error('Swap quote unsuccessful')
  }

  const { tx } = swapRes
  const isNativeSwap = tokenIn === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'

  // Check if approval is needed (for the full amount to SushiSwap router)
  const needsApproval = !isNativeSwap && await checkTokenApproval(tokenIn, tx.to, sender, amount)
  
  let approvalTx = undefined
  if (needsApproval) {
    approvalTx = await generateApprovalTx(tokenIn, tx.to, amount)
  }

  // For direct SushiSwap, we need to handle fees differently
  // For ETH swaps: send full amount to SushiSwap, then send fee separately
  // For ERC-20 swaps: send reduced amount to SushiSwap, fee handled by approval
  let finalValue = tx.value || '0'
  let finalData = tx.data
  
  if (isNativeSwap) {
    // ETH swap: send full amount to SushiSwap (fee will be handled by separate transaction)
    finalValue = amount.toString()
  } else {
    // ERC-20 swap: send reduced amount to SushiSwap
    finalValue = '0'
  }

  const result: DirectSushiResult = {
    to: tx.to,
    data: finalData,
    value: finalValue,
    platformFee: feeAmount,
    feeReceiver: FEE_RECEIVER as `0x${string}`,
    estimatedOut: swapRes.assumedAmountOut ? BigInt(swapRes.assumedAmountOut) : 0n,
    priceImpact: swapRes.priceImpact || 0,
    needsApproval,
    approvalTx,
    isDirectSushi: true,
  }

  console.log('[DirectSushi] Direct SushiSwap transaction created:', {
    to: tx.to,
    value: tx.value || '0',
    feeAmount: formatUnits(feeAmount, 18),
    estimatedOut: formatUnits(result.estimatedOut, 18),
    needsApproval,
  })

  return result
}
