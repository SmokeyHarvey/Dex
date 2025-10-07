import { fmt } from '../lib/formatters'

export default function TradeSummary({ quote, onConfirm, onClose, userAddress, tokenInSymbol, tokenOutSymbol, amount }: any) {
  if (!quote) return null

  // Determine if this is an ETH swap or ERC-20 swap
  const isEthSwap = quote.value !== '0' && quote.value !== '0x0'
  
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-zinc-900 rounded-2xl p-6 w-[340px] space-y-3 text-sm border border-gray-700">
        <h3 className="text-lg font-semibold mb-2">Trade Summary</h3>
        
        {quote.needsApproval && (
          <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-3 mb-3">
            <p className="text-yellow-200 text-xs font-medium">⚠️ Token Approval Required</p>
            <p className="text-yellow-300 text-xs mt-1">
              You need to approve {tokenInSymbol} spending before the swap can proceed.
            </p>
          </div>
        )}
        
        {isEthSwap ? (
          <>
            <p>Platform Fee: {fmt(quote.platformFee, 18, 6)} ETH</p>
            <p>Value Sent: {fmt(quote.value, 18, 6)} ETH</p>
          </>
        ) : (
          <>
            <p>Amount: {amount} {tokenInSymbol}</p>
            <p>Platform Fee: {fmt(quote.platformFee, 18, 6)} ETH</p>
          </>
        )}
        <p>Estimated Gas: {fmt(quote.estimatedGas || 0n, 0, 0)} wei</p>
        <p>Your Wallet: {userAddress}</p>
        <p className="text-xs text-gray-400">Fee goes to: {quote.feeReceiver}</p>
        
        <div className="flex gap-2 mt-4">
          <button
            onClick={onConfirm}
            className="flex-1 bg-green-600 py-2 rounded text-white hover:bg-green-500"
          >
            {quote.needsApproval ? 'Approve & Swap' : 'Confirm Swap'}
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-700 py-2 rounded text-white hover:bg-gray-600"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
