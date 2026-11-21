// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "../interfaces/IERC20.sol";

/// @title SafeERC20
/// @notice Wrappers around ERC-20 calls that treat a missing return value as success
///         and revert when the token returns `false` (OpenZeppelin pattern).
library SafeERC20 {
    error SafeERC20FailedOperation(address token);

    function safeTransfer(IERC20 token, address to, uint256 value) internal {
        _call(token, abi.encodeWithSelector(token.transfer.selector, to, value));
    }

    function safeTransferFrom(IERC20 token, address from, address to, uint256 value) internal {
        _call(token, abi.encodeWithSelector(token.transferFrom.selector, from, to, value));
    }

    function forceApprove(IERC20 token, address spender, uint256 value) internal {
        bytes memory approval = abi.encodeWithSelector(token.approve.selector, spender, value);
        if (!_tryCall(token, approval)) {
            _call(token, abi.encodeWithSelector(token.approve.selector, spender, 0));
            _call(token, approval);
        }
    }

    function _call(IERC20 token, bytes memory data) private {
        if (!_tryCall(token, data)) revert SafeERC20FailedOperation(address(token));
    }

    function _tryCall(IERC20 token, bytes memory data) private returns (bool) {
        (bool ok, bytes memory ret) = address(token).call(data);
        return ok && (ret.length == 0 || abi.decode(ret, (bool)));
    }
}
