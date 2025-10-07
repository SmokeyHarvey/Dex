/**
 * Logo utility functions for token logos
 * Handles multiple logo sources and fallbacks
 */

// Logo source priorities (in order of preference)
const LOGO_SOURCES = [
  'coingecko', // CoinGecko API
  'trustwallet', // TrustWallet assets
  'sushiswap', // SushiSwap token list
  'fallback' // Generated placeholder
] as const

type LogoSource = typeof LOGO_SOURCES[number]

/**
 * Get token logo URL with fallback strategy
 */
export function getTokenLogo(
  tokenAddress: string,
  symbol: string,
  logoURI?: string | null
): string {
  // If we have a logoURI, try it first
  if (logoURI && logoURI.startsWith('http')) {
    return logoURI
  }

  // Try CoinGecko first (most reliable)
  const coingeckoLogo = getCoinGeckoLogo(symbol)
  if (coingeckoLogo) {
    return coingeckoLogo
  }

  // Try TrustWallet assets
  const trustwalletLogo = getTrustWalletLogo(tokenAddress)
  if (trustwalletLogo) {
    return trustwalletLogo
  }

  // Fallback to generated placeholder
  return generatePlaceholderLogo(symbol)
}

/**
 * Get logo from CoinGecko
 */
function getCoinGeckoLogo(symbol: string): string | null {
  const coinGeckoMapping: Record<string, string> = {
    'ETH': 'ethereum',
    'WETH': 'ethereum',
    'USDC': 'usd-coin',
    'USDT': 'tether',
    'DAI': 'dai',
    'WBTC': 'wrapped-bitcoin',
    'cbETH': 'coinbase-wrapped-staked-eth',
    'USDbC': 'usd-coin',
    'AERO': 'aerodrome-finance',
  }

  const coinId = coinGeckoMapping[symbol.toUpperCase()]
  if (coinId) {
    return `https://assets.coingecko.com/coins/images/${getCoinGeckoImageId(coinId)}/large/${coinId}.png`
  }

  return null
}

/**
 * Get CoinGecko image ID for specific coins
 */
function getCoinGeckoImageId(coinId: string): string {
  const imageIds: Record<string, string> = {
    'ethereum': '279',
    'usd-coin': '6319',
    'tether': '325',
    'dai': '9956',
    'wrapped-bitcoin': '7598',
    'coinbase-wrapped-staked-eth': '21731',
    'aerodrome-finance': '35087',
  }

  return imageIds[coinId] || '279' // Default to Ethereum
}

/**
 * Get logo from TrustWallet assets
 */
function getTrustWalletLogo(tokenAddress: string): string | null {
  // Only try TrustWallet for known tokens
  const trustWalletMapping: Record<string, string> = {
    '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913': 'usd-coin', // USDC
    '0x4200000000000000000000000000000000000006': 'weth', // WETH
    '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb': 'dai', // DAI
    '0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22': 'coinbase-wrapped-staked-eth', // cbETH
    '0x78a087d713Be963Bf307b18F2Ff8122EF9A63ae9': 'usd-coin', // USDbC
    '0x940181a94A35A4569E4529A3CDfB74e38FD98631': 'aerodrome-finance' // AERO
  }

  const tokenName = trustWalletMapping[tokenAddress.toLowerCase()]
  if (tokenName) {
    return `https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/base/assets/${tokenAddress}/logo.png`
  }

  return null
}

/**
 * Generate a placeholder logo with token symbol
 */
function generatePlaceholderLogo(symbol: string): string {
  // Use a service that generates logos with initials
  const firstLetter = symbol.charAt(0).toUpperCase()
  const colors = [
    'bg-blue-500',
    'bg-green-500', 
    'bg-purple-500',
    'bg-red-500',
    'bg-yellow-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-teal-500'
  ]
  
  // Use a hash of the symbol to consistently pick a color
  const colorIndex = symbol.charCodeAt(0) % colors.length
  const color = colors[colorIndex]
  
  // Return a data URL for a simple colored circle with the first letter
  return `data:image/svg+xml;base64,${btoa(`
    <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <circle cx="16" cy="16" r="16" fill="${color.replace('bg-', '').replace('-500', '')}" />
      <text x="16" y="20" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="14" font-weight="bold">${firstLetter}</text>
    </svg>
  `)}`
}

/**
 * Validate if a logo URL is accessible
 */
export async function validateLogoUrl(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Get the best available logo for a token with validation
 */
export async function getBestTokenLogo(
  tokenAddress: string,
  symbol: string,
  logoURI?: string | null
): Promise<string> {
  // Try the provided logoURI first
  if (logoURI && logoURI.startsWith('http')) {
    const isValid = await validateLogoUrl(logoURI)
    if (isValid) {
      return logoURI
    }
  }

  // Try CoinGecko
  const coingeckoLogo = getCoinGeckoLogo(symbol)
  if (coingeckoLogo) {
    const isValid = await validateLogoUrl(coingeckoLogo)
    if (isValid) {
      return coingeckoLogo
    }
  }

  // Try TrustWallet
  const trustwalletLogo = getTrustWalletLogo(tokenAddress)
  if (trustwalletLogo) {
    const isValid = await validateLogoUrl(trustwalletLogo)
    if (isValid) {
      return trustwalletLogo
    }
  }

  // Fallback to generated placeholder
  return generatePlaceholderLogo(symbol)
}
