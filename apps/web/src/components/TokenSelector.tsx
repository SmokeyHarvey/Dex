'use client'
import { useEffect, useState } from 'react'
import { fmt } from '../lib/formatters'
import { getTokenInfo } from '../lib/tokens'
import { getTokenBalance } from '../lib/balances'
import Image from 'next/image'

export default function TokenSelector({ isOpen, onSelect, onClose, user }: any) {
  const [tokens, setTokens] = useState<any[]>([])
  const [query, setQuery] = useState('')

  useEffect(() => {
    async function load() {
      const info = await getTokenInfo('all') // fetch full tokenlist
      setTokens(info || [])
    }
    if (isOpen) load()
  }, [isOpen])

  const filtered = query
    ? tokens.filter((t) =>
        (t.symbol + t.name + t.address).toLowerCase().includes(query.toLowerCase())
      )
    : tokens.slice(0, 100) // Show more tokens

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center">
      <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-[360px] p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-semibold">Select a token</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
        </div>
        <p className="text-sm text-gray-400 mb-3">
          Select a token from our default list or search for a token by symbol or address.
        </p>
        <input
          type="text"
          placeholder="Search by token or address"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full mb-3 p-2 rounded bg-zinc-800 border border-zinc-700 text-sm"
        />
        
        {/* Trending Tokens Section */}
        {!query && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-300 mb-2">Trending Tokens</h4>
            <div className="grid grid-cols-2 gap-2">
              {tokens.slice(0, 6).map((t) => (
                <button
                  key={t.address}
                  onClick={() => { onSelect(t); onClose() }}
                  className="flex items-center gap-2 p-2 rounded bg-zinc-800 hover:bg-zinc-700 text-left"
                >
                  {t.logoURI && (
                    <Image
                      src={t.logoURI}
                      alt={t.symbol}
                      width={20}
                      height={20}
                      className="rounded-full"
                    />
                  )}
                  <div>
                    <p className="text-sm font-medium">{t.symbol}</p>
                    <p className="text-xs text-gray-400">{t.name}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        
        <div className="max-h-80 overflow-y-auto space-y-1">
          {filtered.map((t) => (
            <TokenRow
              key={t.address}
              token={t}
              user={user}
              onSelect={() => { onSelect(t); onClose() }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function TokenRow({ token, onSelect, user }: any) {
  const [bal, setBal] = useState<bigint>(0n)

  useEffect(() => {
    getTokenBalance(token.address, user).then(setBal)
  }, [token, user])

  return (
    <button
      onClick={onSelect}
      className="w-full flex justify-between items-center p-2 rounded hover:bg-zinc-800 text-left"
    >
      <div className="flex items-center gap-2">
        {token.logoURI && (
          <Image
            src={token.logoURI}
            alt={token.symbol}
            width={24}
            height={24}
            className="rounded-full"
          />
        )}
        <div>
          <p className="font-medium">{token.symbol}</p>
          <p className="text-xs text-gray-400">{token.name}</p>
        </div>
      </div>
      <p className="text-xs text-gray-300">{fmt(bal, token.decimals || 18, 3)}</p>
    </button>
  )
}