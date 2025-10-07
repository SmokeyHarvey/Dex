import { useState, useEffect } from 'react'
import { formatTokenAmount, formatCurrency } from '@/lib/formatters'
import { chartService } from '@/lib/charts'
import { TrendingUp, TrendingDown, Info } from 'lucide-react'

interface QuotePreviewProps {
  tokenIn: string
  tokenOut: string
  amountIn: string
  expectedOutput?: bigint
  platformFee?: bigint
  gasEstimate?: bigint
  priceImpact?: number
  slippage?: number
}

export default function QuotePreview({
  tokenIn,
  tokenOut,
  amountIn,
  expectedOutput,
  platformFee,
  gasEstimate,
  priceImpact,
  slippage = 0.5
}: QuotePreviewProps) {
  const [tokenInfo, setTokenInfo] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (tokenOut && tokenOut !== '0x0000000000000000000000000000000000000000') {
      setLoading(true)
      chartService.getTokenInfo(tokenOut).then((info) => {
        setTokenInfo(info)
        setLoading(false)
      })
    }
  }, [tokenOut])

  if (!expectedOutput && !platformFee && !gasEstimate) {
    return null
  }

  return (
    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
      <div className="flex items-center space-x-2">
        <Info className="w-4 h-4 text-gray-500" />
        <h3 className="font-medium text-gray-900">Quote Preview</h3>
      </div>

      <div className="space-y-2 text-sm">
        {expectedOutput && (
          <div className="flex justify-between">
            <span className="text-gray-600">Expected Output:</span>
            <span className="font-medium">
              {formatTokenAmount(expectedOutput)} {tokenInfo?.symbol || 'TOKENS'}
            </span>
          </div>
        )}

        {priceImpact !== undefined && (
          <div className="flex justify-between">
            <span className="text-gray-600">Price Impact:</span>
            <span className={`font-medium flex items-center space-x-1 ${
              priceImpact > 5 ? 'text-red-600' : priceImpact > 1 ? 'text-yellow-600' : 'text-green-600'
            }`}>
              {priceImpact > 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              <span>{Math.abs(priceImpact).toFixed(2)}%</span>
            </span>
          </div>
        )}

        <div className="flex justify-between">
          <span className="text-gray-600">Slippage Tolerance:</span>
          <span className="font-medium">{slippage}%</span>
        </div>

        {gasEstimate && (
          <div className="flex justify-between">
            <span className="text-gray-600">Gas Estimate:</span>
            <span className="font-medium">{gasEstimate.toString()}</span>
          </div>
        )}

        {platformFee && (
          <div className="flex justify-between text-primary-600 border-t pt-2">
            <span className="font-medium">Platform Fee:</span>
            <span className="font-medium">
              {formatCurrency(Number(formatTokenAmount(platformFee)))}
            </span>
          </div>
        )}

        {tokenInfo && (
          <div className="border-t pt-2 space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-600">Current Price:</span>
              <span className="font-medium">${tokenInfo.price.toFixed(6)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">24h Change:</span>
              <span className={`font-medium flex items-center space-x-1 ${
                tokenInfo.priceChange24h >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {tokenInfo.priceChange24h >= 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                <span>{Math.abs(tokenInfo.priceChange24h).toFixed(2)}%</span>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
