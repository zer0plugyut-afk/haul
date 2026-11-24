// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IHaulFactory {
    function platformRecipient() external view returns (address);
    function mintingGloballyPaused() external view returns (bool);
    function isHaul(address haul) external view returns (bool);
    function dex() external view returns (address);
}
