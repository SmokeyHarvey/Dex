import { createPublicClient, http } from 'viem'

export const katana = {
  id: 2020,
  name: 'Katana',
  nativeCurrency: { name: 'Katana', symbol: 'KAI', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.katanachain.io'] } },
}

export const publicClient = createPublicClient({
  chain: katana,
  transport: http(),
})