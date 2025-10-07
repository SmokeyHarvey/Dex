'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { swapTracking, UserVolumeStats, GlobalStats } from '../lib/swapTracking'
import { BarChart3, TrendingUp, Users, DollarSign, Activity, Clock, Award } from 'lucide-react'

interface AnalyticsDashboardProps {
  isOpen: boolean
  onClose: () => void
}

export default function AnalyticsDashboard({ isOpen, onClose }: AnalyticsDashboardProps) {
  const { address } = useAccount()
  const [userStats, setUserStats] = useState<UserVolumeStats | null>(null)
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null)
  const [activeTab, setActiveTab] = useState<'user' | 'global'>('user')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isOpen) return
    loadStats()
    
    // Refresh when a new swap is recorded
    const onSwapRecorded = () => loadStats()
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'machaswap_swap_records' || e.key === 'machaswap_user_stats' || e.key === 'machaswap_global_stats') {
        loadStats()
      }
    }
    window.addEventListener('machaswap:swap-recorded', onSwapRecorded as EventListener)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('machaswap:swap-recorded', onSwapRecorded as EventListener)
      window.removeEventListener('storage', onStorage)
    }
  }, [isOpen, address])

  const loadStats = () => {
    setLoading(true)
    try {
      console.log('[AnalyticsDashboard] Loading stats for address:', address)
      
      // Check what's in localStorage
      const allRecords = swapTracking.getAllSwapRecords()
      console.log('[AnalyticsDashboard] All swap records:', allRecords)
      
      if (address) {
        const user = swapTracking.getUserVolumeStats(address)
        console.log('[AnalyticsDashboard] User stats:', user)
        setUserStats(user)
      }
      
      const global = swapTracking.getGlobalStats()
      console.log('[AnalyticsDashboard] Global stats:', global)
      setGlobalStats(global)
    } catch (error) {
      console.error('Error loading analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatUSD = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value)
  }

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('en-US').format(value)
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-lime-500 to-green-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-900">Analytics Dashboard</h2>
              <p className="text-sm text-zinc-500">Track your trading volume and platform statistics</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-200">
          <button
            onClick={() => setActiveTab('user')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === 'user'
                ? 'text-lime-600 border-b-2 border-lime-600 bg-lime-50'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Users className="w-4 h-4" />
              <span>My Stats</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('global')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === 'global'
                ? 'text-lime-600 border-b-2 border-lime-600 bg-lime-50'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Activity className="w-4 h-4" />
              <span>Platform Stats</span>
            </div>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-lime-600"></div>
            </div>
          ) : (
            <>
              {activeTab === 'user' && (
                <div className="space-y-6">
                  {userStats && userStats.totalSwaps > 0 ? (
                    <>
                      {/* User Stats Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-lime-50 to-green-50 rounded-xl p-4 border border-lime-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-lime-500 rounded-lg flex items-center justify-center">
                              <DollarSign className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Total Volume</p>
                              <p className="text-lg font-bold text-zinc-900">{formatUSD(userStats.totalVolumeUSD)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                              <TrendingUp className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Total Swaps</p>
                              <p className="text-lg font-bold text-zinc-900">{formatNumber(userStats.totalSwaps)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                              <Award className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Fees Paid</p>
                              <p className="text-lg font-bold text-zinc-900">{formatUSD(userStats.totalFeesPaid)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-4 border border-orange-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                              <Clock className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Last Swap</p>
                              <p className="text-sm font-medium text-zinc-900">
                                {userStats.lastSwap ? formatDate(userStats.lastSwap) : 'Never'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Trading Activity */}
                      <div className="bg-white rounded-xl border border-zinc-200 p-6">
                        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Trading Activity</h3>
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-zinc-600">First Swap</span>
                            <span className="font-medium">{formatDate(userStats.firstSwap)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-zinc-600">Tokens Traded</span>
                            <span className="font-medium">{userStats.tokensTraded.length}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-zinc-600">Average Swap Size</span>
                            <span className="font-medium">
                              {formatUSD(userStats.totalVolumeUSD / userStats.totalSwaps)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Volume by Token */}
                      {Object.keys(userStats.volumeByToken).length > 0 && (
                        <div className="bg-white rounded-xl border border-zinc-200 p-6">
                          <h3 className="text-lg font-semibold text-zinc-900 mb-4">Volume by Token</h3>
                          <div className="space-y-3">
                            {Object.entries(userStats.volumeByToken)
                              .sort(([,a], [,b]) => b - a)
                              .map(([token, volume]) => (
                                <div key={token} className="flex justify-between items-center">
                                  <span className="font-medium text-zinc-900">{token}</span>
                                  <span className="text-zinc-600">{formatUSD(volume)}</span>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <TrendingUp className="w-8 h-8 text-zinc-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Trading Activity</h3>
                      <p className="text-zinc-600">Start swapping to see your trading statistics here.</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'global' && (
                <div className="space-y-6">
                  {globalStats && globalStats.totalSwaps > 0 ? (
                    <>
                      {/* Global Stats Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-lime-50 to-green-50 rounded-xl p-4 border border-lime-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-lime-500 rounded-lg flex items-center justify-center">
                              <DollarSign className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Total Volume</p>
                              <p className="text-lg font-bold text-zinc-900">{formatUSD(globalStats.totalVolumeUSD)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                              <TrendingUp className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Total Swaps</p>
                              <p className="text-lg font-bold text-zinc-900">{formatNumber(globalStats.totalSwaps)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                              <Users className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Unique Users</p>
                              <p className="text-lg font-bold text-zinc-900">{formatNumber(globalStats.uniqueUsers)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-4 border border-orange-200">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                              <Award className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600">Fees Collected</p>
                              <p className="text-lg font-bold text-zinc-900">{formatUSD(globalStats.totalFeesCollected)}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Top Traders */}
                      {globalStats.topTraders.length > 0 && (
                        <div className="bg-white rounded-xl border border-zinc-200 p-6">
                          <h3 className="text-lg font-semibold text-zinc-900 mb-4">Top Traders</h3>
                          <div className="space-y-3">
                            {globalStats.topTraders.slice(0, 5).map((trader, index) => (
                              <div key={trader.userAddress} className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <div className="w-6 h-6 bg-lime-100 rounded-full flex items-center justify-center">
                                    <span className="text-xs font-bold text-lime-600">#{index + 1}</span>
                                  </div>
                                  <span className="font-mono text-sm text-zinc-600">
                                    {trader.userAddress.slice(0, 6)}...{trader.userAddress.slice(-4)}
                                  </span>
                                </div>
                                <div className="text-right">
                                  <p className="font-medium text-zinc-900">{formatUSD(trader.volume)}</p>
                                  <p className="text-xs text-zinc-500">{trader.swaps} swaps</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Volume by Token */}
                      {Object.keys(globalStats.volumeByToken).length > 0 && (
                        <div className="bg-white rounded-xl border border-zinc-200 p-6">
                          <h3 className="text-lg font-semibold text-zinc-900 mb-4">Volume by Token</h3>
                          <div className="space-y-3">
                            {Object.entries(globalStats.volumeByToken)
                              .sort(([,a], [,b]) => b - a)
                              .map(([token, volume]) => (
                                <div key={token} className="flex justify-between items-center">
                                  <span className="font-medium text-zinc-900">{token}</span>
                                  <span className="text-zinc-600">{formatUSD(volume)}</span>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Activity className="w-8 h-8 text-zinc-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Platform Activity</h3>
                      <p className="text-zinc-600">Platform statistics will appear here as users start trading.</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-zinc-200 bg-zinc-50">
          <p className="text-sm text-zinc-500">
            Data is stored locally in your browser
          </p>
          <button
            onClick={() => {
              console.log('[AnalyticsDashboard] Manual refresh triggered')
              loadStats()
            }}
            className="px-4 py-2 bg-lime-600 hover:bg-lime-700 text-white rounded-lg transition-colors text-sm font-medium"
          >
            Refresh Data
          </button>
        </div>
      </div>
    </div>
  )
}
