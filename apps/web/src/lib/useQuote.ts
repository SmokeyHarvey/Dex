import { useState, useEffect } from 'react'
import { getSwapWithFee } from './swapWithFee'
import { parseUnits } from 'viem'
import { createPublicClient, http } from 'viem'

// Base chain configuration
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

export function useQuote({ chainId, tokenIn, tokenOut, sender, amount, tokenInDecimals = 18 }: any) {
  const [quote, setQuote] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function fetchQuote() {
    if (!sender || !amount || amount === '0') {
      setQuote(null)
      return
    }

    try {
      setLoading(true)
      setError('')
      
      const data = await getSwapWithFee({
        chainId,
        tokenIn,
        tokenOut,
        sender,
        amount: parseUnits(amount || '0', tokenInDecimals),
      })
      
      // Real gas estimation
      try {
        const gas = await publicClient.estimateGas({
          to: data.to,
          data: data.data,
          value: BigInt(data.value),
          account: sender,
        })
        data.estimatedGas = gas
      } catch (gasError) {
        console.warn('Gas estimation failed:', gasError)
        data.estimatedGas = BigInt(21000) // Fallback
      }
      
      setQuote(data)
    } catch (err: any) {
      setError(err.message)
      setQuote(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { 
    if (amount && sender) fetchQuote() 
  }, [amount, tokenIn, tokenOut, sender])

  return { quote, loading, error, refresh: fetchQuote }
}