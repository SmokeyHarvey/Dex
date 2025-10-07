'use client'

import { ConnectButton } from '@rainbow-me/rainbowkit'
import { Star, Users, BarChart3, FileText, RefreshCw, DollarSign } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { swapTracking } from '../lib/swapTracking'

export default function Header() {
  const { address, isConnected } = useAccount()
  const [userVolume, setUserVolume] = useState(0)

  useEffect(() => {
    if (isConnected && address) {
      const loadVolume = () => {
        const stats = swapTracking.getUserVolumeStats(address)
        setUserVolume(stats.totalVolumeUSD)
      }
      
      loadVolume()
      
      // Listen for new swaps
      const onSwapRecorded = () => loadVolume()
      window.addEventListener('machaswap:swap-recorded', onSwapRecorded as EventListener)
      
      return () => {
        window.removeEventListener('machaswap:swap-recorded', onSwapRecorded as EventListener)
      }
    }
  }, [isConnected, address])

  const formatUSD = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }

  return (
    <>
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-lime-400 to-green-500 text-center py-2 text-sm font-medium text-white">
        ★ Earn Matcha for Swapping ★
      </div>
      
      {/* Main Header */}
      <header className="w-full bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Navigation */}
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-lime-500 to-green-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">M</span>
                </div>
                <span className="text-xl font-bold text-zinc-900">
                  MachaSwap
                </span>
              </div>
              
              <nav className="hidden md:flex space-x-6">
                <a href="#" className="flex items-center space-x-2 text-lime-600 hover:text-lime-700 transition-colors border-b-2 border-lime-600 pb-1">
                  <RefreshCw className="w-4 h-4" />
                  <span>Swap</span>
                </a>
                <a href="#" className="flex items-center space-x-2 text-zinc-600 hover:text-zinc-900 transition-colors">
                  <Users className="w-4 h-4" />
                  <span>Referrals</span>
                </a>
                <a href="#" className="flex items-center space-x-2 text-zinc-600 hover:text-zinc-900 transition-colors">
                  <BarChart3 className="w-4 h-4" />
                  <span>Leaderboard</span>
                </a>
                <a href="#" className="flex items-center space-x-2 text-zinc-600 hover:text-zinc-900 transition-colors">
                  <FileText className="w-4 h-4" />
                  <span>Docs</span>
                </a>
              </nav>
            </div>

            {/* Right Side */}
            <div className="flex items-center space-x-4">
              {isConnected && userVolume > 0 && (
                <div className="hidden sm:flex items-center space-x-2 bg-gradient-to-r from-lime-50 to-green-50 px-3 py-2 rounded-lg border border-lime-200">
                  <DollarSign className="w-4 h-4 text-lime-600" />
                  <span className="text-sm font-medium text-lime-700">
                    Volume: {formatUSD(userVolume)}
                  </span>
                </div>
              )}
              {isConnected && (
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      const stats = swapTracking.getUserVolumeStats(address || '')
                      console.log('[Debug] Current user stats:', stats)
                      console.log('[Debug] All records:', swapTracking.getAllSwapRecords())
                      alert(`Volume: $${stats.totalVolumeUSD}, Swaps: ${stats.totalSwaps}`)
                    }}
                    className="hidden sm:flex items-center space-x-2 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200 text-blue-700 text-sm"
                  >
                    <span>Debug</span>
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Clear all swap data? This will reset your volume to $0.')) {
                        swapTracking.clearAllData()
                        setUserVolume(0)
                        alert('All swap data cleared!')
                      }
                    }}
                    className="hidden sm:flex items-center space-x-2 bg-red-50 px-3 py-2 rounded-lg border border-red-200 text-red-700 text-sm"
                  >
                    <span>Clear</span>
                  </button>
                </div>
              )}
              <div className="flex items-center space-x-2 text-zinc-600">
                <Star className="w-4 h-4" />
                <span>0</span>
              </div>
              <ConnectButton />
            </div>
          </div>
        </div>
      </header>
    </>
  )
}
