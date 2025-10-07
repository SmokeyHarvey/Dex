# 🚀 Smart Contract Deployment Guide

This guide will help you deploy the `SwapWithFee` contract to Base network and integrate it with your swap interface.

## 📋 Prerequisites

1. **Base Network Setup**
   - Add Base network to MetaMask
   - Get some ETH on Base for gas fees
   - Get a Base RPC URL (or use the public one)

2. **Deployment Wallet**
   - Create a new wallet for deployment (don't use your main wallet)
   - Fund it with ~0.1 ETH on Base for deployment costs

## 🔧 Setup

### 1. Install Dependencies

```bash
cd apps/web
npm install
```

### 2. Environment Variables

Create/update `.env.local`:

```bash
# Deployment
DEPLOYER_PRIVATE_KEY=0x... # Your deployment wallet private key
FEE_RECEIVER=0x... # Your treasury wallet address (where fees go)

# Contract (update after deployment)
NEXT_PUBLIC_CONTRACT_ADDRESS=0x... # Will be set after deployment

# Existing variables
NEXT_PUBLIC_CHAIN_ID=8453
NEXT_PUBLIC_RPC_URL=https://mainnet.base.org
NEXT_PUBLIC_FEE_BPS=20
NEXT_PUBLIC_SLIPPAGE=0.01
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id
```

### 3. Update Fee Receiver

**IMPORTANT**: Update the `FEE_RECEIVER` address in `.env.local` to your actual treasury wallet address.

## 🚀 Deployment

### 1. Deploy to Base Mainnet

```bash
npm run deploy:contract
```

### 2. Deploy to Base Testnet (for testing)

```bash
npm run deploy:contract:testnet
```

## 📝 Post-Deployment

### 1. Update Contract Address

After deployment, you'll see output like:

```
✅ SwapWithFee deployed to: 0x1234567890123456789012345678901234567890
```

Update your `.env.local`:

```bash
NEXT_PUBLIC_CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890
```

### 2. Update Code

Update `src/lib/contractSwap.ts`:

```typescript
const CONTRACT_ADDRESSES = {
  8453: '0x1234567890123456789012345678901234567890', // Your deployed address
  1: '0x0000000000000000000000000000000000000000',
}
```

### 3. Restart Development Server

```bash
npm run dev
```

## 🧪 Testing

### 1. Test with Small Amounts

- Start with 0.001 ETH swaps
- Verify fees are collected correctly
- Check that tokens are received

### 2. Verify MetaMask Display

When you swap, MetaMask should show:
- **"You send"**: The amount you're swapping
- **"You receive"**: The estimated output amount
- **"Interacting with"**: Your contract address

### 3. Check Fee Collection

- Verify fees are sent to your `FEE_RECEIVER` address
- Check that the fee amount is 0.2% of the input

## 🔍 Verification

### 1. Contract Verification (Optional)

```bash
npx hardhat verify --network base 0x1234567890123456789012345678901234567890 "0x6BDED42c6DA8FBf0d2bA55B2fa120C5e0c8D7891" "0xYourFeeReceiverAddress"
```

### 2. Test Contract Functions

You can test the contract directly on BaseScan:
- Go to your contract address on BaseScan
- Use the "Contract" tab to interact with functions
- Test with small amounts first

## 🛡️ Security Considerations

### 1. Fee Receiver

- Use a multisig wallet for the fee receiver
- Don't use a personal wallet for fee collection
- Consider using a DAO treasury

### 2. Contract Ownership

- The contract owner can change the fee receiver
- Consider transferring ownership to a multisig
- Document all admin functions

### 3. Testing

- Test thoroughly on testnet first
- Start with small amounts on mainnet
- Monitor the first few transactions closely

## 📊 Monitoring

### 1. Track Fees

- Monitor your fee receiver address
- Set up alerts for large transactions
- Track daily/weekly fee collection

### 2. Contract Health

- Monitor contract interactions
- Check for failed transactions
- Monitor gas usage

## 🆘 Troubleshooting

### Common Issues

1. **"Contract not deployed" error**
   - Check that `NEXT_PUBLIC_CONTRACT_ADDRESS` is set correctly
   - Verify the contract address in `contractSwap.ts`

2. **"Insufficient funds" error**
   - Check that the user has enough tokens
   - Verify the fee calculation is correct

3. **"Transaction failed" error**
   - Check gas limits
   - Verify slippage tolerance
   - Check token approvals

### Getting Help

- Check the deployment logs in `deployment-info.json`
- Verify contract on BaseScan
- Test with smaller amounts first

## 🎉 Success!

Once deployed and tested, your swap interface will:

✅ **Show single transaction** in MetaMask (like SushiSwap)  
✅ **Automatically collect 0.2% fees**  
✅ **Handle all swap types** (ETH↔Token, Token↔Token)  
✅ **Provide seamless user experience**  

Your users will see the exact same MetaMask interface as SushiSwap, but with your fee collection built-in!
