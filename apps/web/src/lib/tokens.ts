// Comprehensive Base network tokens with correct addresses
const BASE_TOKENS = [
  // Native and Major Tokens
  {
    address: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE', // ETH (SushiSwap format)
    symbol: 'ETH',
    name: 'Ethereum',
    decimals: 18,
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/info/logo.png'
  },
  {
    address: '0x4200000000000000000000000000000000000006', // WETH on Base
    symbol: 'WETH',
    name: 'Wrapped Ethereum',
    decimals: 18,
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2/logo.png'
  },
  {
    address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // USDC on Base
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/base/assets/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913/logo.png'
  },
  {
    address: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2', // USDT on Base
    symbol: 'USDT',
    name: 'Tether USD',
    decimals: 6,
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xdAC17F958D2ee523a2206206994597C13D831ec7/logo.png'
  },
  {
    address: '0x940181a94A35A4569E4529A3CDfB74e38FD98631', // AERO on Base
    symbol: 'AERO',
    name: 'Aerodrome',
    decimals: 18,
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/base/assets/0x940181a94A35A4569E4529A3CDfB74e38FD98631/logo.png'
  },

  // Only verified, working tokens from SushiSwap API
  // Removed all placeholder/fake addresses that were causing validation errors
]

// Cache for token info
let tokenCache: any[] | null = null
let cacheTimestamp = 0
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

// Import token validation
import { validateTokenSupport } from './tokenValidation'

export async function getTokenInfo(address: string | 'all') {
  // Check cache first
  const now = Date.now()
  if (tokenCache && (now - cacheTimestamp) < CACHE_DURATION) {
    if (address === 'all') {
      return tokenCache
    }
    return tokenCache.find((t) => t.address.toLowerCase() === address.toLowerCase())
  }

        try {
          // Try to fetch from SushiSwap token list API
          console.log('[Tokens] Fetching from SushiSwap API...')
          const response = await fetch('https://tokens.sushi.com/v0/8453', {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
              'User-Agent': 'MachaSwap/1.0'
            }
          })
          console.log('[Tokens] SushiSwap API response status:', response.status)
          
          if (response.ok) {
            const data = await response.json()
            const tokens = data.tokens || []
            console.log('[Tokens] SushiSwap API returned', tokens.length, 'tokens')
            
            // Filter and format tokens - only get verified tokens from SushiSwap
            const formattedTokens = tokens
              .filter((token: any) => {
                // Only include tokens that are verified and have proper data
                return token.chainId === 8453 && 
                       token.address && 
                       token.symbol && 
                       token.name && 
                       token.decimals &&
                       token.logoURI
              })
              .map((token: any) => ({
                address: token.address,
                symbol: token.symbol,
                name: token.name,
                decimals: token.decimals,
                logoURI: token.logoURI
              }))
              .sort((a: any, b: any) => {
                // Sort by symbol for better UX
                return a.symbol.localeCompare(b.symbol)
              })
            
            console.log('[Tokens] Formatted verified tokens:', formattedTokens.length)
            
            if (formattedTokens.length > 0) {
              // Use ONLY verified tokens from SushiSwap API, no hardcoded fallbacks
              tokenCache = formattedTokens
              cacheTimestamp = now
              
              if (address === 'all') {
                return formattedTokens
              }
              return formattedTokens.find((t) => t.address.toLowerCase() === address.toLowerCase())
            }
          } else {
            console.warn('[Tokens] SushiSwap API returned error:', response.status, response.statusText)
          }
        } catch (error) {
          console.warn('[Tokens] Failed to fetch SushiSwap token list, using fallback:', error)
        }

  // Fallback to hardcoded tokens
  tokenCache = BASE_TOKENS
  cacheTimestamp = now
  
  if (address === 'all') {
    return BASE_TOKENS
  }
  
  return BASE_TOKENS.find((t) => t.address.toLowerCase() === address.toLowerCase())
}

// Get only tokens that are validated to work with SushiSwap
export async function getValidatedTokens(): Promise<any[]> {
  const allTokens = await getTokenInfo('all')
  const validatedTokens = []
  
  for (const token of allTokens) {
    try {
      const isValid = await validateTokenSupport(
        token.address,
        token.symbol,
        token.decimals,
        8453 // Base chain ID
      )
      
      if (isValid) {
        validatedTokens.push(token)
      }
    } catch (error) {
      console.warn(`[Tokens] Failed to validate ${token.symbol}:`, error)
    }
  }
  
  console.log(`[Tokens] Validated ${validatedTokens.length} out of ${allTokens.length} tokens`)
  return validatedTokens
}

// Get tokens with validation status
export async function getTokensWithValidation(): Promise<any[]> {
  const allTokens = await getTokenInfo('all')
  
  return allTokens.map(token => ({
    ...token,
    validated: false, // Will be set by validation process
    validationError: null
  }))
}