# MachaSwap

A professional-grade DEX aggregator built on Base network, powered by SushiSwap SDK with integrated fee collection.

## Features

- 🔄 **Multi-token Swaps**: Support for ETH, USDC, USDT, AERO, and other Base network tokens
- 💰 **Fee Collection**: Automatic 0.2% platform fee on all swaps
- 🎯 **SushiSwap Integration**: Real-time quotes and routing via SushiSwap SDK
- 🔐 **Wallet Integration**: MetaMask and WalletConnect support via RainbowKit
- 📊 **Analytics Dashboard**: Track swap volume and fees
- 🎨 **Modern UI**: Sleek, responsive design matching top-tier DEX interfaces
- ⚡ **Real-time Updates**: Live gas estimation, balance tracking, and quote refresh

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript
- **Blockchain**: Viem, Wagmi, RainbowKit
- **DEX Integration**: SushiSwap SDK
- **Styling**: Tailwind CSS
- **Smart Contracts**: Solidity, Hardhat
- **Network**: Base Mainnet

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- MetaMask or compatible wallet

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/MachaSwap.git
cd MachaSwap
```

2. Install dependencies:
```bash
cd apps/web
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:
```env
NEXT_PUBLIC_CHAIN_ID=8453
NEXT_PUBLIC_RPC_URL=https://mainnet.base.org
NEXT_PUBLIC_FEE_RECEIVER=0xYourTreasuryAddress
NEXT_PUBLIC_FEE_PERCENTAGE=0.2
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Smart Contract

The platform uses a custom `SwapWithFee` contract that:
- Receives user funds
- Deducts the platform fee (0.2%)
- Routes the remaining amount through SushiSwap's RedSnwapper
- Ensures fee collection on every swap

### Contract Address (Base Mainnet)
```
0x69bc84FF393E95789564ad750DF85d5B6D891F7E
```

## Supported Tokens

- ETH (Native)
- WETH
- USDC
- USDT  
- AERO
- And more Base network tokens via SushiSwap

## Fee Structure

- **Platform Fee**: 0.2% on all swaps
- **Network Fee**: Standard Base network gas fees
- **Slippage**: Configurable (default 0.5%)

## Development

### Project Structure
```
apps/web/
├── src/
│   ├── components/     # React components
│   ├── lib/           # Utilities and services
│   ├── hooks/         # Custom React hooks
│   └── app/           # Next.js app router
├── contracts/         # Smart contracts
└── scripts/           # Deployment scripts
```

### Key Components

- **Swap.tsx**: Main swap interface
- **SwapWidget.tsx**: Swap input/output widgets
- **Header.tsx**: Navigation and user stats
- **contractSwap.ts**: Smart contract interaction
- **swapTracking.ts**: Analytics and volume tracking

### Smart Contract Development

1. Install Hardhat dependencies:
```bash
cd apps/web
npm install --save-dev hardhat @nomiclabs/hardhat-ethers ethers
```

2. Compile contracts:
```bash
npx hardhat compile
```

3. Deploy to Base:
```bash
npx hardhat run scripts/deploy-contract.js --network base
```

## Security

- ✅ Smart contracts use OpenZeppelin libraries
- ✅ Reentrancy protection implemented
- ✅ Fee collection is transparent and verifiable
- ✅ No custody of user funds
- ✅ All swaps go through audited SushiSwap contracts

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Disclaimer

This software is provided "as is" without warranty. Users should conduct their own security audits before using with significant funds. The platform collects a 0.2% fee on all swaps.

## Support

For support, email support@machaswap.com or join our Discord community.

---

Built with ❤️ for the Base ecosystem