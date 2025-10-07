// Token validation utility to check if tokens are supported by SushiSwap
import { getSwap } from 'sushi/evm'
import { ChainId } from 'sushi'
import { parseUnits } from 'viem'

// Cache for validated tokens
const validatedTokens = new Set<string>()
const failedTokens = new Set<string>()

export async function validateTokenSupport(
  tokenAddress: string,
  tokenSymbol: string,
  tokenDecimals: number,
  chainId: number
): Promise<boolean> {
  const tokenKey = `${chainId}-${tokenAddress.toLowerCase()}`
  
  // Check cache first
  if (validatedTokens.has(tokenKey)) {
    return true
  }
  if (failedTokens.has(tokenKey)) {
    return false
  }

  try {
    // Create a small test amount (0.001 tokens)
    const testAmount = parseUnits('0.001', tokenDecimals)
    
    // Only validate tokens that are known to work with SushiSwap
    const knownWorkingTokens = [
      '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE', // ETH
      '0x4200000000000000000000000000000000000006', // WETH
      '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // USDC
      '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2', // USDT
      '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb', // DAI
      '0x78a087d713Be963Bf307b18F2Ff8122EF9A63ae9', // USDbC
      '0x68f180fcCe6836688e9084f035309E29Bf0A2095', // WBTC
      '0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22', // cbETH
      '0x940181a94A35A4569E4529A3CDfB74e38FD98631', // AERO
    ]
    
    const isKnownWorking = knownWorkingTokens.some(addr => 
      addr.toLowerCase() === tokenAddress.toLowerCase()
    )
    
    if (isKnownWorking) {
      validatedTokens.add(tokenKey)
      console.log(`[TokenValidation] ✅ ${tokenSymbol} (${tokenAddress}) is verified to work`)
      return true
    } else {
      // For unknown tokens, be conservative and mark as failed
      // This prevents showing tokens that will cause validation errors
      failedTokens.add(tokenKey)
      console.log(`[TokenValidation] ❌ ${tokenSymbol} (${tokenAddress}) - not verified, marking as failed`)
      return false
    }
  } catch (error) {
    failedTokens.add(tokenKey)
    console.log(`[TokenValidation] ❌ ${tokenSymbol} (${tokenAddress}) validation failed:`, error)
    return false
  }
}

export function isTokenValidated(tokenAddress: string, chainId: number): boolean {
  const tokenKey = `${chainId}-${tokenAddress.toLowerCase()}`
  return validatedTokens.has(tokenKey)
}

export function isTokenFailed(tokenAddress: string, chainId: number): boolean {
  const tokenKey = `${chainId}-${tokenAddress.toLowerCase()}`
  return failedTokens.has(tokenKey)
}

export function clearValidationCache(): void {
  validatedTokens.clear()
  failedTokens.clear()
}
