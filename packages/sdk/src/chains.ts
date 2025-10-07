import { defineChain } from 'viem'

export const katana = defineChain({
  id: 2020,
  name: 'Katana',
  nativeCurrency: {
    decimals: 18,
    name: 'KAI',
    symbol: 'KAI',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.katanachain.io'],
    },
    public: {
      http: ['https://rpc.katanachain.io'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Katana Explorer',
      url: 'https://katana.roninchain.com',
    },
  },
  testnet: false,
})

export const katanaTestnet = defineChain({
  id: 2021,
  name: 'Katana Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'KAI',
    symbol: 'KAI',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc-testnet.katanachain.io'],
    },
    public: {
      http: ['https://rpc-testnet.katanachain.io'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Katana Testnet Explorer',
      url: 'https://testnet.katana.roninchain.com',
    },
  },
  testnet: true,
})

export const SUPPORTED_CHAINS = [katana, katanaTestnet] as const
export type SupportedChain = typeof SUPPORTED_CHAINS[number]
