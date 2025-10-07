/**
 * Price Calculation Service
 * Provides accurate conversion rates using SushiSwap Pricing API
 */

// Cache for price data
let priceCache: Record<string, { price: number; timestamp: number }> = {}
const CACHE_DURATION = 60 * 1000 // 1 minute

// Map token symbols to their contract addresses on Base
const TOKEN_ADDRESSES: Record<string, string> = {
  'ETH': '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  'USDC': '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  // 'WBTC': '0x68f180fcCe6836688e9084f035309E29Bf0A2095', // Temporarily removed due to SushiSwap validation issues
  'WETH': '0x4200000000000000000000000000000000000006',
  'DAI': '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb',
  'cbETH': '0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22',
  'USDbC': '0x78a087d713Be963Bf307b18F2Ff8122EF9A63ae9',
  'AERO': '0x940181a94A35A4569E4529A3CDfB74e38FD98631',
  // Popular Base tokens
  'VIRTUAL': '0x0e3cc2c4fb9252d17d07c67135e48536071735d9',
  'AVNT': '0x1a0ad011913a150f69f6a19df447a0cfd9551054',
  'KTA': '0x3e7ef8f50246f725885102e8238cbba33f276747',
  'ZORA': '0x7777777f279eba3d3ad8f4e708545291a6fdba8b'
}

/**
 * Get the USD price of a token using SushiSwap Pricing API
 */
export async function getTokenPrice(tokenSymbol: string): Promise<number> {
  const symbol = tokenSymbol.toUpperCase()
  const now = Date.now()
  
  // Check cache first
  if (priceCache[symbol] && (now - priceCache[symbol].timestamp) < CACHE_DURATION) {
    return priceCache[symbol].price
  }

  try {
    const tokenAddress = TOKEN_ADDRESSES[symbol]
    if (!tokenAddress) {
      console.warn(`No address found for token: ${symbol}`)
      return getFallbackPrice(symbol)
    }

    // Use SushiSwap Pricing API with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout
    
    const response = await fetch(`https://api.sushi.com/price/v1/8453/${tokenAddress}`, {
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }
    
    const price = await response.json()
    
    if (typeof price !== 'number' || price <= 0) {
      throw new Error(`Invalid price response: ${price}`)
    }
    
    // Cache the result
    priceCache[symbol] = { price, timestamp: now }
    
    console.log(`[PriceCalculation] Fetched price for ${symbol}: $${price}`)
    return price
    
  } catch (error) {
    console.warn(`[PriceCalculation] Failed to fetch price for ${symbol}:`, error)
    return getFallbackPrice(symbol)
  }
}

/**
 * Get fallback prices when API fails
 */
function getFallbackPrice(symbol: string): number {
  const fallbackPrices: Record<string, number> = {
    'ETH': 3000,
    'WETH': 3000,
    'USDC': 1,
    'USDT': 1,
    'DAI': 1,
    // 'WBTC': 45000, // Temporarily removed
    'cbETH': 3000,
    'USDbC': 1,
    'AERO': 0.5,
    // Popular Base tokens
    'VIRTUAL': 0.1,
    'AVNT': 0.05,
    'KTA': 0.02,
    'ZORA': 0.3
  }
  
  return fallbackPrices[symbol] || 1
}

/**
 * Calculate conversion rate between two tokens
 * Returns how many units of tokenOut you get for 1 unit of tokenIn
 */
export async function getConversionRate(tokenInSymbol: string, tokenOutSymbol: string): Promise<number> {
  try {
    const [priceIn, priceOut] = await Promise.all([
      getTokenPrice(tokenInSymbol),
      getTokenPrice(tokenOutSymbol)
    ])
    
    if (priceOut === 0) {
      throw new Error(`Price for ${tokenOutSymbol} is zero`)
    }
    
    const rate = priceIn / priceOut
    console.log(`[PriceCalculation] Conversion rate: 1 ${tokenInSymbol} = ${rate.toFixed(6)} ${tokenOutSymbol}`)
    return rate
    
  } catch (error) {
    console.error(`[PriceCalculation] Failed to calculate conversion rate:`, error)
    return 0
  }
}

/**
 * Format conversion rate for display
 */
export function formatConversionRate(rate: number, tokenOutSymbol: string): string {
  if (rate === 0) return '0'
  
  // For stablecoins, show more decimal places
  if (['USDC', 'USDT', 'DAI', 'USDbC'].includes(tokenOutSymbol)) {
    return rate.toFixed(2)
  }
  
  // For other tokens, show 6 decimal places
  return rate.toFixed(6)
}
