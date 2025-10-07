/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@katanaswap/sdk'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'assets.coingecko.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'token-icons.s3.amazonaws.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  env: {
    NEXT_PUBLIC_CHAIN_ID: process.env.NEXT_PUBLIC_CHAIN_ID,
    NEXT_PUBLIC_RPC_URL: process.env.NEXT_PUBLIC_RPC_URL,
    NEXT_PUBLIC_FEE_RECEIVER: process.env.NEXT_PUBLIC_FEE_RECEIVER,
    NEXT_PUBLIC_FEE_BPS: process.env.NEXT_PUBLIC_FEE_BPS,
    NEXT_PUBLIC_SLIPPAGE: process.env.NEXT_PUBLIC_SLIPPAGE,
  },
}

module.exports = nextConfig
