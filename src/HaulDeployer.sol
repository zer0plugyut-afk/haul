// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Haul} from "./Haul.sol";

/// @title HaulDeployer
/// @notice Holds Haul creation bytecode so HaulFactory stays under the 24KB cap.
contract HaulDeployer {
    address public immutable factory;

    error NotFactory();

    constructor(address factory_) {
        factory = factory_;
    }

    function deploy(Haul.Init calldata i) external returns (address haul) {
        if (msg.sender != factory) revert NotFactory();
        haul = address(new Haul(i));
    }
}
