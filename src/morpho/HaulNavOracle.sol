// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {MockDex} from "../mocks/MockDex.sol";

interface IHaulComponents {
    function components() external view returns (address[] memory, uint256[] memory);
}

/// @title HaulNavOracle
/// @notice Morpho Blue oracle for a haul (18 decimals) priced in a 6-decimal loan token (USDC).
/// @dev Returns the price of 1 raw collateral unit in raw loan units, scaled by 1e36, as Morpho
///      expects. NAV is the sum of the haul's units per token at MockDex prices (testnet). On
///      mainnet this would read Chainlink or Coinbase NAV feeds instead. Testnet only.
contract HaulNavOracle {
    address public immutable haul;
    MockDex public immutable dex;

    constructor(address haul_, address dex_) {
        haul = haul_;
        dex = MockDex(dex_);
    }

    /// @notice USDC (6 decimals) value of one whole haul token (1e18).
    function navPerToken() public view returns (uint256 usdc) {
        (address[] memory tokens, uint256[] memory units) = IHaulComponents(haul).components();
        for (uint256 i; i < tokens.length; ++i) {
            usdc += (units[i] * dex.priceUsdcPerShare(tokens[i])) / dex.SHARE();
        }
    }

    /// @notice Morpho price: loan raw per collateral raw, times 1e36. 1e36 * nav / 1e18 = nav * 1e18.
    function price() external view returns (uint256) {
        return navPerToken() * 1e18;
    }
}
