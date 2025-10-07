# KatanaSwap Testing Guide

## 🧪 Mainnet-Safe Testing Flow

### Prerequisites
- MetaMask or WalletConnect compatible wallet
- Katana mainnet configured in wallet
- Small amount of KAI for gas fees
- Test tokens for swapping

### Step-by-Step Testing Process

#### 1. **Connect Wallet**
- Open KatanaSwap interface
- Click "Connect Wallet" button
- Select MetaMask or WalletConnect
- **Verify**: Wallet shows "Connected" and displays your address
- **Verify**: Network shows "Katana" (Chain ID: 2020)

#### 2. **Enter Swap Parameters**
- **Token In**: Enter contract address (e.g., native token: `0x0000000000000000000000000000000000000000`)
- **Token Out**: Enter contract address of target token
- **Amount**: Enter small test amount (e.g., `0.1` or `1`)
- **Verify**: All fields are properly filled

#### 3. **Get Quote**
- Click "Get Quote" button
- **Expected**: Loading state shows "Fetching..."
- **Expected**: Quote card appears with:
  - Platform Fee amount in KAI
  - Total Value Sent
  - Fee Receiver address
- **Verify**: Platform fee is calculated correctly (0.2% of native value)
- **Verify**: Fee receiver matches your configured treasury wallet

#### 4. **Review Transaction Details**
- **Check Platform Fee**: Should be `value × 0.002` (0.2%)
- **Check Total Value**: Should be `original_value + platform_fee`
- **Check Fee Receiver**: Should match `NEXT_PUBLIC_FEE_RECEIVER`
- **Verify**: All amounts are reasonable and expected

#### 5. **Execute Swap**
- Click "Swap" button
- **Expected**: Loading state shows "Signing..."
- **Expected**: Wallet popup appears for transaction signing
- **Review**: Transaction details in wallet popup
- **Verify**: Total value includes platform fee
- **Confirm**: Sign transaction in wallet

#### 6. **Monitor Transaction**
- **Expected**: Loading state shows "Signing..."
- **Expected**: Transaction hash appears when successful
- **Expected**: Link to Katana explorer is provided
- **Verify**: Transaction hash is valid format

#### 7. **Verify on Explorer**
- Click transaction hash link
- **Verify**: Transaction appears on Katana explorer
- **Verify**: Transaction shows correct:
  - From: Your wallet address
  - To: SushiSwap router address
  - Value: Original amount + platform fee
  - Status: Success
- **Verify**: Your treasury wallet received the platform fee

### 🚨 Common Issues & Solutions

#### **"Please connect your wallet first"**
- **Solution**: Ensure wallet is connected and on Katana network
- **Check**: Wallet shows correct network (Chain ID: 2020)

#### **"Failed to fetch quote from Sushi API"**
- **Solution**: Check token addresses are valid
- **Check**: Ensure sufficient liquidity exists for the pair
- **Check**: Verify RPC endpoint is accessible

#### **"Swap quote unsuccessful"**
- **Solution**: Try different token pair
- **Check**: Ensure tokens have sufficient liquidity
- **Check**: Verify amount is not too large

#### **Transaction fails in wallet**
- **Solution**: Check you have sufficient KAI for gas
- **Check**: Ensure you have enough of the input token
- **Check**: Try increasing slippage tolerance

#### **Platform fee not received**
- **Solution**: Verify `NEXT_PUBLIC_FEE_RECEIVER` is correct
- **Check**: Ensure transaction involved native currency (KAI)
- **Check**: Verify fee calculation is correct

### 📊 Expected Results

#### **Successful Swap Flow:**
1. ✅ Wallet connects successfully
2. ✅ Quote fetches with platform fee
3. ✅ Transaction signs and broadcasts
4. ✅ Transaction hash appears
5. ✅ Explorer shows successful transaction
6. ✅ Treasury wallet receives platform fee

#### **Platform Fee Calculation:**
- **Input**: 1 KAI native token
- **Platform Fee**: 1 × 0.002 = 0.002 KAI
- **Total Sent**: 1 + 0.002 = 1.002 KAI
- **Treasury Receives**: 0.002 KAI

### 🔍 Debugging Tips

#### **Console Logs**
Monitor browser console for `[KatanaSwap]` prefixed messages:
- Quote requests and responses
- Fee calculations
- Transaction details
- Error messages

#### **Network Tab**
Check browser Network tab for:
- SushiSwap API calls
- RPC requests
- Response status codes

#### **Wallet Debugging**
- Check wallet transaction history
- Verify network settings
- Ensure sufficient balances

### 🛡️ Safety Checklist

- [ ] Test with small amounts first
- [ ] Verify treasury wallet address is correct
- [ ] Check platform fee calculation
- [ ] Confirm transaction details before signing
- [ ] Monitor explorer for successful execution
- [ ] Verify treasury wallet receives fees

### 📝 Test Cases

#### **Test Case 1: Native to ERC-20**
- **Input**: 0.1 KAI
- **Output**: Any ERC-20 token
- **Expected Fee**: 0.0002 KAI
- **Expected Total**: 0.1002 KAI

#### **Test Case 2: ERC-20 to Native**
- **Input**: Any ERC-20 token
- **Output**: 0.1 KAI
- **Expected Fee**: 0.0002 KAI (on output)
- **Expected Total**: 0.1002 KAI

#### **Test Case 3: ERC-20 to ERC-20**
- **Input**: Any ERC-20 token
- **Output**: Any other ERC-20 token
- **Expected Fee**: 0 KAI (no native currency involved)
- **Expected Total**: Original amount only

### 🚀 Production Readiness

After successful testing:
- [ ] All test cases pass
- [ ] Platform fees are correctly calculated
- [ ] Treasury wallet receives fees
- [ ] No console errors
- [ ] UI is responsive and user-friendly
- [ ] Error handling works properly
- [ ] Transaction flow is smooth

The application is ready for production deployment!
