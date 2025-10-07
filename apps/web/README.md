# KatanaSwap Web App

Professional-grade Swap Interface built on Katana mainnet, powered by SushiSwap SDK + API, with a custom off-chain fee injection layer.

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Copy environment file
cp .env.local.example .env.local

# Update .env.local with your configuration
# - Set NEXT_PUBLIC_FEE_RECEIVER to your treasury wallet
# - Adjust NEXT_PUBLIC_FEE_BPS as needed

# Start development server
pnpm dev
```

## 🎯 Features

- **Live Quote Display**: Real-time swap quotes with platform fee breakdown
- **Transaction Signing**: Secure wallet integration with wagmi
- **Error Handling**: Comprehensive error states and user feedback
- **Mainnet-Safe**: Production-ready with proper validation
- **Responsive Design**: Modern UI with dark theme

## 🛠️ Technology Stack

- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS with custom design system
- **Wallet**: RainbowKit + Wagmi v2
- **Blockchain**: Viem for chain interactions
- **SDK**: Custom KatanaSwap SDK with SushiSwap integration

## 📁 Project Structure

```
src/
├── components/
│   └── Swap.tsx           # Main swap interface
├── lib/
│   ├── formatters.ts      # Utility functions
│   ├── sushiClient.ts     # Viem client configuration
│   └── toast.ts           # Notification system
├── pages/
│   └── index.tsx          # Home page
└── styles/
    └── globals.css        # Global styles
```

## 🔧 Configuration

### Environment Variables

- `NEXT_PUBLIC_CHAIN_ID`: Katana chain ID (2020)
- `NEXT_PUBLIC_RPC_URL`: Katana RPC endpoint
- `NEXT_PUBLIC_FEE_RECEIVER`: Your treasury wallet address
- `NEXT_PUBLIC_FEE_BPS`: Platform fee in basis points (20 = 0.2%)
- `NEXT_PUBLIC_SLIPPAGE`: Default slippage tolerance (0.005 = 0.5%)

### Usage Example

```tsx
import { getSwapWithFee } from '@katanaswap/sdk'
import { useWalletClient } from 'wagmi'

const { data: walletClient } = useWalletClient()

async function onSwap() {
  const swapTx = await getSwapWithFee({
    chainId: 2020,
    tokenIn: '0x...',
    tokenOut: '0x...',
    sender: address,
    amount: parseUnits(amount, decimals),
  })

  const txHash = await walletClient.sendTransaction({
    to: swapTx.to,
    data: swapTx.data,
    value: swapTx.value,
  })
  console.log('Tx Hash:', txHash)
}
```

## 🚨 Production Safeguards

- ✅ **Missing .env**: `validateEnv()` check
- ✅ **Bad API data**: Throws explicit error
- ✅ **Unexpected gas spike**: User signs final tx manually
- ✅ **Wrong fee math**: Logged + BigInt-safe operations
- ✅ **UI transparency**: Expose `platformFee` in quote card

## 📊 Monitoring

The application includes structured logging for:
- Swap requests and responses
- Fee calculations
- Transaction broadcasts
- Error tracking

Monitor your console logs for `[KatanaSwap]` prefixed messages.

## 🔄 Deployment

### Vercel (Recommended)

1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Build

```bash
# Build for production
pnpm build

# Start production server
pnpm start
```

## 🛡️ Security

- Environment validation on startup
- Router address verification
- BigInt-safe fee calculations
- Comprehensive error handling
- Transaction logging and audit trails

## 📝 License

MIT
