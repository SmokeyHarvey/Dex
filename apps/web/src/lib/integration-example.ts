/**
 * Integration Example for KatanaSwap SDK
 * 
 * This file demonstrates how to integrate the KatanaSwap SDK
 * into your frontend application with proper error handling
 * and production safeguards.
 */

import { getSwapWithFee, validateEnv } from '@katanaswap/sdk'
import { useWalletClient } from 'wagmi'
import { parseUnits } from 'viem'

/**
 * Example integration function showing the complete swap flow
 */
export async function executeSwap({
  walletClient,
  tokenIn,
  tokenOut,
  amount,
  decimals = 18,
  chainId = 2020,
}: {
  walletClient: any
  tokenIn: `0x${string}`
  tokenOut: `0x${string}`
  amount: string
  decimals?: number
  chainId?: number
}) {
  try {
    // 1. Validate environment configuration
    validateEnv()
    
    // 2. Get swap transaction with fee injection
    const swapTx = await getSwapWithFee({
      chainId,
      tokenIn,
      tokenOut,
      sender: walletClient.account.address,
      amount: parseUnits(amount, decimals),
    })

    // 3. Log transaction details for transparency
    console.log('[KatanaSwap] Transaction Details:', {
      to: swapTx.to,
      value: swapTx.value,
      platformFee: swapTx.platformFee.toString(),
      feeReceiver: swapTx.feeReceiver,
    })

    // 4. Send transaction through wallet
    const txHash = await walletClient.sendTransaction({
      to: swapTx.to,
      data: swapTx.data,
      value: BigInt(swapTx.value),
    })

    console.log('[KatanaSwap] Transaction Hash:', txHash)
    return txHash

  } catch (error: any) {
    console.error('[KatanaSwap] Swap failed:', error.message)
    throw new Error(`Swap failed: ${error.message}`)
  }
}

/**
 * React hook for swap integration
 */
export function useSwapIntegration() {
  const { data: walletClient } = useWalletClient()

  const executeSwapWithWallet = async (params: {
    tokenIn: `0x${string}`
    tokenOut: `0x${string}`
    amount: string
    decimals?: number
  }) => {
    if (!walletClient) {
      throw new Error('Wallet not connected')
    }

    return executeSwap({
      walletClient,
      ...params,
    })
  }

  return {
    executeSwap: executeSwapWithWallet,
    isWalletConnected: !!walletClient,
  }
}

/**
 * Production safeguards checklist:
 * 
 * ✅ Missing .env: validateEnv() check
 * ✅ Bad API data: Throws explicit error
 * ✅ Unexpected gas spike: User signs final tx manually
 * ✅ Wrong fee math: Logged + BigInt-safe operations
 * ✅ UI transparency: Expose platformFee in quote card
 */
