# KatanaSwap Deployment Guide

## 🚀 Quick Deploy to Vercel

1. **Fork this repository**
2. **Set environment variables in Vercel:**
   ```
   NEXT_PUBLIC_CHAIN_ID=2020
   NEXT_PUBLIC_RPC_URL=https://rpc.katanachain.io
   NEXT_PUBLIC_FEE_RECEIVER=0xYourTreasuryWallet
   NEXT_PUBLIC_FEE_BPS=20
   NEXT_PUBLIC_SLIPPAGE=0.005
   ```
3. **Deploy:** Connect your GitHub repo to Vercel

## 🔧 Local Development

```bash
# Install dependencies
pnpm install

# Copy environment file
cp .env.example .env

# Update .env with your configuration
# - Set NEXT_PUBLIC_FEE_RECEIVER to your treasury wallet
# - Adjust NEXT_PUBLIC_FEE_BPS as needed

# Start development server
pnpm dev
```

## 📦 Production Build

```bash
# Build all packages
pnpm build

# Build web app specifically
pnpm --filter @katanaswap/web build

# Start production server
pnpm --filter @katanaswap/web start
```

## 🔐 Environment Configuration

### Required Variables
- `NEXT_PUBLIC_CHAIN_ID`: Katana chain ID (2020)
- `NEXT_PUBLIC_RPC_URL`: Katana RPC endpoint
- `NEXT_PUBLIC_FEE_RECEIVER`: Your treasury wallet address
- `NEXT_PUBLIC_FEE_BPS`: Platform fee in basis points (20 = 0.2%)

### Optional Variables
- `NEXT_PUBLIC_SLIPPAGE`: Default slippage tolerance (0.005 = 0.5%)
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`: For WalletConnect integration

## 🛡️ Security Checklist

- [ ] Verify `NEXT_PUBLIC_FEE_RECEIVER` is your correct treasury address
- [ ] Test fee calculation with small amounts first
- [ ] Validate environment with `validateEnv()` function
- [ ] Review transaction logs for proper fee injection
- [ ] Test with different token pairs

## 📊 Monitoring

The application includes structured logging for:
- Swap requests and responses
- Fee calculations
- Transaction broadcasts
- Error tracking

Monitor your console logs for `[KatanaSwap]` prefixed messages.

## 🔄 CI/CD Pipeline

The project includes GitHub Actions for:
- Automated testing
- Type checking
- Linting
- Deployment to Vercel

Set these secrets in your GitHub repository:
- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`
- `FEE_RECEIVER`

## 🚨 Troubleshooting

### Common Issues

1. **"Missing FEE_RECEIVER" error**
   - Ensure `NEXT_PUBLIC_FEE_RECEIVER` is set in your environment

2. **"Swap quote unsuccessful" error**
   - Check if token addresses are valid
   - Verify sufficient liquidity exists
   - Ensure RPC endpoint is accessible

3. **Transaction fails**
   - Check user has sufficient balance
   - Verify gas estimation
   - Ensure slippage tolerance is appropriate

### Support

For issues or questions:
1. Check the console logs for detailed error messages
2. Verify your environment configuration
3. Test with small amounts first
4. Review the integration examples in `/apps/web/src/lib/integration-example.ts`
