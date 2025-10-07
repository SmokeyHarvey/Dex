import { useAccount, useWalletClient, usePublicClient } from 'wagmi'

export function useWallet() {
  const { address, isConnected, chainId } = useAccount()
  const { data: walletClient } = useWalletClient()
  const publicClient = usePublicClient()

  return {
    address,
    isConnected,
    chainId,
    walletClient,
    publicClient,
  }
}
