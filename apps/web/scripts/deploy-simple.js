/**
 * Simple Deployment Script for SwapWithFee Contract
 * -------------------------------------------------
 * This script deploys the SwapWithFee contract to Base mainnet.
 * 
 * Usage: node scripts/deploy-simple.js YOUR_PRIVATE_KEY
 */

const { ethers } = require('hardhat');

async function main() {
  // Get private key from command line argument
  const privateKey = process.argv[2];
  if (!privateKey) {
    console.error('❌ Error: Please provide your private key as an argument');
    console.log('Usage: node scripts/deploy-simple.js YOUR_PRIVATE_KEY');
    process.exit(1);
  }

  console.log('🚀 Deploying SwapWithFee contract to Base Mainnet...');
  console.log('==================================================');

  // Create wallet from private key
  const wallet = new ethers.Wallet(privateKey);
  const provider = new ethers.providers.JsonRpcProvider('https://mainnet.base.org');
  const deployer = wallet.connect(provider);

  console.log('Deploying with account:', deployer.address);

  // Check balance
  const balance = await deployer.getBalance();
  console.log('Account balance:', ethers.utils.formatEther(balance), 'ETH');

  if (balance.lt(ethers.utils.parseEther('0.01'))) {
    console.error('❌ Error: Insufficient balance for deployment. Need at least 0.01 ETH');
    process.exit(1);
  }

  // Contract addresses
  const SUSHI_ROUTER_BASE = '0x1b02dA8Cb0d097e5387A095520fBf7F0853cfFdA'; // Base SushiSwap router
  const FEE_RECEIVER = '0x000000000000000000000000000000000000dead'; // Update this to your address!

  console.log('SushiSwap Router:', SUSHI_ROUTER_BASE);
  console.log('Fee Receiver:', FEE_RECEIVER);

  // Deploy the contract
  console.log('🔨 Deploying contract...');
  const SwapWithFee = await ethers.getContractFactory('SwapWithFee');
  const swapContract = await SwapWithFee.connect(deployer).deploy(SUSHI_ROUTER_BASE, FEE_RECEIVER);

  console.log('⏳ Waiting for deployment to complete...');
  await swapContract.deployed();

  console.log('✅ SwapWithFee deployed to:', swapContract.address);
  console.log('📋 Contract details:');
  console.log('  - Address:', swapContract.address);
  console.log('  - SushiSwap Router:', SUSHI_ROUTER_BASE);
  console.log('  - Fee Receiver:', FEE_RECEIVER);
  console.log('  - Fee Rate: 0.2%');

  // Verify deployment
  console.log('\n🔍 Verifying deployment...');
  const feeReceiver = await swapContract.feeReceiver();
  const sushiRouter = await swapContract.sushiRouter();

  console.log('✅ Verification successful:');
  console.log('  - Fee Receiver:', feeReceiver);
  console.log('  - SushiSwap Router:', sushiRouter);

  // Save deployment info
  const deploymentInfo = {
    contractAddress: swapContract.address,
    deployer: deployer.address,
    sushiRouter: SUSHI_ROUTER_BASE,
    feeReceiver: FEE_RECEIVER,
    network: 'base',
    timestamp: new Date().toISOString(),
  };

  require('fs').writeFileSync(
    'deployment-info.json',
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log('\n💾 Deployment info saved to deployment-info.json');
  
  console.log('\n📝 Next steps:');
  console.log('1. Update your .env.local with:');
  console.log(`   NEXT_PUBLIC_SWAP_CONTRACT_ADDRESS=${swapContract.address}`);
  console.log('2. Update src/lib/contractSwap.ts with the new contract address');
  console.log('3. Test with a small amount first!');
  console.log('4. Update the fee receiver address to your actual address');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });
