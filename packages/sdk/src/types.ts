import { Address, Hash, Hex } from 'viem'

// Token Types
export interface Token {
  address: Address
  symbol: string
  name: string
  decimals: number
  logoURI?: string
  chainId: number
}

// Swap Request Types
export interface SwapRequest {
  tokenIn: Token
  tokenOut: Token
  amountIn: bigint
  recipient: Address
  slippageTolerance: number
  deadline: number
  platformFeePercentage?: number
  platformFeeReceiver?: Address
}

// SushiSwap API Response Types
export interface SushiSwapQuote {
  route: {
    tokenIn: Token
    tokenOut: Token
    amountIn: string
    amountOut: string
    priceImpact: string
    fee: string
  }
  transaction: {
    to: Address
    data: Hex
    value: string
    gasLimit: string
  }
}

// Swap Response Types
export interface SwapResponse {
  quote: SushiSwapQuote
  platformFee: {
    amount: bigint
    percentage: number
    receiver: Address
  }
  totalAmountOut: bigint
  transaction: {
    to: Address
    data: Hex
    value: bigint
    gasLimit: bigint
  }
}

// Error Types
export interface SwapError {
  code: string
  message: string
  details?: any
}

// Configuration Types
export interface SwapConfig {
  chainId: number
  rpcUrl: string
  platformFeePercentage: number
  platformFeeReceiver: Address
  slippageTolerance: number
  deadlineMinutes: number
}

// Wallet Types
export interface WalletInfo {
  address: Address
  chainId: number
  isConnected: boolean
}

// Transaction Status Types
export type TransactionStatus = 'idle' | 'pending' | 'success' | 'error'

export interface TransactionState {
  status: TransactionStatus
  hash?: Hash
  error?: string
  receipt?: any
}
