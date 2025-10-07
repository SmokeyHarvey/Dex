'use client'
import { useEffect, useState } from 'react'
import { getAnalytics } from '../lib/analytics'

export default function Dashboard() {
  const [data, setData] = useState<any>({})

  useEffect(() => setData(getAnalytics()), [])

  return (
    <div className="max-w-md mx-auto mt-8 p-6 rounded-xl bg-zinc-950/70 backdrop-blur-md border border-zinc-800">
      <h3 className="text-lg font-bold mb-3 text-center">📊 Analytics Dashboard</h3>
      {Object.keys(data).length === 0 && (
        <p className="text-center text-gray-400 text-sm">No data yet</p>
      )}
      {Object.entries(data).map(([day, d]: any) => (
        <div key={day} className="flex justify-between text-sm border-b border-zinc-800 py-1">
          <span className="text-gray-300">{day}</span>
          <span className="text-blue-400">Vol: {d.volume.toFixed(2)}</span>
          <span className="text-green-400">Fees: {d.fees.toFixed(4)}</span>
        </div>
      ))}
    </div>
  )
}
