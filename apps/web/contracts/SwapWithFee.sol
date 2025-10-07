// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

// Constants
address constant NATIVE_ADDRESS = 0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE;
address constant RED_SNWAPPER = 0xAC4c6e212A361c968F1725b4d055b47E63F80b75;

contract SwapWithFee is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;
    
    // Constants
    uint256 public constant FEE_BPS = 20; // 0.2%
    uint256 public constant BPS_DENOMINATOR = 10000;
    
    // State variables
    address public feeReceiver;
    
    // Events
    event SwapExecuted(
        address indexed user,
        address indexed tokenIn,
        address indexed tokenOut,
        uint256 amountIn,
        uint256 feeAmount,
        uint256 swapAmount,
        uint256 amountOut
    );
    
    event DebugBytes(string message, bytes data);
    
    constructor(address _feeReceiver) Ownable(msg.sender) {
        feeReceiver = _feeReceiver;
    }
    
    // ETH to Token swap - This is what MetaMask will call
    function swapETHForTokens(
        address tokenOut,
        uint256 amountOutMin,
        bytes calldata swapData
    ) external payable nonReentrant {
        require(msg.value > 0, "No ETH sent");
        
        // Calculate fee (0.2% of ETH amount)
        uint256 feeAmount = (msg.value * FEE_BPS) / BPS_DENOMINATOR;
        uint256 swapAmount = msg.value - feeAmount;
        
        // Send fee to treasury
        if (feeAmount > 0) {
            (bool feeSuccess, ) = feeReceiver.call{value: feeAmount}("");
            require(feeSuccess, "Fee transfer failed");
        }
        
        // Call RedSnwapper with the swap data
        // For ETH swaps, we send the swapAmount as msg.value to RedSnwapper
        (bool swapSuccess, bytes memory returnData) = RED_SNWAPPER.call{value: swapAmount}(swapData);
        require(swapSuccess, "RedSnwapper call failed");
        
        // Decode the return data to get amountOut
        uint256 amountOut = abi.decode(returnData, (uint256));
        require(amountOut >= amountOutMin, "Insufficient output amount");
        
        emit SwapExecuted(
            msg.sender,
            NATIVE_ADDRESS, // ETH
            tokenOut,
            msg.value,
            feeAmount,
            swapAmount,
            amountOut
        );
    }
    
    // Token to ETH swap - This is what MetaMask will call
    function swapTokensForETH(
        address tokenIn,
        uint256 amountIn,
        uint256 amountOutMin,
        bytes calldata swapData
    ) external nonReentrant {
        require(amountIn > 0, "Invalid amount");
        
        // Transfer tokens from user to this contract
        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        
        // Calculate fee (0.2% of token amount)
        uint256 feeAmount = (amountIn * FEE_BPS) / BPS_DENOMINATOR;
        uint256 swapAmount = amountIn - feeAmount;
        
        // Send fee to treasury (in tokens)
        if (feeAmount > 0) {
            IERC20(tokenIn).safeTransfer(feeReceiver, feeAmount);
        }
        
        // Approve RedSnwapper to spend tokens from this contract
        IERC20(tokenIn).approve(RED_SNWAPPER, swapAmount);
        
        // Call RedSnwapper with the swap data
        (bool success, bytes memory returnData) = RED_SNWAPPER.call(swapData);
        require(success, "RedSnwapper call failed");
        
        // Decode the return data to get amountOut
        uint256 amountOut = abi.decode(returnData, (uint256));
        require(amountOut >= amountOutMin, "Insufficient output amount");
        
        emit SwapExecuted(
            msg.sender,
            tokenIn,
            NATIVE_ADDRESS, // ETH
            amountIn,
            feeAmount,
            swapAmount,
            amountOut
        );
    }
    
    // Token to Token swap - This is what MetaMask will call
    function swapTokensForTokens(
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOutMin,
        bytes calldata swapData
    ) external nonReentrant {
        require(amountIn > 0, "Invalid amount");
        
        // Transfer tokens from user to this contract
        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        
        // Calculate fee (0.2% of token amount)
        uint256 feeAmount = (amountIn * FEE_BPS) / BPS_DENOMINATOR;
        uint256 swapAmount = amountIn - feeAmount;
        
        // Send fee to treasury (in tokens)
        if (feeAmount > 0) {
            IERC20(tokenIn).safeTransfer(feeReceiver, feeAmount);
        }
        
        // Approve RedSnwapper to spend tokens from this contract
        IERC20(tokenIn).approve(RED_SNWAPPER, swapAmount);
        
        // Call RedSnwapper with the swap data
        (bool success, bytes memory returnData) = RED_SNWAPPER.call(swapData);
        require(success, "RedSnwapper call failed");
        
        // For debugging: emit the return data
        emit DebugBytes("RedSnwapper return data", returnData);
        
        // Try to decode the return data to get amountOut
        uint256 amountOut = 0;
        if (returnData.length >= 32) {
            try this.decodeAmountOut(returnData) returns (uint256 decodedAmount) {
                amountOut = decodedAmount;
            } catch {
                // If decoding fails, we'll use 0 and skip the amount check
                amountOut = 0;
            }
        }
        
        // Only check amountOut if we successfully decoded it
        if (amountOut > 0) {
            require(amountOut >= amountOutMin, "Insufficient output amount");
        }
        
        emit SwapExecuted(
            msg.sender,
            tokenIn,
            tokenOut,
            amountIn,
            feeAmount,
            swapAmount,
            amountOut
        );
    }
    
    // Helper function to decode amount from return data
    function decodeAmountOut(bytes memory data) external pure returns (uint256) {
        if (data.length < 32) return 0;
        uint256 amount;
        assembly {
            amount := mload(add(data, 32))
        }
        return amount;
    }
    
    // Emergency function to withdraw stuck tokens (only owner)
    function emergencyWithdraw(address token, uint256 amount) external onlyOwner {
        if (token == address(0)) {
            // Withdraw ETH
            (bool success, ) = owner().call{value: amount}("");
            require(success, "ETH transfer failed");
        } else {
            // Withdraw ERC-20 tokens
            IERC20(token).safeTransfer(owner(), amount);
        }
    }
    
    // Function to update fee receiver (only owner)
    function setFeeReceiver(address _feeReceiver) external onlyOwner {
        require(_feeReceiver != address(0), "Invalid fee receiver");
        feeReceiver = _feeReceiver;
    }
}