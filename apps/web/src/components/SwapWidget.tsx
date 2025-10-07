'use client'

import { useState, useEffect } from 'react'
import { formatUnits } from 'viem'
import { ChevronDownIcon, ArrowUpDownIcon, SettingsIcon, RefreshCwIcon } from 'lucide-react'
import { fmt } from '../lib/formatters'
import { getConversionRate, formatConversionRate } from '../lib/priceCalculation'
import { getTokenLogo } from '../lib/logoUtils'

interface SwapWidgetProps {
  tokenIn: string
  tokenOut: string
  tokenInSymbol: string
  tokenOutSymbol: string
  tokenInInfo: any
  tokenOutInfo: any
  tokenInBalance: bigint
  tokenOutBalance: bigint
  amount: string
  setAmount: (amount: string) => void
  onTokenSelect: (type: 'in' | 'out') => void
  onSwapDirection: () => void
  quote: any
  loading: boolean
  error: string
  onPreviewTrade: () => void
  onRefresh: () => void
  outputUsdValue: number
  usdEstimate: number
}

export default function SwapWidget({
  tokenIn,
  tokenOut,
  tokenInSymbol,
  tokenOutSymbol,
  tokenInInfo,
  tokenOutInfo,
  tokenInBalance,
  tokenOutBalance,
  amount,
  setAmount,
  onTokenSelect,
  onSwapDirection,
  quote,
  loading,
  error,
  onPreviewTrade,
  onRefresh,
  outputUsdValue,
  usdEstimate,
}: SwapWidgetProps) {
  // Add error boundary for the component - must be before any hooks
  if (!tokenInInfo || !tokenOutInfo) {
    return (
      <div className="w-full max-w-md mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-zinc-200 p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lime-600 mx-auto mb-4"></div>
              <p className="text-zinc-600">Loading token information...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const [conversionRate, setConversionRate] = useState<number>(0)
  const [isUserTyping, setIsUserTyping] = useState(false)

  // Fetch conversion rate when tokens change
  useEffect(() => {
    async function fetchConversionRate() {
      try {
        const rate = await getConversionRate(tokenInSymbol, tokenOutSymbol)
        setConversionRate(rate)
      } catch (error) {
        console.error('Failed to fetch conversion rate:', error)
        setConversionRate(0)
      }
    }

    if (tokenInSymbol && tokenOutSymbol) {
      fetchConversionRate()
    }
  }, [tokenInSymbol, tokenOutSymbol])

  function setAmountByPercentage(percentage: number) {
    if (!tokenInInfo || tokenInBalance === 0n) return
    
    const decimals = tokenInInfo.decimals || 18
    const balanceInUnits = formatUnits(tokenInBalance, decimals)
    const percentageAmount = (Number(balanceInUnits) * percentage / 100).toString()
    setAmount(percentageAmount)
  }

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-zinc-900">Swap</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={onRefresh}
            className="p-2 text-zinc-600 hover:text-zinc-900 transition-colors"
          >
            <RefreshCwIcon className="w-5 h-5" />
          </button>
          <button className="p-2 text-zinc-600 hover:text-zinc-900 transition-colors">
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Swap Widget */}
      <div className="bg-white rounded-2xl shadow-xl border border-zinc-100 p-6 space-y-4">
        {/* Selling Section */}
        <div className="space-y-2">
          <label className="text-sm text-lime-600 font-medium">Selling</label>
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  const inputValue = e.target.value
                  
                  // Validate that input doesn't exceed available balance
                  if (tokenInInfo && tokenInBalance > 0n) {
                    const maxAmount = Number(formatUnits(tokenInBalance, tokenInInfo.decimals))
                    const inputAmount = Number(inputValue)
                    
                    if (inputAmount > maxAmount) {
                      // Don't allow input greater than balance
                      return
                    }
                  }
                  
                  setAmount(inputValue)
                  setIsUserTyping(true)
                  setTimeout(() => setIsUserTyping(false), 2000)
                }}
                onFocus={() => setIsUserTyping(true)}
                onBlur={() => setIsUserTyping(false)}
                className="w-full bg-transparent text-2xl font-semibold text-zinc-900 placeholder-zinc-400 outline-none"
              />
              <div className="text-sm text-zinc-500">
                ≈ ${usdEstimate.toFixed(2)}
              </div>
            </div>
            <button
              onClick={() => onTokenSelect('in')}
              className="flex items-center space-x-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl px-4 py-3 transition-colors"
            >
              <img 
                src={getTokenLogo(tokenIn, tokenInSymbol, tokenInInfo?.logoURI)} 
                alt={tokenInSymbol} 
                className="w-6 h-6 rounded-full" 
                onError={(e) => {
                  // Fallback to generated placeholder if image fails
                  e.currentTarget.src = `data:image/svg+xml;base64,${btoa(`<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="12" fill="#10b981"/><text x="12" y="16" text-anchor="middle" fill="white" font-family="Arial" font-size="12" font-weight="bold">${tokenInSymbol.charAt(0)}</text></svg>`)}`
                }} 
              />
              <span className="text-white font-medium">{tokenInSymbol}</span>
              <ChevronDownIcon className="w-4 h-4 text-zinc-400" />
            </button>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-zinc-500">
              Balance: {fmt(tokenInBalance, tokenInInfo?.decimals || 18)} {tokenInSymbol}
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => setAmountByPercentage(50)}
                className="px-3 py-1 bg-lime-100 hover:bg-lime-200 rounded-lg text-lime-600 hover:text-lime-700 transition-colors"
              >
                Half
              </button>
              <button
                onClick={() => setAmountByPercentage(100)}
                className="px-3 py-1 bg-lime-100 hover:bg-lime-200 rounded-lg text-lime-600 hover:text-lime-700 transition-colors"
              >
                Max
              </button>
            </div>
          </div>
        </div>

        {/* Swap Direction Button */}
        <div className="flex justify-center">
          <button
            onClick={onSwapDirection}
            className="p-3 bg-zinc-200 hover:bg-zinc-300 rounded-xl transition-colors"
          >
            <ArrowUpDownIcon className="w-5 h-5 text-zinc-600" />
          </button>
        </div>

        {/* Buying Section */}
        <div className="space-y-2">
          <label className="text-sm text-lime-600 font-medium">Buying</label>
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <div className="text-2xl font-semibold text-zinc-900">
                {quote?.estimatedOut ? fmt(quote.estimatedOut, tokenOutInfo?.decimals || 18) : '0.00'}
              </div>
              <div className="text-sm text-zinc-500">
                ≈ ${outputUsdValue.toFixed(2)}
              </div>
            </div>
            <button
              onClick={() => onTokenSelect('out')}
              className="flex items-center space-x-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl px-4 py-3 transition-colors"
            >
              <img 
                src={getTokenLogo(tokenOut, tokenOutSymbol, tokenOutInfo?.logoURI)} 
                alt={tokenOutSymbol} 
                className="w-6 h-6 rounded-full" 
                onError={(e) => {
                  // Fallback to generated placeholder if image fails
                  e.currentTarget.src = `data:image/svg+xml;base64,${btoa(`<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="12" fill="#10b981"/><text x="12" y="16" text-anchor="middle" fill="white" font-family="Arial" font-size="12" font-weight="bold">${tokenOutSymbol.charAt(0)}</text></svg>`)}`
                }} 
              />
              <span className="text-white font-medium">{tokenOutSymbol}</span>
              <ChevronDownIcon className="w-4 h-4 text-zinc-400" />
            </button>
          </div>
          <div className="text-sm text-zinc-500">
            Balance: {fmt(tokenOutBalance, tokenOutInfo?.decimals || 18)} {tokenOutSymbol}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-100 border border-red-300 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Action Button */}
        <button
          onClick={onPreviewTrade}
          disabled={!quote || loading || !amount || amount === '0'}
          className="w-full py-4 bg-gradient-to-r from-lime-500 to-green-500 hover:from-lime-400 hover:to-green-400 disabled:from-zinc-300 disabled:to-zinc-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all duration-200"
        >
          {loading ? 'Loading...' : !amount || amount === '0' ? 'Enter an Amount' : 'Preview Trade'}
        </button>

        {/* Swap Rate */}
        {quote && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Swap Rate</span>
              <span className="text-zinc-900">
                1 {tokenInSymbol} = {conversionRate > 0 ? formatConversionRate(conversionRate, tokenOutSymbol) : '0'} {tokenOutSymbol}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Platform Fee (0.2%)</span>
              <span className="text-lime-500">Included in swap</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Estimated Gas</span>
              <span className="text-zinc-900">{fmt(quote.estimatedGas || 0n, 0, 0)} wei</span>
            </div>
          </div>
        )}

          {/* Disclaimer */}
          <div className="text-xs text-zinc-500 text-center pt-2">
            Note: Not all tokens supported yet
          </div>
      </div>
    </div>
  )
}
