import { formatUnits } from 'viem'

export interface SwapRecord {
  id: string
  userAddress: string
  tokenIn: string
  tokenOut: string
  amountIn: bigint
  amountOut: bigint
  amountInFormatted: string
  amountOutFormatted: string
  tokenInSymbol: string
  tokenOutSymbol: string
  tokenInDecimals: number
  tokenOutDecimals: number
  usdValue: number
  feeAmount: bigint
  feeAmountFormatted: string
  timestamp: number
  txHash: string
  chainId: number
}

export interface UserVolumeStats {
  userAddress: string
  totalVolumeUSD: number
  totalSwaps: number
  totalFeesPaid: number
  firstSwap: number
  lastSwap: number
  tokensTraded: string[]
  volumeByToken: Record<string, number>
}

export interface GlobalStats {
  totalVolumeUSD: number
  totalSwaps: number
  totalFeesCollected: number
  uniqueUsers: number
  volumeByToken: Record<string, number>
  swapsByDay: Record<string, number>
  topTraders: Array<{
    userAddress: string
    volume: number
    swaps: number
  }>
}

class SwapTrackingService {
  private readonly STORAGE_KEY = 'machaswap_swap_records'
  private readonly USER_STATS_KEY = 'machaswap_user_stats'
  private readonly GLOBAL_STATS_KEY = 'machaswap_global_stats'

  // Record a new swap
  recordSwap(swapData: Omit<SwapRecord, 'id' | 'timestamp'>): SwapRecord {
    console.log('[SwapTracking] Recording swap with data:', swapData)
    
    const record: SwapRecord = {
      ...swapData,
      id: `${swapData.txHash}-${Date.now()}`,
      timestamp: Date.now()
    }

    console.log('[SwapTracking] Created record:', record)

    // Get existing records
    const existingRecords = this.getAllSwapRecords()
    console.log('[SwapTracking] Existing records count:', existingRecords.length)
    
    existingRecords.push(record)

    // Keep only last 1000 records to prevent storage bloat
    const recentRecords = existingRecords.slice(-1000)
    
    // Save to localStorage
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(recentRecords))
    console.log('[SwapTracking] Saved to localStorage, total records:', recentRecords.length)

    // Update user stats
    this.updateUserStats(record)
    
    // Update global stats
    this.updateGlobalStats(record)

    console.log('[SwapTracking] Swap recorded successfully')
    return record
  }

  // Get all swap records
  getAllSwapRecords(): SwapRecord[] {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY)
      return data ? JSON.parse(data) : []
    } catch (error) {
      console.error('Error reading swap records:', error)
      return []
    }
  }

  // Get swap records for a specific user
  getUserSwapRecords(userAddress: string): SwapRecord[] {
    const allRecords = this.getAllSwapRecords()
    return allRecords.filter(record => 
      record.userAddress.toLowerCase() === userAddress.toLowerCase()
    )
  }

  // Get user volume statistics
  getUserVolumeStats(userAddress: string): UserVolumeStats {
    const userRecords = this.getUserSwapRecords(userAddress)
    
    if (userRecords.length === 0) {
      return {
        userAddress,
        totalVolumeUSD: 0,
        totalSwaps: 0,
        totalFeesPaid: 0,
        firstSwap: 0,
        lastSwap: 0,
        tokensTraded: [],
        volumeByToken: {}
      }
    }

    const totalVolumeUSD = userRecords.reduce((sum, record) => sum + record.usdValue, 0)
    const totalFeesPaid = userRecords.reduce((sum, record) => sum + Number(formatUnits(record.feeAmount, record.tokenInDecimals)), 0)
    const tokensTraded = [...new Set([...userRecords.map(r => r.tokenIn), ...userRecords.map(r => r.tokenOut)])]
    
    const volumeByToken: Record<string, number> = {}
    userRecords.forEach(record => {
      volumeByToken[record.tokenIn] = (volumeByToken[record.tokenIn] || 0) + record.usdValue
    })

    const timestamps = userRecords.map(r => r.timestamp)

    return {
      userAddress,
      totalVolumeUSD,
      totalSwaps: userRecords.length,
      totalFeesPaid,
      firstSwap: Math.min(...timestamps),
      lastSwap: Math.max(...timestamps),
      tokensTraded,
      volumeByToken
    }
  }

  // Get global statistics
  getGlobalStats(): GlobalStats {
    const allRecords = this.getAllSwapRecords()
    
    if (allRecords.length === 0) {
      return {
        totalVolumeUSD: 0,
        totalSwaps: 0,
        totalFeesCollected: 0,
        uniqueUsers: 0,
        volumeByToken: {},
        swapsByDay: {},
        topTraders: []
      }
    }

    const totalVolumeUSD = allRecords.reduce((sum, record) => sum + record.usdValue, 0)
    const totalFeesCollected = allRecords.reduce((sum, record) => sum + Number(formatUnits(record.feeAmount, record.tokenInDecimals)), 0)
    const uniqueUsers = new Set(allRecords.map(r => r.userAddress)).size

    // Volume by token
    const volumeByToken: Record<string, number> = {}
    allRecords.forEach(record => {
      volumeByToken[record.tokenIn] = (volumeByToken[record.tokenIn] || 0) + record.usdValue
    })

    // Swaps by day
    const swapsByDay: Record<string, number> = {}
    allRecords.forEach(record => {
      const day = new Date(record.timestamp).toISOString().split('T')[0]
      swapsByDay[day] = (swapsByDay[day] || 0) + 1
    })

    // Top traders
    const userVolumes: Record<string, { volume: number; swaps: number }> = {}
    allRecords.forEach(record => {
      const user = record.userAddress
      if (!userVolumes[user]) {
        userVolumes[user] = { volume: 0, swaps: 0 }
      }
      userVolumes[user].volume += record.usdValue
      userVolumes[user].swaps += 1
    })

    const topTraders = Object.entries(userVolumes)
      .map(([userAddress, stats]) => ({ userAddress, ...stats }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 10)

    return {
      totalVolumeUSD,
      totalSwaps: allRecords.length,
      totalFeesCollected,
      uniqueUsers,
      volumeByToken,
      swapsByDay,
      topTraders
    }
  }

  // Update user statistics
  private updateUserStats(record: SwapRecord): void {
    try {
      const existingStats = this.getUserVolumeStats(record.userAddress)
      
      const updatedStats: UserVolumeStats = {
        userAddress: record.userAddress,
        totalVolumeUSD: existingStats.totalVolumeUSD + record.usdValue,
        totalSwaps: existingStats.totalSwaps + 1,
        totalFeesPaid: existingStats.totalFeesPaid + Number(formatUnits(record.feeAmount, record.tokenInDecimals)),
        firstSwap: existingStats.firstSwap || record.timestamp,
        lastSwap: record.timestamp,
        tokensTraded: [...new Set([...existingStats.tokensTraded, record.tokenIn, record.tokenOut])],
        volumeByToken: {
          ...existingStats.volumeByToken,
          [record.tokenIn]: (existingStats.volumeByToken[record.tokenIn] || 0) + record.usdValue
        }
      }

      // Save user stats
      const allUserStats = this.getAllUserStats()
      allUserStats[record.userAddress.toLowerCase()] = updatedStats
      localStorage.setItem(this.USER_STATS_KEY, JSON.stringify(allUserStats))
    } catch (error) {
      console.error('Error updating user stats:', error)
    }
  }

  // Update global statistics
  private updateGlobalStats(record: SwapRecord): void {
    try {
      const existingStats = this.getGlobalStats()
      
      const updatedStats: GlobalStats = {
        totalVolumeUSD: existingStats.totalVolumeUSD + record.usdValue,
        totalSwaps: existingStats.totalSwaps + 1,
        totalFeesCollected: existingStats.totalFeesCollected + Number(formatUnits(record.feeAmount, record.tokenInDecimals)),
        uniqueUsers: new Set([...Object.keys(this.getAllUserStats()), record.userAddress]).size,
        volumeByToken: {
          ...existingStats.volumeByToken,
          [record.tokenIn]: (existingStats.volumeByToken[record.tokenIn] || 0) + record.usdValue
        },
        swapsByDay: {
          ...existingStats.swapsByDay,
          [new Date(record.timestamp).toISOString().split('T')[0]]: 
            (existingStats.swapsByDay[new Date(record.timestamp).toISOString().split('T')[0]] || 0) + 1
        },
        topTraders: existingStats.topTraders // Will be recalculated on next getGlobalStats call
      }

      localStorage.setItem(this.GLOBAL_STATS_KEY, JSON.stringify(updatedStats))
    } catch (error) {
      console.error('Error updating global stats:', error)
    }
  }

  // Get all user statistics
  private getAllUserStats(): Record<string, UserVolumeStats> {
    try {
      const data = localStorage.getItem(this.USER_STATS_KEY)
      return data ? JSON.parse(data) : {}
    } catch (error) {
      console.error('Error reading user stats:', error)
      return {}
    }
  }

  // Clear all data (for testing)
  clearAllData(): void {
    localStorage.removeItem(this.STORAGE_KEY)
    localStorage.removeItem(this.USER_STATS_KEY)
    localStorage.removeItem(this.GLOBAL_STATS_KEY)
  }

  // Get recent swaps (last 24 hours)
  getRecentSwaps(hours: number = 24): SwapRecord[] {
    const allRecords = this.getAllSwapRecords()
    const cutoffTime = Date.now() - (hours * 60 * 60 * 1000)
    return allRecords.filter(record => record.timestamp > cutoffTime)
  }

  // Get volume by time period
  getVolumeByPeriod(days: number = 7): Array<{ date: string; volume: number; swaps: number }> {
    const allRecords = this.getAllSwapRecords()
    const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000)
    const recentRecords = allRecords.filter(record => record.timestamp > cutoffTime)

    const volumeByDay: Record<string, { volume: number; swaps: number }> = {}
    
    recentRecords.forEach(record => {
      const date = new Date(record.timestamp).toISOString().split('T')[0]
      if (!volumeByDay[date]) {
        volumeByDay[date] = { volume: 0, swaps: 0 }
      }
      volumeByDay[date].volume += record.usdValue
      volumeByDay[date].swaps += 1
    })

    return Object.entries(volumeByDay)
      .map(([date, stats]) => ({ date, ...stats }))
      .sort((a, b) => a.date.localeCompare(b.date))
  }
}

// Export singleton instance
export const swapTracking = new SwapTrackingService()

// Cache for price data
let priceCache: Record<string, number> = {}
let priceCacheTimestamp = 0
const PRICE_CACHE_DURATION = 60 * 1000 // 1 minute

// Helper function to calculate USD value using real price feeds
export async function calculateUSDValue(
  amount: bigint,
  decimals: number,
  tokenSymbol: string
): Promise<number> {
  const amountFormatted = Number(formatUnits(amount, decimals))
  
  // Check cache first
  const now = Date.now()
  if (priceCache[tokenSymbol] && (now - priceCacheTimestamp) < PRICE_CACHE_DURATION) {
    return amountFormatted * priceCache[tokenSymbol]
  }

  const coinId = getCoinGeckoId(tokenSymbol)
  if (coinId) {
    try {
      // Try to fetch real prices from CoinGecko API
      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd`
      )
      
      if (response.ok) {
        const data = await response.json()
        const price = data[coinId]?.usd || 1
        
        // Update cache
        priceCache[tokenSymbol] = price
        priceCacheTimestamp = now
        
        return amountFormatted * price
      }
    } catch (error) {
      console.warn('Failed to fetch price from CoinGecko:', error)
    }
  }

  // Fallback to reasonable default prices
  const fallbackPrices: Record<string, number> = {
    'ETH': 3000,
    'USDC': 1,
    'USDT': 1,
    'DAI': 1,
    'WETH': 3000,
    // 'WBTC': 45000, // Temporarily removed
    'cbETH': 3000,
    'USDbC': 1,
    'AERO': 0.5,
    'USDT': 1
  }

  const price = fallbackPrices[tokenSymbol] || 1
  return amountFormatted * price
}

// Helper function to map token symbols to CoinGecko IDs
function getCoinGeckoId(symbol: string): string | null {
  const mapping: Record<string, string> = {
    'ETH': 'ethereum',
    'WETH': 'ethereum',
    'USDC': 'usd-coin',
    'USDT': 'tether',
    'DAI': 'dai',
    // 'WBTC': 'wrapped-bitcoin', // Temporarily removed
    'cbETH': 'coinbase-wrapped-staked-eth',
    'USDbC': 'usd-coin',
    'AERO': 'aerodrome-finance'
  }
  
  return mapping[symbol] || null
}
