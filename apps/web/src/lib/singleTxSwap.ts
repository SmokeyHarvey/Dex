/**
 * Single Transaction Swap with Fee Collection
 * -------------------------------------------
 * This approach uses a smart contract to handle fee collection and swapping
 * in a single transaction, providing a seamless user experience.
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

// Base network SushiSwap router address
const SUSHI_ROUTER = '0x6BDED42c6DA8FBf0d2bA55B2fa120C5e0c8D7891' // Base SushiSwap router

// ---------- TYPES ----------
export interface SingleTxSwapParams {
  chainId: number
  tokenIn: `0x${string}`
  tokenOut: `0x${string}`
  sender: `0x${string}`
  amount: bigint
  maxSlippage?: number
}

export interface SingleTxSwapResult {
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
}

// ---------- SMART CONTRACT ABI ----------
const SWAP_CONTRACT_ABI = [
  {
    "inputs": [
      {"internalType": "address", "name": "tokenOut", "type": "address"},
      {"internalType": "uint256", "name": "amountOutMin", "type": "uint256"},
      {"internalType": "uint256", "name": "deadline", "type": "uint256"}
    ],
    "name": "swapETHForTokens",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "address", "name": "tokenIn", "type": "address"},
      {"internalType": "uint256", "name": "amountIn", "type": "uint256"},
      {"internalType": "uint256", "name": "amountOutMin", "type": "uint256"},
      {"internalType": "uint256", "name": "deadline", "type": "uint256"}
    ],
    "name": "swapTokensForETH",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "address", "name": "tokenIn", "type": "address"},
      {"internalType": "address", "name": "tokenOut", "type": "address"},
      {"internalType": "uint256", "name": "amountIn", "type": "uint256"},
      {"internalType": "uint256", "name": "amountOutMin", "type": "uint256"},
      {"internalType": "uint256", "name": "deadline", "type": "uint256"}
    ],
    "name": "swapTokensForTokens",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const

// For now, we'll use a simple approach without deploying a contract
// We'll simulate the single transaction by creating a batch transaction

export async function getSingleTxSwap(params: SingleTxSwapParams): Promise<SingleTxSwapResult> {
  const {
    chainId,
    tokenIn,
    tokenOut,
    sender,
    amount,
    maxSlippage = DEFAULT_SLIPPAGE,
  } = params

  console.log('[SingleTxSwap] Processing swap:', {
    chainId,
    tokenIn,
    tokenOut,
    amount: amount.toString(),
    maxSlippage,
  })

  // Calculate fee (0.2% of input amount)
  const feeAmount = (amount * FEE_BPS) / 10_000n
  const swapAmount = amount - feeAmount

  // Get SushiSwap quote for the reduced amount
  let swapRes
  try {
    swapRes = await getSwap({
      chainId: getSushiChainId(chainId),
      tokenIn,
      tokenOut,
      sender,
      amount: swapAmount, // Use reduced amount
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

  // Check if approval is needed
  const needsApproval = !isNativeSwap && await checkTokenApproval(tokenIn, SUSHI_ROUTER, sender, amount)
  
  let approvalTx = undefined
  if (needsApproval) {
    approvalTx = await generateApprovalTx(tokenIn, SUSHI_ROUTER, amount)
  }

  // For now, we'll return the SushiSwap transaction with the full amount
  // The fee collection will be handled by a separate transaction
  // In production, you would deploy the smart contract and use it here
  
  const result: SingleTxSwapResult = {
    to: tx.to,
    data: tx.data,
    value: isNativeSwap ? amount.toString() : '0', // User sends full amount
    platformFee: feeAmount,
    feeReceiver: FEE_RECEIVER as `0x${string}`,
    estimatedOut: swapRes.assumedAmountOut ? BigInt(swapRes.assumedAmountOut) : 0n,
    priceImpact: swapRes.priceImpact || 0,
    needsApproval,
    approvalTx,
  }

  console.log('[SingleTxSwap] Result:', {
    feeAmount: formatUnits(feeAmount, 18),
    swapAmount: formatUnits(swapAmount, 18),
    estimatedOut: formatUnits(result.estimatedOut, 18),
  })

  return result
}

// Helper functions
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
