import axios from 'axios'

let cache: Record<string, { price: number; ts: number }> = {}
const TTL = 60 * 1000 // 1 minute cache

// Map token symbols to CoinGecko IDs
function getCoinGeckoId(symbol: string): string {
  const mapping: Record<string, string> = {
    'eth': 'ethereum',
    'weth': 'ethereum',
    'usdc': 'usd-coin',
    'usdt': 'tether',
    'dai': 'dai',
    'wbtc': 'wrapped-bitcoin',
    'cbeth': 'coinbase-wrapped-staked-eth',
    'usdbc': 'usd-coin',
    'aero': 'aerodrome-finance'
  }
  
  return mapping[symbol.toLowerCase()] || null
}

export async function getUsdPrice(symbol: string): Promise<number> {
  const now = Date.now()
  const sym = symbol.toLowerCase()
  if (cache[sym] && now - cache[sym].ts < TTL) return cache[sym].price

  try {
    const coinGeckoId = getCoinGeckoId(symbol)
    
    // If we don't have a mapping for this token, return 0 instead of ETH price
    if (!coinGeckoId) {
      console.warn(`No price mapping found for token: ${symbol}`)
      cache[sym] = { price: 0, ts: now }
      return 0
    }
    
    const { data } = await axios.get(
      `https://api.coingecko.com/api/v3/simple/price?ids=${coinGeckoId}&vs_currencies=usd`
    )
    const price = data[coinGeckoId]?.usd || 0
    cache[sym] = { price, ts: now }
    return price
  } catch (error) {
    console.warn('Failed to fetch price for', symbol, error)
    // Return fallback prices only for known tokens
    const fallbackPrices: Record<string, number> = {
      'eth': 3000,
      'weth': 3000,
      'usdc': 1,
      'usdt': 1,
      'dai': 1,
      'wbtc': 45000,
      'cbeth': 3000,
      'usdbc': 1,
      'aero': 0.5
    }
    const fallbackPrice = fallbackPrices[sym] || 0
    cache[sym] = { price: fallbackPrice, ts: now }
    return fallbackPrice
  }
}
