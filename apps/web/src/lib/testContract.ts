/**
 * Test Contract Integration
 * ------------------------
 * This provides a test mode that simulates the contract behavior
 * without requiring actual deployment.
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

// For now, we'll use SushiSwap router directly instead of a test contract
// This will show the actual SushiSwap router address in MetaMask
const SUSHI_ROUTER_ADDRESS = '0x1b02dA8Cb0d097e5387A095520fBf7F0853cfFdA' // Base mainnet SushiSwap router

// ---------- TYPES ----------
export interface TestContractParams {
  chainId: number
  tokenIn: `0x${string}`
  tokenOut: `0x${string}`
  sender: `0x${string}`
  amount: bigint
  maxSlippage?: number
}

export interface TestContractResult {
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
  isContractSwap: boolean
  contractAddress: `0x${string}`
  functionName: string
  isTestMode: boolean
}

// Note: We're using SushiSwap router directly, so no custom ABI needed

// ---------- MAIN FUNCTION ----------
export async function getTestContractSwap(params: TestContractParams): Promise<TestContractResult> {
  const {
    chainId,
    tokenIn,
    tokenOut,
    sender,
    amount,
    maxSlippage = DEFAULT_SLIPPAGE,
  } = params

  console.log('[TestContract] Creating test contract swap:', {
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
    console.error('[TestContract] SushiSwap error:', err)
    throw new Error(`Failed to fetch quote: ${err.message}`)
  }

  if (!swapRes || swapRes.status !== 'Success') {
    throw new Error('Swap quote unsuccessful')
  }

  const isNativeSwap = tokenIn === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'

  // Check if approval is needed (for the full amount to SushiSwap router)
  const needsApproval = !isNativeSwap && await checkTokenApproval(tokenIn, SUSHI_ROUTER_ADDRESS as `0x${string}`, sender, amount)
  
  let approvalTx = undefined
  if (needsApproval) {
    approvalTx = await generateApprovalTx(tokenIn, SUSHI_ROUTER_ADDRESS as `0x${string}`, amount)
  }

  // Use SushiSwap router directly (no test contract)
  // This will show the real SushiSwap router address in MetaMask
  const routerTx = {
    to: swapRes.tx.to as `0x${string}`,
    data: swapRes.tx.data as Hex,
    value: swapRes.tx.value || '0',
    functionName: 'SushiSwap Router Call',
  }

  const result: TestContractResult = {
    to: routerTx.to,
    data: routerTx.data,
    value: routerTx.value,
    platformFee: feeAmount,
    feeReceiver: FEE_RECEIVER as `0x${string}`,
    estimatedOut: swapRes.assumedAmountOut ? BigInt(swapRes.assumedAmountOut) : 0n,
    priceImpact: swapRes.priceImpact || 0,
    needsApproval,
    approvalTx,
    isContractSwap: true,
    contractAddress: routerTx.to, // Use the actual SushiSwap router address
    functionName: routerTx.functionName,
    isTestMode: true,
  }

  console.log('[TestContract] SushiSwap router transaction created:', {
    contractAddress: routerTx.to,
    functionName: routerTx.functionName,
    userAmount: formatUnits(amount, 18),
    feeAmount: formatUnits(feeAmount, 18),
    estimatedOut: formatUnits(result.estimatedOut, 18),
    isTestMode: true,
  })

  return result
}

// ---------- HELPER FUNCTIONS ----------

function getSushiChainId(chainId: number): ChainId {
  if (chainId === 1) return ChainId.ETHEREUM
  if (chainId === 8453) return ChainId.BASE
  return chainId as ChainId
}

function calculateMinOut(amountOut: bigint, slippage: number): bigint {
  const slip = BigInt(Math.floor(slippage * 10_000))
  return (amountOut * (10_000n - slip)) / 10_000n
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
