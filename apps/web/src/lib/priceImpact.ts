/**
 * Estimate price impact = |(expectedOut - quotedOut)| / expectedOut * 100
 * based on last two quotes for same pair
 */
export function calculatePriceImpact(prevOut: bigint, newOut: bigint): number {
  if (prevOut === 0n) return 0
  const diff = prevOut > newOut ? prevOut - newOut : newOut - prevOut
  const pct = Number((diff * 10000n) / prevOut) / 100
  return Math.min(pct, 99.99)
}
