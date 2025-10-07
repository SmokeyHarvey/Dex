// API Endpoints
export const SUSHISWAP_API_URL = 'https://api.sushi.com/api/v2/swap'
export const KATANA_RPC_URLS = [
  'https://rpc.katanachain.io',
  'https://katana-rpc.roninchain.com', // Fallback RPC
  'https://katana.roninchain.com' // Additional fallback
]
export const KATANA_TESTNET_RPC_URLS = [
  'https://rpc-testnet.katanachain.io',
  'https://katana-testnet-rpc.roninchain.com'
]

// Chain IDs
export const KATANA_CHAIN_ID = 2020
export const KATANA_TESTNET_CHAIN_ID = 2021

// Platform Configuration
export const DEFAULT_PLATFORM_FEE_PERCENTAGE = 0.2 // 0.2%
export const DEFAULT_SLIPPAGE_TOLERANCE = 0.5 // 0.5%
export const DEFAULT_DEADLINE_MINUTES = 20 // 20 minutes

// Production Configuration (from .env)
export const FEE_BPS = Number(process.env.NEXT_PUBLIC_FEE_BPS) || 20 // 0.2% in basis points
export const FEE_RECEIVER = (process.env.NEXT_PUBLIC_FEE_RECEIVER || '0x0000000000000000000000000000000000000000') as `0x${string}`
export const DEFAULT_SLIPPAGE = Number(process.env.NEXT_PUBLIC_SLIPPAGE) || 0.005 // 0.5%

// SushiSwap Configuration - VERIFIED ADDRESSES (DO NOT CHANGE)
export const SUSHISWAP_FACTORY_ADDRESS = '0x0000000000000000000000000000000000000000' as const // Update with actual factory
export const SUSHISWAP_ROUTER_ADDRESS = '0x0000000000000000000000000000000000000000' as const // Update with actual router

// Security: Whitelist of verified router addresses
export const VERIFIED_ROUTER_ADDRESSES = [
  SUSHISWAP_ROUTER_ADDRESS,
  // Add other verified router addresses here
] as const

// Token Addresses (Katana Mainnet)
export const NATIVE_TOKEN_ADDRESS = '0x0000000000000000000000000000000000000000'
export const WKAI_ADDRESS = '0x0000000000000000000000000000000000000000' // Update with actual WKAI address

// Common Token Addresses (Update with actual addresses)
export const USDC_ADDRESS = '0x0000000000000000000000000000000000000000'
export const USDT_ADDRESS = '0x0000000000000000000000000000000000000000'
export const DAI_ADDRESS = '0x0000000000000000000000000000000000000000'

// Fee Configuration
export const FEE_DENOMINATOR = 10000 // 0.01% precision
export const MAX_PLATFORM_FEE_PERCENTAGE = 5 // 5% maximum platform fee

// Transaction Configuration
export const DEFAULT_GAS_LIMIT = 500000n
export const MAX_GAS_LIMIT = 2000000n
export const GAS_PRICE_MULTIPLIER = 1.1 // 10% gas price buffer
export const VALUE_BUFFER_PERCENTAGE = 0.01 // 1% buffer to prevent underpayment

// Security Configuration
export const MAX_SLIPPAGE_TOLERANCE = 50 // 50% maximum slippage
export const MIN_SLIPPAGE_TOLERANCE = 0.1 // 0.1% minimum slippage
export const MAX_DEADLINE_MINUTES = 4320 // 3 days maximum deadline
export const MIN_DEADLINE_MINUTES = 1 // 1 minute minimum deadline
