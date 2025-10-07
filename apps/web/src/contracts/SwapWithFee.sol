// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface IRedSnwapper {
    function snwap(
        IERC20 tokenIn,
        uint amountIn,
        address recipient,
        IERC20 tokenOut,
        uint amountOutMin,
        address executor,
        bytes calldata executorData
    ) external payable returns (uint amountOut);
}

contract SwapWithFee is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;
    
    // Constants
    uint256 public constant FEE_BPS = 20; // 0.2%
    uint256 public constant BPS_DENOMINATOR = 10000;
    
    // State variables
    address public immutable redSnwapper;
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
    
    constructor(address _redSnwapper, address _feeReceiver) Ownable(msg.sender) {
        redSnwapper = _redSnwapper;
        feeReceiver = _feeReceiver;
    }
    
    // ETH to Token swap - This is what MetaMask will call
    function swapETHForTokens(
        address tokenOut,
        uint256 amountOutMin,
        address executor,
        bytes calldata executorData
    ) external payable nonReentrant {
        require(msg.value > 0, "No ETH sent");
        
        // Calculate fee (0.2% of ETH amount)
        uint256 feeAmount = (msg.value * FEE_BPS) / BPS_DENOMINATOR;
        uint256 swapAmount = msg.value - feeAmount;
        
        // Send fee to treasury
        if (feeAmount > 0) {
            (bool success, ) = feeReceiver.call{value: feeAmount}("");
            require(success, "Fee transfer failed");
        }
        
        // Execute swap via RedSnwapper - recipient is the user
        uint256 amountOut = IRedSnwapper(redSnwapper).snwap{value: swapAmount}(
            IERC20(address(0)), // ETH (native token)
            swapAmount,
            msg.sender, // Send tokens directly to user
            IERC20(tokenOut),
            amountOutMin,
            executor,
            executorData
        );
        
        emit SwapExecuted(
            msg.sender,
            address(0), // ETH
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
        address executor,
        bytes calldata executorData
    ) external nonReentrant {
        require(amountIn > 0, "Invalid amount");
        
        // Transfer tokens from user to this contract
        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        
        // Calculate fee (0.2% of token amount)
        uint256 feeAmount = (amountIn * FEE_BPS) / BPS_DENOMINATOR;
        uint256 swapAmount = amountIn - feeAmount;
        
        // Send fee to treasury
        if (feeAmount > 0) {
            IERC20(tokenIn).safeTransfer(feeReceiver, feeAmount);
        }
        
        // Approve RedSnwapper
        IERC20(tokenIn).forceApprove(redSnwapper, swapAmount);
        
        // Execute swap via RedSnwapper - recipient is the user
        uint256 amountOut = IRedSnwapper(redSnwapper).snwap(
            IERC20(tokenIn),
            swapAmount,
            msg.sender, // Send ETH directly to user
            IERC20(address(0)), // ETH (native token)
            amountOutMin,
            executor,
            executorData
        );
        
        emit SwapExecuted(
            msg.sender,
            tokenIn,
            address(0), // ETH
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
        address executor,
        bytes calldata executorData
    ) external nonReentrant {
        require(amountIn > 0, "Invalid amount");
        
        // Transfer tokens from user to this contract
        IERC20(tokenIn).safeTransferFrom(msg.sender, address(this), amountIn);
        
        // Calculate fee (0.2% of token amount)
        uint256 feeAmount = (amountIn * FEE_BPS) / BPS_DENOMINATOR;
        uint256 swapAmount = amountIn - feeAmount;
        
        // Send fee to treasury
        if (feeAmount > 0) {
            IERC20(tokenIn).safeTransfer(feeReceiver, feeAmount);
        }
        
        // Approve RedSnwapper
        IERC20(tokenIn).forceApprove(redSnwapper, swapAmount);
        
        // Execute swap via RedSnwapper - recipient is the user
        uint256 amountOut = IRedSnwapper(redSnwapper).snwap(
            IERC20(tokenIn),
            swapAmount,
            msg.sender, // Send tokens directly to user
            IERC20(tokenOut),
            amountOutMin,
            executor,
            executorData
        );
        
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
    
    // Admin functions
    function setFeeReceiver(address _feeReceiver) external onlyOwner {
        feeReceiver = _feeReceiver;
    }
    
    // Emergency functions
    function emergencyWithdraw(address token) external onlyOwner {
        if (token == address(0)) {
            payable(owner()).transfer(address(this).balance);
        } else {
            IERC20(token).safeTransfer(owner(), IERC20(token).balanceOf(address(this)));
        }
    }
    
    // Receive ETH
    receive() external payable {}
}