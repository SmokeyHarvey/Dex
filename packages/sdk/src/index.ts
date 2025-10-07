// Main exports
export { getSwapWithFee, calculateMinOut, validateEnv } from './swapWithFee'
export type { SwapParams, SwapTx } from './swapWithFee'
export { katana, katanaTestnet, SUPPORTED_CHAINS } from './chains'
export type { SupportedChain } from './chains'

// Type exports
export type {
  Token,
  SwapRequest,
  SwapResponse,
  SwapError,
  SwapConfig,
  SushiSwapQuote,
  WalletInfo,
  TransactionStatus,
  TransactionState
} from './types'

// Constants
export {
  SUSHISWAP_API_URL,
  KATANA_RPC_URLS,
  KATANA_TESTNET_RPC_URLS,
  KATANA_CHAIN_ID,
  KATANA_TESTNET_CHAIN_ID,
  DEFAULT_PLATFORM_FEE_PERCENTAGE,
  DEFAULT_SLIPPAGE_TOLERANCE,
  DEFAULT_DEADLINE_MINUTES,
  SUSHISWAP_FACTORY_ADDRESS,
  SUSHISWAP_ROUTER_ADDRESS,
  NATIVE_TOKEN_ADDRESS,
  WKAI_ADDRESS,
  USDC_ADDRESS,
  USDT_ADDRESS,
  DAI_ADDRESS,
  FEE_DENOMINATOR,
  MAX_PLATFORM_FEE_PERCENTAGE,
  DEFAULT_GAS_LIMIT,
  MAX_GAS_LIMIT,
  GAS_PRICE_MULTIPLIER,
  FEE_BPS,
  FEE_RECEIVER,
  DEFAULT_SLIPPAGE
} from './constants'

// Utility functions
export { formatUnits, parseUnits } from 'viem'