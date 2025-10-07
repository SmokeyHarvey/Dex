import { useEffect, useState } from 'react'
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

export function useTxStatus(txHash?: string) {
  const [status, setStatus] = useState<'pending' | 'success' | 'fail' | null>(null)

  useEffect(() => {
    if (!txHash) return
    let cancelled = false

    async function poll() {
      try {
        const receipt = await publicClient.getTransactionReceipt({ 
          hash: txHash as `0x${string}` 
        })
        
        if (receipt) {
          if (cancelled) return
          setStatus(receipt.status === 'success' ? 'success' : 'fail')
          return
        }
      } catch (error) {
        console.warn('Transaction polling error:', error)
      }
      
      if (!cancelled) {
        setTimeout(poll, 6000) // Poll every 6 seconds
      }
    }

    setStatus('pending')
    poll()
    
    return () => { cancelled = true }
  }, [txHash])

  return status
}
