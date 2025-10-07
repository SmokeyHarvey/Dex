import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'KatanaSwap - Professional Swap Interface',
  description: 'Professional-grade Swap Interface built on Katana mainnet, powered by SushiSwap SDK',
  keywords: ['defi', 'swap', 'katana', 'sushiswap', 'dex'],
  authors: [{ name: 'KatanaSwap Team' }],
  openGraph: {
    title: 'KatanaSwap',
    description: 'Professional Swap Interface for Katana Network',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
