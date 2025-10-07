#!/bin/bash

echo "🚀 Deploying SwapWithFee Contract to Base Mainnet"
echo "=================================================="

# Check if private key is provided
if [ -z "$1" ]; then
    echo "❌ Error: Please provide your private key as the first argument"
    echo "Usage: ./deploy.sh YOUR_PRIVATE_KEY"
    echo "Example: ./deploy.sh 0x1234567890abcdef..."
    exit 1
fi

# Set environment variables
export DEPLOYER_PRIVATE_KEY="$1"
export FEE_RECEIVER="0x000000000000000000000000000000000000dead"

echo "📋 Deployment Configuration:"
echo "  - Network: Base Mainnet (8453)"
echo "  - SushiSwap Router: 0x1b02dA8Cb0d097e5387A095520fBf7F0853cfFdA"
echo "  - Fee Receiver: $FEE_RECEIVER"
echo "  - Fee Rate: 0.2%"
echo ""

# Deploy the contract
echo "🔨 Deploying contract..."
npx hardhat run scripts/deploy-contract.js --network base

echo ""
echo "✅ Deployment complete!"
echo "📝 Next steps:"
echo "1. Update your .env.local with the deployed contract address"
echo "2. Update src/lib/contractSwap.ts with the new contract address"
echo "3. Test with a small amount first!"
