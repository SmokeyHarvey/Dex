/**
 * Deploy SwapWithFee Contract
 * ---------------------------
 * This script deploys the SwapWithFee contract to Base network.
 * 
 * Usage:
 * 1. Set your private key in .env.local: DEPLOYER_PRIVATE_KEY=0x...
 * 2. Run: node scripts/deploy-contract.js
 */

const { ethers } = require('hardhat');

async function main() {
  console.log('🚀 Deploying SwapWithFee contract...');

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    throw new Error('No deployer account found. Please check your DEPLOYER_PRIVATE_KEY in .env.local');
  }
  console.log('Deploying with account:', deployer.address);

  // Check balance
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log('Account balance:', ethers.formatEther(balance), 'ETH');

  // Contract addresses
  const RED_SNWAPPER_BASE = '0xAC4c6e212A361c968F1725b4d055b47E63F80b75'; // Base RedSnwapper contract
  const FEE_RECEIVER = process.env.NEXT_PUBLIC_FEE_RECEIVER || '0x000000000000000000000000000000000000dead'; // Update this!

  console.log('RedSnwapper Contract:', RED_SNWAPPER_BASE);
  console.log('Fee Receiver:', FEE_RECEIVER);

  // Deploy the contract
  const SwapWithFee = await ethers.getContractFactory('SwapWithFee');
  const swapContract = await SwapWithFee.deploy(FEE_RECEIVER);

  console.log('⏳ Waiting for deployment transaction to be mined...');
  const deploymentTx = swapContract.deploymentTransaction();
  console.log('📝 Deployment transaction hash:', deploymentTx.hash);
  
  await swapContract.waitForDeployment();

  console.log('✅ SwapWithFee deployed to:', await swapContract.getAddress());
  console.log('📋 Contract details:');
  console.log('  - Address:', await swapContract.getAddress());
  console.log('  - RedSnwapper Contract:', RED_SNWAPPER_BASE);
  console.log('  - Fee Receiver:', FEE_RECEIVER);
  console.log('  - Fee Rate: 0.2%');

  // Verify deployment
  console.log('\n🔍 Verifying deployment...');
  const feeReceiver = await swapContract.feeReceiver();
  const redSnwapper = await swapContract.redSnwapper();
  const feeBps = await swapContract.FEE_BPS();

  console.log('✅ Verification successful:');
  console.log('  - Fee Receiver:', feeReceiver);
  console.log('  - RedSnwapper Contract:', redSnwapper);
  console.log('  - Fee BPS:', feeBps.toString());

  // Update the contract address in your code
  console.log('\n📝 Next steps:');
  console.log('1. Update CONTRACT_ADDRESSES in src/lib/contractSwap.ts:');
  console.log(`   CONTRACT_ADDRESSES = { 8453: '${await swapContract.getAddress()}' }`);
  console.log('2. Update RED_SNWAPPER_ADDRESSES in src/lib/contractSwap.ts:');
  console.log(`   RED_SNWAPPER_ADDRESSES = { 8453: '${redSnwapper}' }`);
  console.log('3. Update your .env.local with the contract address:');
  console.log(`   NEXT_PUBLIC_CONTRACT_ADDRESS=${await swapContract.getAddress()}`);
  console.log('4. Test the contract with a small amount first!');

  // Save deployment info
  const deploymentInfo = {
    contractAddress: await swapContract.getAddress(),
    deployer: deployer.address,
    transactionHash: deploymentTx.hash,
    redSnwapper: RED_SNWAPPER_BASE,
    feeReceiver: FEE_RECEIVER,
    feeBps: feeBps.toString(),
    network: 'base',
    timestamp: new Date().toISOString(),
  };

  require('fs').writeFileSync(
    'deployment-info.json',
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log('\n💾 Deployment info saved to deployment-info.json');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });
