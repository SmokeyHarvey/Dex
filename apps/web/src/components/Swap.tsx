'use client'

import { useState, useEffect } from 'react'
import { parseUnits, formatUnits, encodeFunctionData } from 'viem'
import { useAccount, useWalletClient } from 'wagmi'
import { erc20Abi } from 'viem'
import { useQuote } from '../lib/useQuote'
import { getContractSwap } from '../lib/contractSwap'
// import { getDirectSushiSwap } from '../lib/directSushiSwap' // No longer needed
// import { getTestContractSwap } from '../lib/testContract' // No longer needed
import { useInterval } from '../hooks/useInterval'
import { useTxStatus } from '../hooks/useTxStatus'
import { getUsdPrice } from '../lib/prices'
import { saveSwapHistory, getSwapHistory } from '../lib/history'
import { recordAnalytics } from '../lib/analytics'
import { calculatePriceImpact } from '../lib/priceImpact'
import { getTokenInfo } from '../lib/tokens'
import { getTokenBalance, clearBalanceCache } from '../lib/balances'
import { swapTracking, calculateUSDValue } from '../lib/swapTracking'
import TradeSummary from './TradeSummary'
import TokenSelector from './TokenSelector'
import Toast from './Toast'
import LoadingSkeleton from './LoadingSkeleton'
import TxStatus from './TxStatus'
import AnalyticsDashboard from './AnalyticsDashboard'
import Dashboard from './Dashboard'
import Header from './Header'
import SwapWidget from './SwapWidget'
import LiveStats from './LiveStats'
import { fmt } from '../lib/formatters'

export default function Swap() {
  const { address, isConnected } = useAccount()
  const { data: walletClient } = useWalletClient()
  const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 8453)

  const [tokenIn, setTokenIn] = useState('0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE') // ETH (SushiSwap format)
  const [tokenOut, setTokenOut] = useState('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913') // USDC on Base network
  const [tokenInSymbol, setTokenInSymbol] = useState('ETH')
  const [tokenOutSymbol, setTokenOutSymbol] = useState('USDC')
  const [amount, setAmount] = useState('1')

  const [showSummary, setShowSummary] = useState(false)
  const [txHash, setTxHash] = useState<string>()
  const [toast, setToast] = useState<any>(null)
  const [usdValue, setUsdValue] = useState<number>(0)
  const [history, setHistory] = useState<any[]>([])
  const [priceImpact, setPriceImpact] = useState<number>(0)
  const [prevQuoteOut, setPrevQuoteOut] = useState<bigint>(0n)
  const [showDashboard, setShowDashboard] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [userVolume, setUserVolume] = useState(0)
  const [showTokenModal, setShowTokenModal] = useState<'in' | 'out' | null>(null)
  const [tokenInInfo, setTokenInInfo] = useState<any>(null)
  const [tokenOutInfo, setTokenOutInfo] = useState<any>(null)
  const [tokenInBalance, setTokenInBalance] = useState<bigint>(0n)
  const [tokenOutBalance, setTokenOutBalance] = useState<bigint>(0n)
  const [isUserTyping, setIsUserTyping] = useState(false)
  const [outputUsdValue, setOutputUsdValue] = useState<number>(0)
  const [usdEstimate, setUsdEstimate] = useState<number>(0)
  const txStatus = useTxStatus(txHash)

  // Use contract swap instead of direct SushiSwap
  const [quote, setQuote] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Calculate USD values
  useEffect(() => {
    async function calculateUsdValues() {
      if (amount && tokenInInfo) {
        try {
          const price = await getUsdPrice(tokenInSymbol.toLowerCase())
          const inputAmount = Number(amount)
          const usdValue = price * inputAmount
          setUsdEstimate(usdValue)
        } catch (error) {
          console.error('Error calculating USD value:', error)
          setUsdEstimate(0)
        }
      } else {
        setUsdEstimate(0)
      }
    }
    calculateUsdValues()
  }, [amount, tokenInSymbol, tokenInInfo])

  useEffect(() => {
    async function calculateOutputUsdValue() {
      if (quote?.estimatedOut && tokenOutInfo) {
        try {
          const price = await getUsdPrice(tokenOutSymbol.toLowerCase())
          const outputAmount = Number(formatUnits(quote.estimatedOut, tokenOutInfo.decimals))
          const usdValue = price * outputAmount
          setOutputUsdValue(usdValue)
        } catch (error) {
          console.error('Error calculating output USD value:', error)
          setOutputUsdValue(0)
        }
      } else {
        setOutputUsdValue(0)
      }
    }
    calculateOutputUsdValue()
  }, [quote?.estimatedOut, tokenOutSymbol, tokenOutInfo])

  // Initialize token info on component mount
  useEffect(() => {
    async function initializeTokenInfo() {
      try {
        console.log('[Swap] Initializing token info for:', { tokenIn, tokenOut })
        const inInfo = await getTokenInfo(tokenIn)
        const outInfo = await getTokenInfo(tokenOut)
        console.log('[Swap] Token info loaded:', { inInfo, outInfo })
        setTokenInInfo(inInfo)
        setTokenOutInfo(outInfo)
      } catch (error) {
        console.error('[Swap] Error initializing token info:', error)
        // Set fallback token info to prevent component from not rendering
        setTokenInInfo({
          address: tokenIn,
          symbol: tokenInSymbol,
          name: tokenInSymbol,
          decimals: 18,
          logoURI: null
        })
        setTokenOutInfo({
          address: tokenOut,
          symbol: tokenOutSymbol,
          name: tokenOutSymbol,
          decimals: 18,
          logoURI: null
        })
      }
    }
    initializeTokenInfo()
  }, [tokenIn, tokenOut, tokenInSymbol, tokenOutSymbol])

  // Fetch token balances
  useEffect(() => {
    async function fetchBalances() {
      if (!address || !tokenIn || !tokenOut) return
      
      try {
        const requestStamp = Date.now()
        ;(fetchBalances as any).lastStamp = requestStamp
        console.log('[Balance] Fetching balances for:', {
          address,
          tokenIn,
          tokenOut,
          tokenInSymbol,
          tokenOutSymbol
        })
        
        const [inBalance, outBalance] = await Promise.all([
          getTokenBalance(tokenIn, address),
          getTokenBalance(tokenOut, address)
        ])
        if ((fetchBalances as any).lastStamp !== requestStamp) {
          // A newer request finished; discard this result to avoid flicker
          return
        }
        
        console.log('[Balance] Fetched balances:', {
          tokenIn,
          tokenInSymbol,
          inBalance: inBalance.toString(),
          tokenOut,
          tokenOutSymbol,
          outBalance: outBalance.toString()
        })
        
        setTokenInBalance(inBalance)
        setTokenOutBalance(outBalance)
      } catch (error) {
        console.error('Error fetching balances:', error)
      }
    }
    
    // Fetch immediately and then every 30 seconds (reduced frequency)
    fetchBalances()
    const interval = setInterval(fetchBalances, 30000)
    return () => clearInterval(interval)
  }, [address, tokenIn, tokenOut, tokenInSymbol, tokenOutSymbol])

  // Function to manually refresh balances
  async function refreshBalances() {
    if (!address || !tokenIn || !tokenOut) return
    
    try {
      console.log('[Balance] Manually refreshing balances...')
      const requestStamp = Date.now()
      ;(refreshBalances as any).lastStamp = requestStamp
      const [inBalance, outBalance] = await Promise.all([
        getTokenBalance(tokenIn, address),
        getTokenBalance(tokenOut, address)
      ])
      if ((refreshBalances as any).lastStamp !== requestStamp) return
      
      console.log('[Balance] Refreshed balances:', {
        tokenIn,
        tokenInSymbol,
        inBalance: inBalance.toString(),
        tokenOut,
        tokenOutSymbol,
        outBalance: outBalance.toString()
      })
      
      setTokenInBalance(inBalance)
      setTokenOutBalance(outBalance)
    } catch (error) {
      console.error('Error refreshing balances:', error)
    }
  }

  // Function to handle token selection and refresh balances
  async function handleTokenSelect(type: 'in' | 'out', token: any) {
    if (type === 'in') {
      setTokenIn(token.address)
      setTokenInSymbol(token.symbol)
      setTokenInInfo(token)
    } else {
      setTokenOut(token.address)
      setTokenOutSymbol(token.symbol)
      setTokenOutInfo(token)
    }
    
    // Refresh balances after token selection
    setTimeout(async () => {
      await refreshBalances()
    }, 500)
  }

  // Function to swap token directions
  function swapDirection() {
    const tempToken = tokenIn
    const tempSymbol = tokenInSymbol
    const tempInfo = tokenInInfo
    const tempBalance = tokenInBalance
    
    setTokenIn(tokenOut)
    setTokenInSymbol(tokenOutSymbol)
    setTokenInInfo(tokenOutInfo)
    setTokenInBalance(tokenOutBalance)
    
    setTokenOut(tempToken)
    setTokenOutSymbol(tempSymbol)
    setTokenOutInfo(tempInfo)
    setTokenOutBalance(tempBalance)
    
    // Reset amount when swapping direction
    setAmount('')
    
    // Refresh balances after direction swap
    setTimeout(async () => {
      await refreshBalances()
    }, 500)
  }

  // Function to set amount by percentage of balance
  function setAmountByPercentage(percentage: number) {
    if (!tokenInInfo || tokenInBalance === 0n) return
    
    const decimals = tokenInInfo.decimals || 18
    const balanceInUnits = formatUnits(tokenInBalance, decimals)
    const percentageAmount = (Number(balanceInUnits) * percentage / 100).toString()
    setAmount(percentageAmount)
  }

  // Comprehensive refresh function that refreshes both quotes and balances
  async function refreshAll() {
    console.log('[Swap] Refreshing quotes and balances...')
    await Promise.all([
      fetchContractQuote(),
      refreshBalances()
    ])
    console.log('[Swap] Refresh complete!')
  }

  async function fetchContractQuote() {
    if (!address || !amount || amount === '0') {
      setQuote(null)
      return
    }

    try {
      setLoading(true)
      setError('')

      // Use our deployed SwapWithFee contract
      console.log('[Swap] Using SwapWithFee contract for fee collection')
      const contractQuote = await getContractSwap({
        chainId,
        tokenIn,
        tokenOut,
        sender: address,
        amount: parseUnits(amount || '0', tokenInInfo?.decimals || 18),
      })

      setQuote(contractQuote)
    } catch (err: any) {
      setError(err.message)
      setQuote(null)
    } finally {
      setLoading(false)
    }
  }

  // Fetch quote when dependencies change
  useEffect(() => {
    if (amount && address && tokenInInfo) {
      fetchContractQuote()
    }
  }, [amount, tokenIn, tokenOut, address, tokenInInfo])

  const refresh = fetchContractQuote

  useEffect(() => setHistory(getSwapHistory()), [])

  // Only auto-refresh when user is not typing
  useInterval(() => {
    if (!isUserTyping) {
      refresh()
    }
  }, 30_000)

  // --- Calculate USD value of output ---
  useEffect(() => {
    if (quote?.estimatedOut && tokenOutInfo) {
      getUsdPrice(tokenOutSymbol.toLowerCase()).then((price) => {
        const outputAmount = Number(formatUnits(quote.estimatedOut, tokenOutInfo.decimals))
        setOutputUsdValue(price * outputAmount)
      })
    }
  }, [quote?.estimatedOut, tokenOutSymbol, tokenOutInfo])

  // --- Fetch token balances ---
  useEffect(() => {
    async function fetchBalances() {
      if (!address || !tokenIn || !tokenOut) return
      
      try {
        console.log('[Balance] Fetching balances for:', {
          address,
          tokenIn,
          tokenOut,
          tokenInSymbol,
          tokenOutSymbol
        })
        
        // Fetch balances in parallel
        const [inBalance, outBalance] = await Promise.all([
          getTokenBalance(tokenIn, address),
          getTokenBalance(tokenOut, address)
        ])
        
        console.log('[Balance] Fetched balances:', {
          tokenIn,
          tokenInSymbol,
          inBalance: inBalance.toString(),
          tokenOut,
          tokenOutSymbol,
          outBalance: outBalance.toString()
        })
        
        setTokenInBalance(inBalance)
        setTokenOutBalance(outBalance)
      } catch (error) {
        console.error('Error fetching balances:', error)
      }
    }
    
    // Add a small delay to ensure token info is loaded
    const timeoutId = setTimeout(fetchBalances, 100)
    return () => clearTimeout(timeoutId)
  }, [address, tokenIn, tokenOut, tokenInSymbol, tokenOutSymbol])

  // --- Percentage selector functions ---
  function setAmountByPercentage(percentage: number) {
    if (!tokenInInfo || tokenInBalance === 0n) return
    
    const decimals = tokenInInfo.decimals || 18
    const balanceInUnits = formatUnits(tokenInBalance, decimals)
    const percentageAmount = (Number(balanceInUnits) * percentage / 100).toString()
    setAmount(percentageAmount)
  }

  // --- Refresh balances function ---
  async function refreshBalances() {
    if (!address || !tokenIn || !tokenOut) return
    
    try {
      console.log('[Balance] Manually refreshing balances...')
      const [inBalance, outBalance] = await Promise.all([
        getTokenBalance(tokenIn, address),
        getTokenBalance(tokenOut, address)
      ])
      
      console.log('[Balance] Refreshed balances:', {
        tokenIn,
        tokenInSymbol,
        inBalance: inBalance.toString(),
        tokenOut,
        tokenOutSymbol,
        outBalance: outBalance.toString()
      })
      
      setTokenInBalance(inBalance)
      setTokenOutBalance(outBalance)
    } catch (error) {
      console.error('Error refreshing balances:', error)
    }
  }

  // --- Swap direction function ---
  function swapDirection() {
    const tempToken = tokenIn
    const tempSymbol = tokenInSymbol
    const tempInfo = tokenInInfo
    
    setTokenIn(tokenOut)
    setTokenInSymbol(tokenOutSymbol)
    setTokenInInfo(tokenOutInfo)
    
    setTokenOut(tempToken)
    setTokenOutSymbol(tempSymbol)
    setTokenOutInfo(tempInfo)
    
    // Reset amount when swapping direction
    setAmount('')
    
    // Always refresh balances from chain to avoid swapped/mismatched UI balances
    setTimeout(() => {
      refreshBalances()
    }, 0)
  }

  // --- Calculate price impact ---
  useEffect(() => {
    if (quote?.estimatedOut && prevQuoteOut !== 0n) {
      const impact = calculatePriceImpact(prevQuoteOut, quote.estimatedOut)
      setPriceImpact(impact)
    }
    if (quote?.estimatedOut) setPrevQuoteOut(quote.estimatedOut)
  }, [quote])

  // --- Load token info ---
  useEffect(() => {
    async function loadTokens() {
      const inInfo = await getTokenInfo(tokenIn)
      const outInfo = await getTokenInfo(tokenOut)
      setTokenInInfo(inInfo)
      setTokenOutInfo(outInfo)
    }
    loadTokens()
  }, [tokenIn, tokenOut])

  async function executeSwap() {
    if (!walletClient || !quote) return
    
    // Validate input amount doesn't exceed balance
    if (tokenInInfo && tokenInBalance > 0n) {
      const maxAmount = Number(formatUnits(tokenInBalance, tokenInInfo.decimals))
      const inputAmount = Number(amount)
      
      if (inputAmount > maxAmount) {
        setToast({ 
          message: `Insufficient ${tokenInSymbol} balance. You have ${maxAmount.toFixed(6)} ${tokenInSymbol}`, 
          type: 'error' 
        })
        return
      }
    }
    
    // Close the summary modal immediately when swap starts
    setShowSummary(false)
    
    try {
      let hash: string

      // If approval is needed, send approval transaction first
      if (quote.needsApproval && quote.approvalTx) {
        console.log('[Swap] Approval needed for token:', tokenInSymbol)
        console.log('[Swap] Approval transaction:', quote.approvalTx)
        
        setToast({ message: `Approving ${tokenInSymbol}...`, type: 'info' })
        
        const approvalHash = await walletClient.sendTransaction({
          to: quote.approvalTx.to,
          data: quote.approvalTx.data,
          value: BigInt(quote.approvalTx.value),
        })
        
        console.log('[Swap] Approval transaction sent:', approvalHash)
        setToast({ message: 'Approval sent! Waiting for confirmation...', type: 'info' })
        
        // Wait for approval to be confirmed (simplified - in production you'd poll for receipt)
        await new Promise(resolve => setTimeout(resolve, 5000)) // Increased wait time
        
        setToast({ message: 'Approval confirmed! Sending swap transaction...', type: 'info' })
        
        // Re-fetch quote after approval to ensure needsApproval is false
        console.log('[Swap] Re-fetching quote after approval...')
        await fetchContractQuote()
      }

      // Send transaction to our SwapWithFee contract
      setToast({ message: 'Executing swap via SwapWithFee contract...', type: 'info' })
      
      console.log('[Swap] Sending transaction:', {
        to: quote.to,
        value: quote.value,
        data: quote.data,
        needsApproval: quote.needsApproval,
        isContractSwap: quote.isContractSwap,
        contractAddress: quote.contractAddress,
      })
      
      // Send transaction to our SwapWithFee contract
      // The contract will handle fee collection and route to RedSnwapper
      hash = await walletClient.sendTransaction({
        to: quote.to, // Our SwapWithFee contract address
        data: quote.data, // Contract function call
        value: BigInt(quote.value), // Amount user is sending
      })
      
      setTxHash(hash)
      setToast({ message: 'Swap sent successfully! Waiting for confirmation...', type: 'success' })

      // Clear balance cache and refresh balances after successful swap
      console.log('[Swap] Clearing cache and refreshing balances after successful swap...')
      clearBalanceCache(address, tokenIn)
      clearBalanceCache(address, tokenOut)
      await refreshBalances()

      // Store swap data for recording after confirmation
      const swapDataForRecording = {
        hash,
        address,
        tokenIn,
        tokenOut,
        amount,
        tokenInSymbol,
        tokenOutSymbol,
        tokenInInfo,
        tokenOutInfo,
        quote
      }
      
      // Store in a temporary location for recording after confirmation
      ;(window as any).pendingSwapData = { ...swapDataForRecording, recorded: false }
      console.log('[Swap] Stored swap data for recording after confirmation:', swapDataForRecording)

      // Fallback: Record swap after 30 seconds if confirmation listener doesn't fire
      setTimeout(async () => {
        const pendingData = (window as any).pendingSwapData
        if (pendingData && pendingData.hash === hash && !pendingData.recorded) {
          console.log('[SwapTracking] Fallback: Recording swap after timeout:', pendingData)
          
          try {
            const { hash, address, tokenIn, tokenOut, amount, tokenInSymbol, tokenOutSymbol, tokenInInfo, tokenOutInfo, quote } = pendingData
            
            const amountIn = parseUnits(amount || '0', tokenInInfo?.decimals || 18)
            const amountOut = quote.estimatedOut || 0n
            const feeAmount = parseUnits(quote.platformFee || '0', tokenInInfo?.decimals || 18)
            
            let usdValue = 0
            try {
              usdValue = await calculateUSDValue(amountIn, tokenInInfo?.decimals || 18, tokenInSymbol)
              if (!usdValue || usdValue === 0) {
                const fallbackUsd = await calculateUSDValue(amountOut, tokenOutInfo?.decimals || 18, tokenOutSymbol)
                usdValue = fallbackUsd || 0
              }
              if (!usdValue || usdValue === 0) {
                const amountFormatted = Number(formatUnits(amountIn, tokenInInfo?.decimals || 18))
                const fallbackPrices: Record<string, number> = {
                  'ETH': 3000, 'USDC': 1, 'USDT': 1, 'WETH': 3000, 'AERO': 0.5
                }
                const fallbackPrice = fallbackPrices[tokenInSymbol] || 1
                usdValue = amountFormatted * fallbackPrice
              }
            } catch (error) {
              console.error('[SwapTracking] Error calculating USD value:', error)
              const amountFormatted = Number(formatUnits(amountIn, tokenInInfo?.decimals || 18))
              usdValue = amountFormatted * 1
            }
            
            const swapData = {
              userAddress: address || '',
              tokenIn: tokenIn || '',
              tokenOut: tokenOut || '',
              amountIn,
              amountOut,
              amountInFormatted: amount || '0',
              amountOutFormatted: formatUnits(amountOut, tokenOutInfo?.decimals || 18),
              tokenInSymbol,
              tokenOutSymbol,
              tokenInDecimals: tokenInInfo?.decimals || 18,
              tokenOutDecimals: tokenOutInfo?.decimals || 18,
              usdValue,
              feeAmount,
              feeAmountFormatted: quote.platformFee || '0',
              txHash: hash,
              chainId: 8453
            }
            
            console.log('[SwapTracking] Fallback: Recording swap with data:', swapData)
            const recordedSwap = swapTracking.recordSwap(swapData)
            console.log('[SwapTracking] Fallback: Swap recorded successfully:', recordedSwap)
            
            // Mark as recorded to prevent double recording
            if ((window as any).pendingSwapData) {
              (window as any).pendingSwapData.recorded = true
            }
            
            // Dispatch event to update UI
            window.dispatchEvent(new CustomEvent('machaswap:swap-recorded', { detail: recordedSwap }))
            
            // Clear pending data
            delete (window as any).pendingSwapData
            
            // Update user volume display
            if (address) {
              const stats = swapTracking.getUserVolumeStats(address)
              setUserVolume(stats.totalVolumeUSD)
            }
            
          } catch (error) {
            console.error('[SwapTracking] Fallback: Failed to record swap:', error)
          }
        }
      }, 30000) // 30 second fallback

      // Immediate fallback: Record swap after 10 seconds if confirmation listener doesn't fire
      setTimeout(async () => {
        const pendingData = (window as any).pendingSwapData
        if (pendingData && pendingData.hash === hash && !pendingData.recorded) {
          console.log('[SwapTracking] Immediate fallback: Recording swap after 10s:', pendingData)
          
          try {
            const { hash, address, tokenIn, tokenOut, amount, tokenInSymbol, tokenOutSymbol, tokenInInfo, tokenOutInfo, quote } = pendingData
            
            const amountIn = parseUnits(amount || '0', tokenInInfo?.decimals || 18)
            const amountOut = quote.estimatedOut || 0n
            const feeAmount = parseUnits(quote.platformFee || '0', tokenInInfo?.decimals || 18)
            
            let usdValue = 0
            try {
              usdValue = await calculateUSDValue(amountIn, tokenInInfo?.decimals || 18, tokenInSymbol)
              if (!usdValue || usdValue === 0) {
                const fallbackUsd = await calculateUSDValue(amountOut, tokenOutInfo?.decimals || 18, tokenOutSymbol)
                usdValue = fallbackUsd || 0
              }
              if (!usdValue || usdValue === 0) {
                const amountFormatted = Number(formatUnits(amountIn, tokenInInfo?.decimals || 18))
                const fallbackPrices: Record<string, number> = {
                  'ETH': 3000, 'USDC': 1, 'USDT': 1, 'WETH': 3000, 'AERO': 0.5
                }
                const fallbackPrice = fallbackPrices[tokenInSymbol] || 1
                usdValue = amountFormatted * fallbackPrice
              }
            } catch (error) {
              console.error('[SwapTracking] Error calculating USD value:', error)
              const amountFormatted = Number(formatUnits(amountIn, tokenInInfo?.decimals || 18))
              usdValue = amountFormatted * 1
            }
            
            const swapData = {
              userAddress: address || '',
              tokenIn: tokenIn || '',
              tokenOut: tokenOut || '',
              amountIn,
              amountOut,
              amountInFormatted: amount || '0',
              amountOutFormatted: formatUnits(amountOut, tokenOutInfo?.decimals || 18),
              tokenInSymbol,
              tokenOutSymbol,
              tokenInDecimals: tokenInInfo?.decimals || 18,
              tokenOutDecimals: tokenOutInfo?.decimals || 18,
              usdValue,
              feeAmount,
              feeAmountFormatted: quote.platformFee || '0',
              txHash: hash,
              chainId: 8453
            }
            
            console.log('[SwapTracking] Immediate fallback: Recording swap with data:', swapData)
            const recordedSwap = swapTracking.recordSwap(swapData)
            console.log('[SwapTracking] Immediate fallback: Swap recorded successfully:', recordedSwap)
            
            // Mark as recorded to prevent double recording
            if ((window as any).pendingSwapData) {
              (window as any).pendingSwapData.recorded = true
            }
            
            // Dispatch event to update UI
            window.dispatchEvent(new CustomEvent('machaswap:swap-recorded', { detail: recordedSwap }))
            
            // Update user volume display
            if (address) {
              const stats = swapTracking.getUserVolumeStats(address)
              setUserVolume(stats.totalVolumeUSD)
            }
            
          } catch (error) {
            console.error('[SwapTracking] Immediate fallback: Failed to record swap:', error)
          }
        }
      }, 10000) // 10 second immediate fallback

      // Save to history
      const historyEntry = {
        hash,
        time: new Date().toISOString(),
        tokenInSymbol,
        tokenOutSymbol,
        amount,
        fee: quote.platformFee,
      }
      saveSwapHistory(historyEntry)
      setHistory(getSwapHistory())

      // Record analytics
      recordAnalytics({ amount, fee: quote.platformFee })

      // Final balance refresh after all tracking is complete
      console.log('[Swap] Final balance refresh after swap completion...')
      clearBalanceCache(address, tokenIn)
      clearBalanceCache(address, tokenOut)
      await refreshBalances()

    } catch (err: any) {
      console.error('[Swap] Transaction failed:', err)
      setToast({ 
        message: `Swap failed: ${err.message || 'Unknown error'}`, 
        type: 'error' 
      })
    }
  }

  // Monitor transaction status and refresh balances when confirmed
  useEffect(() => {
    if (txHash && txStatus?.status === 'success') {
      (async () => {
        console.log('[Swap] Transaction confirmed, refreshing balances...')
        setToast({ message: 'Swap completed successfully! 🎉', type: 'success' })
        await refreshBalances()
        
        // Record swap transaction for volume tracking after confirmation
        const pendingData = (window as any).pendingSwapData
        if (pendingData && pendingData.hash === txHash && !pendingData.recorded) {
          console.log('[SwapTracking] Recording confirmed swap:', pendingData)
          
          try {
            const { hash, address, tokenIn, tokenOut, amount, tokenInSymbol, tokenOutSymbol, tokenInInfo, tokenOutInfo, quote } = pendingData
            
            const amountIn = parseUnits(amount || '0', tokenInInfo?.decimals || 18)
            const amountOut = quote.estimatedOut || 0n
            const feeAmount = parseUnits(quote.platformFee || '0', tokenInInfo?.decimals || 18)
            
            let usdValue = 0
            try {
              usdValue = await calculateUSDValue(amountIn, tokenInInfo?.decimals || 18, tokenInSymbol)
              if (!usdValue || usdValue === 0) {
                const fallbackUsd = await calculateUSDValue(amountOut, tokenOutInfo?.decimals || 18, tokenOutSymbol)
                usdValue = fallbackUsd || 0
              }
              if (!usdValue || usdValue === 0) {
                const amountFormatted = Number(formatUnits(amountIn, tokenInInfo?.decimals || 18))
                const fallbackPrices: Record<string, number> = {
                  'ETH': 3000, 'USDC': 1, 'USDT': 1, 'WETH': 3000, 'AERO': 0.5
                }
                const fallbackPrice = fallbackPrices[tokenInSymbol] || 1
                usdValue = amountFormatted * fallbackPrice
              }
            } catch (error) {
              console.error('[SwapTracking] Error calculating USD value:', error)
              const amountFormatted = Number(formatUnits(amountIn, tokenInInfo?.decimals || 18))
              usdValue = amountFormatted * 1
            }
            
            const swapData = {
              userAddress: address || '',
              tokenIn: tokenIn || '',
              tokenOut: tokenOut || '',
              amountIn,
              amountOut,
              amountInFormatted: amount || '0',
              amountOutFormatted: formatUnits(amountOut, tokenOutInfo?.decimals || 18),
              tokenInSymbol,
              tokenOutSymbol,
              tokenInDecimals: tokenInInfo?.decimals || 18,
              tokenOutDecimals: tokenOutInfo?.decimals || 18,
              usdValue,
              feeAmount,
              feeAmountFormatted: quote.platformFee || '0',
              txHash: hash,
              chainId: 8453
            }
            
            console.log('[SwapTracking] Recording swap with data:', swapData)
            const recordedSwap = swapTracking.recordSwap(swapData)
            console.log('[SwapTracking] Swap recorded successfully:', recordedSwap)
            
            // Mark as recorded to prevent double recording
            if ((window as any).pendingSwapData) {
              (window as any).pendingSwapData.recorded = true
            }
            
            // Dispatch event to update UI
            window.dispatchEvent(new CustomEvent('machaswap:swap-recorded', { detail: recordedSwap }))
            
            // Clear pending data
            delete (window as any).pendingSwapData
            
          } catch (error) {
            console.error('[SwapTracking] Failed to record confirmed swap:', error)
          }
        }
        
        // Update user volume display
        if (address) {
          const stats = swapTracking.getUserVolumeStats(address)
          setUserVolume(stats.totalVolumeUSD)
        }
      })()
    }
  }, [txHash, txStatus?.status, address])

  // Listen for swap events to update volume display
  useEffect(() => {
    if (address) {
      const onSwapRecorded = () => {
        const stats = swapTracking.getUserVolumeStats(address)
        setUserVolume(stats.totalVolumeUSD)
      }
      
      window.addEventListener('machaswap:swap-recorded', onSwapRecorded as EventListener)
      return () => {
        window.removeEventListener('machaswap:swap-recorded', onSwapRecorded as EventListener)
      }
    }
  }, [address])

  // Refresh balances when wallet connects
  useEffect(() => {
    if (isConnected && address) {
      console.log('[Swap] Wallet connected, refreshing balances...')
      refreshBalances()
      
      // Initialize user volume
      const stats = swapTracking.getUserVolumeStats(address)
      setUserVolume(stats.totalVolumeUSD)
    }
  }, [isConnected, address])

  // Show SwapWidget even when not connected, but with a message
  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-lime-200 via-green-100 to-lime-200">
        <Header />
        
        {/* Base Network Info */}
        {chainId === 8453 && (
          <div className="bg-lime-100 border border-lime-200 rounded-lg p-3 mx-4 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-lime-500 rounded-full"></div>
                <span className="text-lime-800 text-sm font-bold">Base Network</span>
              </div>
              <button
                onClick={() => setShowAnalytics(true)}
                className="px-3 py-1 bg-lime-600 hover:bg-lime-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span>Analytics</span>
              </button>
            </div>
            <p className="text-lime-700 text-xs mt-1">
              Connected to Base network with real SushiSwap quotes.
            </p>
          </div>
        )}

        {/* Main Content */}
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4">
          <SwapWidget
            tokenIn={tokenIn}
            tokenOut={tokenOut}
            tokenInSymbol={tokenInSymbol}
            tokenOutSymbol={tokenOutSymbol}
            tokenInInfo={tokenInInfo}
            tokenOutInfo={tokenOutInfo}
            tokenInBalance={tokenInBalance}
            tokenOutBalance={tokenOutBalance}
            amount={amount}
            setAmount={setAmount}
            onTokenSelect={(type) => setShowTokenModal(type)}
            onSwapDirection={swapDirection}
            quote={quote}
            loading={loading}
            error={error}
            onPreviewTrade={() => setShowSummary(true)}
            onRefresh={refreshAll}
            outputUsdValue={0}
            usdEstimate={0}
          />
        </div>

        {/* Live Stats Overlay */}
        <LiveStats />

        {/* Analytics Dashboard */}
        <AnalyticsDashboard 
          isOpen={showAnalytics} 
          onClose={() => setShowAnalytics(false)} 
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-lime-200 via-green-100 to-lime-200">
      <Header />
      
      {/* Toast Notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Base Network Info */}
      {chainId === 8453 && (
        <div className="bg-lime-100 border border-lime-200 rounded-lg p-3 mx-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-lime-500 rounded-full"></div>
              <span className="text-lime-800 text-sm font-bold">Base Network</span>
            </div>
            <button
              onClick={() => setShowAnalytics(true)}
              className="px-3 py-1 bg-lime-600 hover:bg-lime-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>Analytics</span>
            </button>
          </div>
          <p className="text-lime-700 text-xs mt-1">
            Connected to Base network with real SushiSwap quotes.
          </p>
        </div>
      )}

      {/* User Volume Display */}
      {isConnected && address && userVolume > 0 && (
          <div className="bg-white border border-lime-200 rounded-lg p-4 mx-4 mb-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-lime-500 to-green-600 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-zinc-600">Your Trading Volume</p>
                  <p className="text-xl font-bold text-zinc-900">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0
                    }).format(userVolume)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-zinc-600">{swapTracking.getUserVolumeStats(address).totalSwaps} swaps</p>
                <p className="text-xs text-zinc-500">
                  {swapTracking.getUserVolumeStats(address).lastSwap ? new Date(swapTracking.getUserVolumeStats(address).lastSwap).toLocaleDateString() : 'No swaps yet'}
                </p>
              </div>
            </div>
            <div className="mt-2 text-xs text-zinc-500">
              💡 Volume is calculated as the USD value of tokens you've swapped (e.g., $4 ETH → USDC + $4 USDC → ETH = $8 total volume)
            </div>
          </div>
      )}

          {/* Main Content */}
          <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4">
            <SwapWidget
          tokenIn={tokenIn}
          tokenOut={tokenOut}
          tokenInSymbol={tokenInSymbol}
          tokenOutSymbol={tokenOutSymbol}
          tokenInInfo={tokenInInfo}
          tokenOutInfo={tokenOutInfo}
          tokenInBalance={tokenInBalance}
          tokenOutBalance={tokenOutBalance}
          amount={amount}
          setAmount={setAmount}
          onTokenSelect={(type) => setShowTokenModal(type)}
          onSwapDirection={swapDirection}
          quote={quote}
          loading={loading}
          error={error}
          onPreviewTrade={() => setShowSummary(true)}
          onRefresh={refreshAll}
          outputUsdValue={outputUsdValue}
          usdEstimate={usdEstimate}
        />
      </div>

      {/* Live Stats Overlay */}
      <LiveStats />

      {/* Trade Summary Modal */}
      {showSummary && (
        <TradeSummary
          quote={quote}
          onConfirm={executeSwap}
          onClose={() => setShowSummary(false)}
          userAddress={address}
          tokenInSymbol={tokenInSymbol}
          tokenOutSymbol={tokenOutSymbol}
          amount={amount}
        />
      )}

      {/* Token Selector Modal */}
      {showTokenModal && (
        <TokenSelector
          isOpen={true}
          user={address}
          onSelect={async (token: any) => {
            if (showTokenModal === 'in') {
              setTokenIn(token.address)
              setTokenInSymbol(token.symbol)
              setTokenInInfo(token)
              
              // Immediately fetch the balance for the new token
              if (address) {
                try {
                  const balance = await getTokenBalance(token.address, address)
                  console.log('[TokenSelect] Fetched input token balance:', balance.toString())
                  setTokenInBalance(balance)
                } catch (error) {
                  console.error('[TokenSelect] Error fetching input token balance:', error)
                }
              }
            } else {
              setTokenOut(token.address)
              setTokenOutSymbol(token.symbol)
              setTokenOutInfo(token)
              
              // Immediately fetch the balance for the new token
              if (address) {
                try {
                  const balance = await getTokenBalance(token.address, address)
                  console.log('[TokenSelect] Fetched output token balance:', balance.toString())
                  setTokenOutBalance(balance)
                } catch (error) {
                  console.error('[TokenSelect] Error fetching output token balance:', error)
                }
              }
            }
            setShowTokenModal(null)
          }}
          onClose={() => setShowTokenModal(null)}
        />
      )}

      {/* Transaction Status */}
      <TxStatus status={txStatus} />

      {/* Analytics Dashboard */}
      <AnalyticsDashboard 
        isOpen={showAnalytics} 
        onClose={() => setShowAnalytics(false)} 
      />

      {/* Live Stats */}
      <LiveStats />
    </div>
  )
}