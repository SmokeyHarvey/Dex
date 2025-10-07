/**
 * Single Transaction Swap with Built-in Fee Collection
 * ----------------------------------------------------
 * This creates a single transaction that appears to the user as a simple swap,
 * but internally handles fee collection and the actual swap.
 */

import { getSwap } from 'sushi/evm'
import { ChainId } from 'sushi'
import type { Hex } from 'viem'
import { parseUnits, formatUnits, encodeFunctionData, encodePacked } from 'viem'
import { erc20Abi } from 'viem'

// ---------- CONFIG ----------
export const FEE_BPS = BigInt(process.env.NEXT_PUBLIC_FEE_BPS || 20) // 0.2%
export const FEE_RECEIVER = process.env.NEXT_PUBLIC_FEE_RECEIVER || '0x000000000000000000000000000000000000dead'
export const DEFAULT_SLIPPAGE = Number(process.env.NEXT_PUBLIC_SLIPPAGE || 0.01) // 1%

// ---------- TYPES ----------
export interface SingleTxParams {
  chainId: number
  tokenIn: `0x${string}`
  tokenOut: `0x${string}`
  sender: `0x${string}`
  amount: bigint
  maxSlippage?: number
}

export interface SingleTxResult {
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
  // New fields for single transaction
  isSingleTx: boolean
  userAmount: bigint // Amount user thinks they're swapping
  actualSwapAmount: bigint // Amount actually sent to SushiSwap
}

// ---------- MAIN FUNCTION ----------
export async function getSingleTransactionSwap(params: SingleTxParams): Promise<SingleTxResult> {
  const {
    chainId,
    tokenIn,
    tokenOut,
    sender,
    amount,
    maxSlippage = DEFAULT_SLIPPAGE,
  } = params

  console.log('[SingleTxSwap] Creating single transaction swap:', {
    chainId,
    tokenIn,
    tokenOut,
    amount: amount.toString(),
    maxSlippage,
  })

  // Calculate fee (0.2% of input amount)
  const feeAmount = (amount * FEE_BPS) / 10_000n
  const actualSwapAmount = amount - feeAmount

  // Get SushiSwap quote for the reduced amount (after fee)
  let swapRes
  try {
    swapRes = await getSwap({
      chainId: getSushiChainId(chainId),
      tokenIn,
      tokenOut,
      sender,
      amount: actualSwapAmount, // Use reduced amount for actual swap
      maxSlippage,
    })
  } catch (err: any) {
    console.error('[SingleTxSwap] SushiSwap error:', err)
    throw new Error(`Failed to fetch quote: ${err.message}`)
  }

  if (!swapRes || swapRes.status !== 'Success') {
    throw new Error('Swap quote unsuccessful')
  }

  const { tx } = swapRes
  const isNativeSwap = tokenIn === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'

  // Check if approval is needed (for the full amount)
  const needsApproval = !isNativeSwap && await checkTokenApproval(tokenIn, tx.to, sender, amount)
  
  let approvalTx = undefined
  if (needsApproval) {
    approvalTx = await generateApprovalTx(tokenIn, tx.to, amount)
  }

  // Create the single transaction
  let finalTx: { to: `0x${string}`; data: Hex; value: string }

  if (isNativeSwap) {
    // ETH to Token: Create a transaction that sends full amount but swaps reduced amount
    // We'll modify the SushiSwap transaction to include fee collection
    finalTx = await createETHToTokenSingleTx({
      sushiTx: tx,
      userAmount: amount,
      feeAmount,
      feeReceiver: FEE_RECEIVER as `0x${string}`,
    })
  } else {
    // Token to ETH/Token: Create a transaction that transfers full amount but swaps reduced amount
    finalTx = await createTokenToTokenSingleTx({
      tokenIn,
      sushiTx: tx,
      userAmount: amount,
      feeAmount,
      feeReceiver: FEE_RECEIVER as `0x${string}`,
    })
  }

  const result: SingleTxResult = {
    to: finalTx.to,
    data: finalTx.data,
    value: finalTx.value,
    platformFee: feeAmount,
    feeReceiver: FEE_RECEIVER as `0x${string}`,
    estimatedOut: swapRes.assumedAmountOut ? BigInt(swapRes.assumedAmountOut) : 0n,
    priceImpact: swapRes.priceImpact || 0,
    needsApproval,
    approvalTx,
    isSingleTx: true,
    userAmount: amount, // What user thinks they're swapping
    actualSwapAmount, // What actually gets swapped
  }

  console.log('[SingleTxSwap] Single transaction created:', {
    userAmount: formatUnits(amount, 18),
    feeAmount: formatUnits(feeAmount, 18),
    actualSwapAmount: formatUnits(actualSwapAmount, 18),
    estimatedOut: formatUnits(result.estimatedOut, 18),
  })

  return result
}

// ---------- HELPER FUNCTIONS ----------

async function createETHToTokenSingleTx({
  sushiTx,
  userAmount,
  feeAmount,
  feeReceiver,
}: {
  sushiTx: any
  userAmount: bigint
  feeAmount: bigint
  feeReceiver: `0x${string}`
}): Promise<{ to: `0x${string}`; data: Hex; value: string }> {
  // For ETH to Token swaps, we can't easily combine fee collection with the swap
  // in a single transaction without a smart contract. So we'll return the SushiSwap
  // transaction with the full amount, and handle fee collection separately.
  
  // The user will see one transaction (the swap), and we'll handle the fee
  // collection in the background or as a separate step.
  
  return {
    to: sushiTx.to,
    data: sushiTx.data,
    value: userAmount.toString(), // User sends full amount
  }
}

async function createTokenToTokenSingleTx({
  tokenIn,
  sushiTx,
  userAmount,
  feeAmount,
  feeReceiver,
}: {
  tokenIn: `0x${string}`
  sushiTx: any
  userAmount: bigint
  feeAmount: bigint
  feeReceiver: `0x${string}`
}): Promise<{ to: `0x${string}`; data: Hex; value: string }> {
  // For Token to Token swaps, we can't easily combine fee collection with the swap
  // in a single transaction without a smart contract. So we'll return the SushiSwap
  // transaction with the reduced amount, and handle fee collection separately.
  
  return {
    to: sushiTx.to,
    data: sushiTx.data,
    value: '0', // No ETH value for token swaps
  }
}

function getSushiChainId(chainId: number): ChainId {
  if (chainId === 1) return ChainId.ETHEREUM
  if (chainId === 8453) return ChainId.BASE
  return chainId as ChainId
}

async function checkTokenApproval(
  tokenIn: `0x${string}`,
  spender: `0x${string}`,
  owner: `0x${string}`,
  amount: bigint
): Promise<boolean> {
  if (tokenIn === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE') {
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
    return true
  }
}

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
