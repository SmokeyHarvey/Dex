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
import type { Hex } from 'viem'
import { parseUnits, formatUnits } from 'viem'

// ---------- CONFIG ----------
export const FEE_BPS = BigInt(process.env.NEXT_PUBLIC_FEE_BPS || 20) // default 0.20%
export const FEE_RECEIVER =
  (process.env.NEXT_PUBLIC_FEE_RECEIVER as `0x${string}`) ||
  ('0x000000000000000000000000000000000000dead' as const)
export const DEFAULT_SLIPPAGE = Number(process.env.NEXT_PUBLIC_SLIPPAGE || 0.005)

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

  let swapRes
  try {
    swapRes = await getSwap({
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

  // Calculate fee only if swap involves native asset value
  const fee = isNativeSwap ? (value * FEE_BPS) / 10_000n : 0n

  const totalValue = value + fee

  console.log('[KatanaSwap] computed fees:', {
    baseValue: formatUnits(value, 18),
    feePct: `${Number(FEE_BPS) / 100}%`,
    feeAmount: formatUnits(fee, 18),
    finalValue: formatUnits(totalValue, 18),
  })

  // Final transaction payload
  const txPayload: SwapTx = {
    to: tx.to,
    data: tx.data,
    value: totalValue.toString(),
    platformFee: fee,
    feeReceiver: FEE_RECEIVER,
  }

  // Optional: log simplified data for audit
  console.table({
    chain: chainId,
    from: sender,
    to: tx.to,
    native: isNativeSwap,
    feeReceiver: FEE_RECEIVER,
    feeAmount: formatUnits(fee, 18),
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