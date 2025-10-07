import { formatUnits } from 'viem'

export const fmt = (v?: bigint | string, d = 18, p = 4) =>
  !v ? '0' : Number(formatUnits(BigInt(v), d)).toFixed(p)