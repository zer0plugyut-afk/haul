// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Haul} from "./Haul.sol";
import {IHaulFactory} from "./interfaces/IHaulFactory.sol";

/// @title HaulFactory
/// @notice Deploys Haul basket tokens with a frozen component mix and fee schedule.
/// @dev The owner can pause minting (for stale NAV or eligibility) and update the
///      platform fee for *new* hauls. Redeem is never paused, and neither the
///      factory nor its owner can withdraw component tokens from a haul.
contract HaulFactory is IHaulFactory {
    uint16 public constant BPS_DENOMINATOR = 10_000;
    uint16 public constant MAX_CREATOR_FEE_BPS = 100; // 1%
    uint16 public constant MAX_PLATFORM_FEE_BPS = 50; // 0.5%
    uint16 public constant DEFAULT_PLATFORM_FEE_BPS = 25; // 0.25%
    uint16 public constant DEFAULT_CREATOR_FEE_BPS = 50; // 0.5%
    uint256 public constant MIN_COMPONENTS = 2;
    uint256 public constant MAX_COMPONENTS = 6;

    address public owner;
    address public platformRecipient;
    uint16 public platformFeeBps = DEFAULT_PLATFORM_FEE_BPS;

    address[] public allHauls;
    mapping(address => address[]) public haulsByCreator;
    mapping(address => bool) public isHaul;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event PlatformRecipientSet(address indexed recipient);
    event PlatformFeeBpsSet(uint16 bps);
    event HaulCreated(
        address indexed haul,
        address indexed creator,
        string name,
        string symbol,
        string tagline,
        address[] tokens,
        uint256[] unitsPerHaul,
        uint16 creatorFeeBps,
        uint16 platformFeeBps,
        uint256 minMint,
        uint8 horizonYears
    );

    error NotOwner();
    error ZeroAddress();
    error InvalidFee();
    error InvalidComponents();
    error DuplicateToken();
    error InvalidUnits();
    error EmptyName();
    error InvalidHorizon();
    error NotHaul();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address owner_, address platformRecipient_) {
        if (owner_ == address(0) || platformRecipient_ == address(0)) revert ZeroAddress();
        owner = owner_;
        platformRecipient = platformRecipient_;
        emit OwnershipTransferred(address(0), owner_);
        emit PlatformRecipientSet(platformRecipient_);
        emit PlatformFeeBpsSet(DEFAULT_PLATFORM_FEE_BPS);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function setPlatformRecipient(address recipient) external onlyOwner {
        if (recipient == address(0)) revert ZeroAddress();
        platformRecipient = recipient;
        emit PlatformRecipientSet(recipient);
    }

    /// @notice Applies to hauls created after this call. Existing hauls keep the fee they were created with.
    function setPlatformFeeBps(uint16 bps) external onlyOwner {
        if (bps > MAX_PLATFORM_FEE_BPS) revert InvalidFee();
        platformFeeBps = bps;
        emit PlatformFeeBpsSet(bps);
    }

    function haulCount() external view returns (uint256) {
        return allHauls.length;
    }

    function hauls() external view returns (address[] memory) {
        return allHauls;
    }

    function creatorHaulCount(address creator) external view returns (uint256) {
        return haulsByCreator[creator].length;
    }

    function creatorHauls(address creator) external view returns (address[] memory) {
        return haulsByCreator[creator];
    }

    function createHaul(
        string calldata name,
        string calldata symbol,
        string calldata tagline,
        address[] calldata tokens,
        uint256[] calldata unitsPerHaul,
        uint16 creatorFeeBps,
        uint256 minMint,
        uint8 horizonYears
    ) external returns (address haul) {
        if (bytes(name).length == 0 || bytes(symbol).length == 0) revert EmptyName();
        uint256 n = tokens.length;
        if (n < MIN_COMPONENTS || n > MAX_COMPONENTS || n != unitsPerHaul.length) revert InvalidComponents();
        if (creatorFeeBps > MAX_CREATOR_FEE_BPS) revert InvalidFee();
        if (horizonYears != 0 && horizonYears != 1 && horizonYears != 3 && horizonYears != 5) revert InvalidHorizon();

        for (uint256 i; i < n; ++i) {
            if (tokens[i] == address(0)) revert ZeroAddress();
            if (unitsPerHaul[i] == 0) revert InvalidUnits();
            for (uint256 j; j < i; ++j) {
                if (tokens[i] == tokens[j]) revert DuplicateToken();
            }
        }

        uint16 platBps = platformFeeBps;
        haul = address(
            new Haul(
                name,
                symbol,
                tagline,
                msg.sender,
                address(this),
                tokens,
                unitsPerHaul,
                creatorFeeBps,
                platBps,
                minMint,
                horizonYears
            )
        );

        isHaul[haul] = true;
        allHauls.push(haul);
        haulsByCreator[msg.sender].push(haul);

        emit HaulCreated(
            haul, msg.sender, name, symbol, tagline, tokens, unitsPerHaul, creatorFeeBps, platBps, minMint, horizonYears
        );
    }

    function setMintingPaused(address haul, bool paused) external onlyOwner {
        if (!isHaul[haul]) revert NotHaul();
        Haul(haul).setMintingPaused(paused);
    }
}
