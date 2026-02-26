import { createPublicClient, http } from 'viem'
import { erc20Abi } from 'viem'

// Base chain configuration
const base = {
  id: 8453,
  name: 'Base',
  nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://base-mainnet.g.alchemy.com/v2/SyOFb3S3_TNhX25e1YzZklZPdVzQO-VO'] } },
}

// Prefer env RPC to avoid rate limits / instability
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://base-mainnet.g.alchemy.com/v2/SyOFb3S3_TNhX25e1YzZklZPdVzQO-VO'
const publicClient = createPublicClient({
  chain: base,
  transport: http(RPC_URL),
})

// Balance cache to prevent excessive RPC calls
const balanceCache = new Map<string, { balance: bigint; timestamp: number }>()
const CACHE_DURATION = 5000 // 5 seconds cache

// Debounce map to prevent rapid successive calls
const debounceMap = new Map<string, NodeJS.Timeout>()

export async function getTokenBalance(token: string, user: string): Promise<bigint> {
  if (!user || !token) return 0n
  
  const cacheKey = `${user}-${token}`
  const now = Date.now()
  
  // Check cache first
  const cached = balanceCache.get(cacheKey)
  if (cached && (now - cached.timestamp) < CACHE_DURATION) {
    console.log('[getTokenBalance] Using cached balance:', cached.balance.toString(), 'for', cacheKey)
    return cached.balance
  }
  
  // Clear any existing debounce timer
  const existingTimer = debounceMap.get(cacheKey)
  if (existingTimer) {
    clearTimeout(existingTimer)
  }
  
  return new Promise((resolve) => {
    const timer = setTimeout(async () => {
      try {
        console.log('[getTokenBalance] Fetching fresh balance for:', { token, user })
        
        let balance: bigint
        
        if (token === '0x0000000000000000000000000000000000000000' || token === '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE') {
          // Native token (ETH)
          balance = await publicClient.getBalance({ address: user as `0x${string}` })
          console.log('[getTokenBalance] ETH balance:', balance.toString())
        } else {
          // ERC-20 token
          balance = await publicClient.readContract({
            address: token as `0x${string}`,
            abi: erc20Abi,
            functionName: 'balanceOf',
            args: [user as `0x${string}`],
          })
          console.log('[getTokenBalance] ERC-20 balance:', balance.toString(), 'for token:', token)
        }
        
        // Cache the result
        balanceCache.set(cacheKey, { balance, timestamp: now })
        
        // Clean up debounce timer
        debounceMap.delete(cacheKey)
        
        resolve(balance)
      } catch (error) {
        console.error('Error fetching token balance:', error, { token, user })
        // Clean up debounce timer
        debounceMap.delete(cacheKey)
        // On error, fall back to last cached value to avoid zero flicker
        if (cached) {
          console.log('[getTokenBalance] Returning last cached on error:', cached.balance.toString())
          resolve(cached.balance)
        } else {
          resolve(0n)
        }
      }
    }, 100) // 100ms debounce
    
    debounceMap.set(cacheKey, timer)
  })
}

// Function to clear balance cache (useful after transactions)
export function clearBalanceCache(user?: string, token?: string) {
  if (user && token) {
    const cacheKey = `${user}-${token}`
    balanceCache.delete(cacheKey)
    console.log('[clearBalanceCache] Cleared cache for:', cacheKey)
  } else if (user) {
    // Clear all caches for a specific user
    for (const [key] of balanceCache) {
      if (key.startsWith(`${user}-`)) {
        balanceCache.delete(key)
      }
    }
    console.log('[clearBalanceCache] Cleared all caches for user:', user)
  } else {
    // Clear all caches
    balanceCache.clear()
    console.log('[clearBalanceCache] Cleared all balance caches')
  }
}
