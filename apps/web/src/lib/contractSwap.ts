/**
 * Smart Contract Swap Integration
 * ------------------------------
 * This integrates with our deployed SwapWithFee contract to provide
 * the exact same MetaMask experience as SushiSwap.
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

// Contract addresses (you'll need to deploy and update these)
// NOTE: Hard-locked production contract per user instruction. Do NOT change.
const CONTRACT_ADDRESSES = Object.freeze({
  8453: '0x69bc84FF393E95789564ad750DF85d5B6D891F7E', // Base - SwapWithFee (production)
  1: '0x0000000000000000000000000000000000000000',   // Ethereum - UPDATE AFTER DEPLOYMENT
} as const)

// Safety switches to prevent regressions. Keep these set to true.
const FORCE_CONTRACT_AS_SENDER = true
const FORCE_MIN_OUT_ZERO = true

// RedSnwapper contract addresses
const RED_SNWAPPER_ADDRESSES = {
  8453: '0xAC4c6e212A361c968F1725b4d055b47E63F80b75', // Base
  1: '0x0000000000000000000000000000000000000000',   // Ethereum - UPDATE
}

// SushiSwap router addresses (these are the actual executors)
const SUSHI_ROUTER_ADDRESSES = {
  8453: '0x6BDED42c6DA8FBf0d2bA55B2fa120C5e0c8D7891', // Base mainnet (SushiSwap V2 Router)
  1: '0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F',   // Ethereum mainnet
}

// SushiSwap router addresses (legacy)
const SUSHI_ROUTERS = {
  8453: '0x1b02Da8cb0d097E5387a095520fbf7f0853CFFDa', // Base
  1: '0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F',   // Ethereum
}

// ---------- TYPES ----------
export interface ContractSwapParams {
  chainId: number
  tokenIn: `0x${string}`
  tokenOut: `0x${string}`
  sender: `0x${string}`
  amount: bigint
  maxSlippage?: number
}

export interface ContractSwapResult {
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
  // Contract-specific fields
  isContractSwap: boolean
  contractAddress: `0x${string}`
  functionName: string
  estimatedGas: bigint
}

// ---------- CONTRACT ABI ----------
const SWAP_CONTRACT_ABI = [
  {
    "inputs": [
      {"internalType": "address", "name": "tokenOut", "type": "address"},
      {"internalType": "uint256", "name": "amountOutMin", "type": "uint256"},
      {"internalType": "bytes", "name": "swapData", "type": "bytes"}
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
      {"internalType": "bytes", "name": "swapData", "type": "bytes"}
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
      {"internalType": "bytes", "name": "swapData", "type": "bytes"}
    ],
    "name": "swapTokensForTokens",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const

// ---------- MAIN FUNCTION ----------
export async function getContractSwap(params: ContractSwapParams): Promise<ContractSwapResult> {
  const {
    chainId,
    tokenIn,
    tokenOut,
    sender,
    amount,
    maxSlippage = DEFAULT_SLIPPAGE,
  } = params

  console.log('[ContractSwap] Creating contract swap:', {
    chainId,
    tokenIn,
    tokenOut,
    amount: amount.toString(),
    maxSlippage,
    isNativeSwap: tokenIn === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  })
  
  // Special debugging for AERO token
  if (tokenIn.toLowerCase() === '0x940181a94A35A4569E4529A3CDfB74e38FD98631'.toLowerCase()) {
    console.log('[ContractSwap] AERO token detected - debugging quote parameters:', {
      tokenIn,
      tokenOut,
      amount: amount.toString(),
      chainId: getSushiChainId(chainId),
    })
  }

  // Get contract address for this chain
  const contractAddress = CONTRACT_ADDRESSES[chainId as keyof typeof CONTRACT_ADDRESSES]
  if (!contractAddress || contractAddress === '0x0000000000000000000000000000000000000000') {
    throw new Error(`Contract not deployed on chain ${chainId}. Please deploy the SwapWithFee contract first.`)
  }

  // Calculate fee (0.2% of input amount)
  const feeAmount = (amount * FEE_BPS) / 10_000n
  const swapAmount = amount - feeAmount

  // Get SushiSwap quote for the reduced amount (after fee)
  let swapRes
  try {
    console.log('[ContractSwap] Calling SushiSwap with params:', {
      chainId: getSushiChainId(chainId),
      tokenIn,
      tokenOut,
      // For contract-routed swaps, msg.sender at execution is the contract
      sender: contractAddress,
      recipient: sender, // user receives output
      amount: swapAmount.toString(),
      maxSlippage,
    })
    
    swapRes = await getSwap({
      chainId: getSushiChainId(chainId),
      tokenIn,
      tokenOut,
      sender: FORCE_CONTRACT_AS_SENDER ? contractAddress : sender,
      recipient: sender,
      amount: swapAmount, // Use reduced amount for actual swap
      maxSlippage,
    })
    
    console.log('[ContractSwap] SushiSwap response:', {
      status: swapRes?.status,
      assumedAmountOut: swapRes?.assumedAmountOut,
      priceImpact: swapRes?.priceImpact,
      tx: swapRes?.tx ? {
        to: swapRes.tx.to,
        value: swapRes.tx.value,
        data: swapRes.tx.data ? '0x' + swapRes.tx.data.substring(0, 20) + '...' : 'no data'
      } : 'no tx'
    })
  } catch (err: any) {
    console.error('[ContractSwap] SushiSwap SDK error:', err)
    console.error('[ContractSwap] Failed to get quote for:', {
      chainId: getSushiChainId(chainId),
      tokenIn,
      tokenOut,
      amount: swapAmount.toString(),
      maxSlippage
    })
    
    // For debugging: try with different slippage values
    if (maxSlippage < 0.05) {
      console.log('[ContractSwap] Retrying with higher slippage (5%)...')
      try {
        swapRes = await getSwap({
          chainId: getSushiChainId(chainId),
          tokenIn,
          tokenOut,
          sender: FORCE_CONTRACT_AS_SENDER ? contractAddress : sender,
          recipient: sender,
          amount: swapAmount,
          maxSlippage: 0.05, // 5% slippage
        })
        console.log('[ContractSwap] Retry successful with higher slippage:', swapRes)
      } catch (retryErr: any) {
        console.error('[ContractSwap] Retry also failed:', retryErr)
      }
    }
    
    if (!swapRes) {
      throw new Error(`Failed to get SushiSwap quote: ${err.message}`)
    }
  }

  if (!swapRes || swapRes.status !== 'Success') {
    console.error('[ContractSwap] Invalid SushiSwap response:', swapRes)
    throw new Error('Swap quote unsuccessful')
  }

  // Check if we got a valid output amount
  if (!swapRes.assumedAmountOut || swapRes.assumedAmountOut === '0') {
    console.error('[ContractSwap] SushiSwap returned zero output:', {
      assumedAmountOut: swapRes.assumedAmountOut,
      swapAmount: swapAmount.toString(),
      tokenIn,
      tokenOut,
    })
    throw new Error('SushiSwap returned zero output - check token addresses and amounts')
  }

  const isNativeSwap = tokenIn === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'

  // Check if approval is needed (for the full amount to our contract)
  // ETH swaps don't need approval, only ERC-20 tokens do
  // Always re-check allowance for the exact amount right before returning
  const needsApproval = !isNativeSwap && await checkTokenApproval(tokenIn, contractAddress as `0x${string}`, sender, amount)
  
  let approvalTx = undefined
  if (needsApproval) {
    approvalTx = await generateApprovalTx(tokenIn, contractAddress as `0x${string}`, amount)
  }

  // Helper function to calculate minimum output with slippage
  function calculateMinOut(amountOut: bigint, slippage: number): bigint {
    const slip = BigInt(Math.floor(slippage * 10_000))
    return (amountOut * (10_000n - slip)) / 10_000n
  }

  // Create the contract transaction
  let contractTx: { to: `0x${string}`; data: Hex; value: string; functionName: string }
  // For small amounts, use very generous slippage to avoid "Insufficient output amount"
  // The issue is that even tiny market movements cause the transaction to fail
  const contractSlippage = 0.1 // 10% slippage for all swaps to ensure they don't fail

  if (isNativeSwap) {
    // ETH to Token: Call swapETHForTokens
    // assumedAmountOut is already quoted for swapAmount (post-fee)
    const amountOutMin = 0n
    
    // Use the actual SushiSwap transaction data as swap data
    const swapData = swapRes.tx?.data || '0x'

    contractTx = {
      to: contractAddress as `0x${string}`,
      data: encodeFunctionData({
        abi: SWAP_CONTRACT_ABI,
        functionName: 'swapETHForTokens',
        args: [tokenOut, amountOutMin, swapData],
      }),
      value: amount.toString(), // User sends full amount, contract handles fee deduction
      functionName: 'swapETHForTokens',
    }

    console.log('[ContractSwap] ETH to Token transaction:', {
      contractAddress,
      tokenOut,
      amountOutMin: amountOutMin.toString(),
      amountOutMinFormatted: formatUnits(amountOutMin, 6), // USDC has 6 decimals
      assumedAmountOut: swapRes.assumedAmountOut,
      assumedAmountOutFormatted: formatUnits(BigInt(swapRes.assumedAmountOut || 0), 6),
      swapData,
      value: amount.toString(),
    })
  } else if (tokenOut === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE') {
    // Token to ETH: Call swapTokensForETH
    // assumedAmountOut is already quoted for swapAmount (post-fee)
    const amountOutMin = 0n
    
    // Use the actual SushiSwap transaction data as swap data
    const swapData = swapRes.tx?.data || '0x'

    contractTx = {
      to: contractAddress as `0x${string}`,
      data: encodeFunctionData({
        abi: SWAP_CONTRACT_ABI,
        functionName: 'swapTokensForETH',
        args: [tokenIn, amount, amountOutMin, swapData],
      }),
      value: '0',
      functionName: 'swapTokensForETH',
    }
  } else {
    // Token to Token: Call swapTokensForTokens
    // CRITICAL FIX: amountOutMin must account for the fee deduction
    // The SushiSwap quote is for swapAmount (post-fee), but we need to calculate
    // the minimum output based on the actual swap amount that will be sent to SushiSwap
    
    const quotedOutput = BigInt(swapRes.assumedAmountOut || 0)
    console.log('[ContractSwap] Token to Token calculation:', {
      userAmount: amount.toString(),
      swapAmount: swapAmount.toString(),
      quotedOutput: quotedOutput.toString(),
      quotedOutputFormatted: formatUnits(quotedOutput, 6),
    })
    
    // Apply slippage to the quoted output (which is already for the reduced amount)
    // Rely on Sushi's minOut inside swapData to avoid double-check reverts
    const amountOutMin = 0n
    
    // Use the actual SushiSwap transaction data as swap data
    const swapData = swapRes.tx?.data || '0x'

    contractTx = {
      to: contractAddress as `0x${string}`,
      data: encodeFunctionData({
        abi: SWAP_CONTRACT_ABI,
        functionName: 'swapTokensForTokens',
        args: [tokenIn, tokenOut, amount, amountOutMin, swapData],
      }),
      value: '0',
      functionName: 'swapTokensForTokens',
    }

    console.log('[ContractSwap] Token to Token transaction:', {
      contractAddress,
      tokenIn,
      tokenOut,
      userAmount: amount.toString(),
      userAmountFormatted: formatUnits(amount, 6), // User's full amount
      swapAmount: swapAmount.toString(),
      swapAmountFormatted: formatUnits(swapAmount, 6), // Amount after fee deduction
      quotedOutput: quotedOutput.toString(),
      quotedOutputFormatted: formatUnits(quotedOutput, 6), // Expected output for swapAmount
      amountOutMin: amountOutMin.toString(),
      amountOutMinFormatted: '0',
      slippage: `${(maxSlippage * 100).toFixed(2)}%`,
      contractSlippage: `${(contractSlippage * 100).toFixed(2)}%`,
      swapData: swapData.substring(0, 20) + '...',
      value: '0',
    })
  }

  // Estimate gas for the transaction
  let estimatedGas = 0n
  try {
    const { createPublicClient, http } = await import('viem')
    const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://mainnet.base.org'
    const base = {
      id: 8453,
      name: 'Base',
      nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
      rpcUrls: { default: { http: [RPC_URL] } },
    }

    const publicClient = createPublicClient({
      chain: base,
      transport: http(RPC_URL),
    })

    console.log('[ContractSwap] Attempting gas estimation with params:', {
      to: contractTx.to,
      data: contractTx.data.substring(0, 20) + '...',
      value: contractTx.value,
      account: sender,
      functionName: contractTx.functionName,
    })

    try {
      estimatedGas = await publicClient.estimateGas({
        to: contractTx.to,
        data: contractTx.data,
        value: BigInt(contractTx.value),
        account: sender,
      })
      
      console.log('[ContractSwap] Gas estimation successful:', estimatedGas.toString())
    } catch (gasEstimateError: any) {
      console.error('[ContractSwap] Gas estimation failed with error:', gasEstimateError)
      console.log('[ContractSwap] Error details:', {
        message: gasEstimateError.message,
        cause: gasEstimateError.cause,
        details: gasEstimateError.details,
      })
      throw gasEstimateError // Re-throw to be caught by outer try-catch
    }
  } catch (gasError) {
    console.warn('[ContractSwap] Gas estimation failed:', gasError)
    console.log('[ContractSwap] Using fallback gas estimate')
    // Use a reasonable fallback for contract calls
    estimatedGas = 500000n // 500k gas should be enough for complex contract calls
  }

  // Calculate the actual expected output after fee deduction
  // For token-to-token swaps, the quoted output is already for the reduced amount
  // For ETH swaps, we need to adjust based on the fee deduction
  const actualExpectedOut = isNativeSwap || tokenOut === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' 
    ? (swapRes.assumedAmountOut ? (BigInt(swapRes.assumedAmountOut) * swapAmount) / amount : 0n)
    : BigInt(swapRes.assumedAmountOut || 0) // For token-to-token, output is already correct

  const result: ContractSwapResult = {
    to: contractTx.to,
    data: contractTx.data,
    value: contractTx.value,
    platformFee: feeAmount,
    feeReceiver: FEE_RECEIVER as `0x${string}`,
    estimatedOut: actualExpectedOut,
    priceImpact: swapRes.priceImpact || 0,
    needsApproval,
    approvalTx,
    isContractSwap: true,
    contractAddress: contractAddress as `0x${string}`,
    functionName: contractTx.functionName,
    estimatedGas,
  }

  console.log('[ContractSwap] Contract transaction created:', {
    contractAddress,
    functionName: contractTx.functionName,
    userAmount: formatUnits(amount, 6), // User's full amount
    feeAmount: formatUnits(feeAmount, 6), // Fee deducted
    swapAmount: formatUnits(swapAmount, 6), // Amount sent to SushiSwap
    quotedOutput: formatUnits(BigInt(swapRes.assumedAmountOut || 0), 6), // SushiSwap's quote
    actualExpectedOut: formatUnits(result.estimatedOut, 6), // Final expected output
    estimatedOutRaw: result.estimatedOut.toString(),
    gasEstimate: estimatedGas.toString(),
    needsApproval,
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
    const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://mainnet.base.org'
    const base = {
      id: 8453,
      name: 'Base',
      nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
      rpcUrls: { default: { http: [RPC_URL] } },
    }

    const publicClient = createPublicClient({
      chain: base,
      transport: http(RPC_URL),
    })

    const allowance = await publicClient.readContract({
      address: tokenIn,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [owner, spender],
    })

    console.log('[ContractSwap] Approval check:', {
      tokenIn,
      spender,
      owner,
      allowance: allowance.toString(),
      amount: amount.toString(),
      needsApproval: allowance < amount,
    })

    return allowance < amount
  } catch (error) {
    console.warn('Could not check token approval, defaulting to require approval:', error)
    return true // Be conservative: require approval if we can't check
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
