// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {IHaulFactory} from "./interfaces/IHaulFactory.sol";
import {Haul} from "./Haul.sol";
import {HaulDeployer} from "./HaulDeployer.sol";
import {SafeERC20} from "./lib/SafeERC20.sol";

/// @title HaulFactory
/// @notice Deploys Haul basket tokens with a frozen component mix and fee schedule.
/// @dev The owner can set a pauser, a token allowlist, and the platform fee for
///      *new* hauls. The owner or pauser can pause minting globally or per haul
///      (for stale NAV or eligibility). Redeem is never paused. Neither the
///      factory nor its owner can withdraw component tokens from a haul; only
///      non-component tokens can be rescued.
contract HaulFactory is IHaulFactory {
    using SafeERC20 for IERC20;

    uint16 public constant BPS_DENOMINATOR = 10_000;
    uint16 public constant MAX_CREATOR_FEE_BPS = 100; // 1%
    uint16 public constant MAX_PLATFORM_FEE_BPS = 50; // 0.5%
    uint16 public constant DEFAULT_PLATFORM_FEE_BPS = 25; // 0.25%
    uint16 public constant DEFAULT_CREATOR_FEE_BPS = 50; // 0.5%
    uint256 public constant MIN_COMPONENTS = 2;
    uint256 public constant MAX_COMPONENTS = 6;
    uint256 public constant MAX_NAME_LEN = 40;
    uint256 public constant MAX_SYMBOL_LEN = 10;
    uint256 public constant MAX_TAGLINE_LEN = 120;
    uint16 public constant DEFAULT_DRIFT_BAND_BPS = 500; // 5%
    uint16 public constant MIN_DRIFT_BAND_BPS = 100;
    uint16 public constant MAX_DRIFT_BAND_BPS = 2_000;
    address public owner;
    address public pauser;
    address public platformRecipient;
    address public dex;
    address public immutable haulDeployer;
    uint16 public platformFeeBps = DEFAULT_PLATFORM_FEE_BPS;
    bool public mintingGloballyPaused;

    address[] public allHauls;
    mapping(address => address[]) public haulsByCreator;
    mapping(address => bool) public isHaul;
    mapping(address => bool) public allowedToken;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event PauserSet(address indexed pauser);
    event PlatformRecipientSet(address indexed recipient);
    event PlatformFeeBpsSet(uint16 bps);
    event TokenAllowlistSet(address indexed token, bool allowed);
    event DexSet(address indexed dex);
    event MintingGloballyPausedSet(bool paused);
    event Rescued(address indexed token, address indexed to, uint256 amount);
    event HaulCreated(
        address indexed haul,
        address indexed creator,
        string name,
        string symbol,
        string tagline,
        address[] tokens,
        uint256[] unitsPerHaul,
        uint16[] targetWeightBps,
        uint16 driftBandBps,
        uint16 creatorFeeBps,
        uint16 platformFeeBps,
        uint256 minMint,
        uint8 horizonYears
    );

    error NotOwner();
    error NotPauser();
    error ZeroAddress();
    error InvalidFee();
    error InvalidComponents();
    error DuplicateToken();
    error InvalidUnits();
    error EmptyName();
    error InvalidMetadata();
    error InvalidHorizon();
    error NotHaul();
    error TokenNotAllowed();
    error InvalidWeights();
    error InvalidDriftBand();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /// @dev Owner or the designated pauser.
    modifier onlyPauser() {
        if (msg.sender != owner && msg.sender != pauser) revert NotPauser();
        _;
    }

    constructor(address owner_, address platformRecipient_) {
        if (owner_ == address(0) || platformRecipient_ == address(0)) revert ZeroAddress();
        owner = owner_;
        pauser = owner_;
        platformRecipient = platformRecipient_;
        haulDeployer = address(new HaulDeployer(address(this)));
        emit OwnershipTransferred(address(0), owner_);
        emit PauserSet(owner_);
        emit PlatformRecipientSet(platformRecipient_);
        emit PlatformFeeBpsSet(DEFAULT_PLATFORM_FEE_BPS);
    }

    /// @notice Transfer factory ownership. The pauser is unchanged.
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /// @notice Set the address that may pause minting (in addition to the owner).
    function setPauser(address pauser_) external onlyOwner {
        if (pauser_ == address(0)) revert ZeroAddress();
        pauser = pauser_;
        emit PauserSet(pauser_);
    }

    /// @notice Recipient of the platform fee on new mints of existing hauls too
    ///         (existing hauls read this live). Must be non-zero.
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

    /// @notice Allow or deny a component token for newly created hauls.
    function setAllowedToken(address token, bool allowed) external onlyOwner {
        if (token == address(0)) revert ZeroAddress();
        allowedToken[token] = allowed;
        emit TokenAllowlistSet(token, allowed);
    }

    /// @notice Batch update the component-token allowlist.
    function setAllowedTokens(address[] calldata tokens, bool allowed) external onlyOwner {
        uint256 n = tokens.length;
        for (uint256 i; i < n; ++i) {
            if (tokens[i] == address(0)) revert ZeroAddress();
            allowedToken[tokens[i]] = allowed;
            emit TokenAllowlistSet(tokens[i], allowed);
        }
    }

    /// @notice Set the MockDex used by newly created hauls to price and rebalance.
    function setDex(address dex_) external onlyOwner {
        if (dex_ == address(0)) revert ZeroAddress();
        dex = dex_;
        emit DexSet(dex_);
    }

    /// @notice Pause or resume minting (and USDC buys) on every haul. Redeem stays available.
    function setMintingGloballyPaused(bool paused) external onlyPauser {
        mintingGloballyPaused = paused;
        emit MintingGloballyPausedSet(paused);
    }

    /// @notice Pause or resume minting on a single haul. Redeem stays available.
    function setMintingPaused(address haul, bool paused) external onlyPauser {
        if (!isHaul[haul]) revert NotHaul();
        Haul(haul).setMintingPaused(paused);
    }

    /// @notice Recover a non-component token from a haul vault.
    function rescueFromHaul(address haul, address token, address to, uint256 amount) external onlyOwner {
        if (!isHaul[haul]) revert NotHaul();
        Haul(haul).rescue(token, to, amount);
    }

    /// @notice Recover a token accidentally sent to the factory itself.
    function rescue(address token, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        IERC20(token).safeTransfer(to, amount);
        emit Rescued(token, to, amount);
    }

    /// @notice Number of hauls created by this factory.
    function haulCount() external view returns (uint256) {
        return allHauls.length;
    }

    /// @notice Every haul created by this factory, in creation order.
    function hauls() external view returns (address[] memory) {
        return allHauls;
    }

    /// @notice Number of hauls a creator has published.
    function creatorHaulCount(address creator) external view returns (uint256) {
        return haulsByCreator[creator].length;
    }

    /// @notice Hauls published by `creator`, in creation order.
    function creatorHauls(address creator) external view returns (address[] memory) {
        return haulsByCreator[creator];
    }

    /// @notice Deploy a new haul with equal target weights and a 5% drift band.
    /// @param creatorFeeBps Creator fee on mints, capped at 1%. Platform fee is the current factory setting, capped at 0.5%.
    /// @param horizonYears 0 (3 months), 1, 3 or 5.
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
        return _create(name, symbol, tagline, tokens, unitsPerHaul, _equalWeights(tokens.length), DEFAULT_DRIFT_BAND_BPS, creatorFeeBps, minMint, horizonYears);
    }

    /// @notice Deploy a new haul with explicit target weights (bps, must sum to 10_000) and a drift band.
    function createHaul(
        string calldata name,
        string calldata symbol,
        string calldata tagline,
        address[] calldata tokens,
        uint256[] calldata unitsPerHaul,
        uint16[] calldata targetWeightBps,
        uint16 driftBandBps,
        uint16 creatorFeeBps,
        uint256 minMint,
        uint8 horizonYears
    ) external returns (address haul) {
        return _create(name, symbol, tagline, tokens, unitsPerHaul, targetWeightBps, driftBandBps, creatorFeeBps, minMint, horizonYears);
    }

    function _create(
        string calldata name,
        string calldata symbol,
        string calldata tagline,
        address[] calldata tokens,
        uint256[] calldata unitsPerHaul,
        uint16[] memory targetWeightBps,
        uint16 driftBandBps,
        uint16 creatorFeeBps,
        uint256 minMint,
        uint8 horizonYears
    ) internal returns (address haul) {
        _validateCreate(name, symbol, tagline, tokens, unitsPerHaul, targetWeightBps, driftBandBps, creatorFeeBps, horizonYears);
        uint16 platBps = platformFeeBps;
        haul = _deploy(name, symbol, tagline, tokens, unitsPerHaul, targetWeightBps, driftBandBps, creatorFeeBps, platBps, minMint, horizonYears);
        isHaul[haul] = true;
        allHauls.push(haul);
        haulsByCreator[msg.sender].push(haul);
        _emitCreated(haul, name, symbol, tagline, tokens, unitsPerHaul, targetWeightBps, driftBandBps, creatorFeeBps, platBps, minMint, horizonYears);
    }

    function _deploy(
        string calldata name,
        string calldata symbol,
        string calldata tagline,
        address[] calldata tokens,
        uint256[] calldata unitsPerHaul,
        uint16[] memory targetWeightBps,
        uint16 driftBandBps,
        uint16 creatorFeeBps,
        uint16 platBps,
        uint256 minMint,
        uint8 horizonYears
    ) internal returns (address haul) {
        Haul.Init memory i;
        i.name = name;
        i.symbol = symbol;
        i.tagline = tagline;
        i.creator = msg.sender;
        i.factory = address(this);
        i.tokens = tokens;
        i.unitsPerHaul = unitsPerHaul;
        i.targetWeightBps = targetWeightBps;
        i.creatorFeeBps = creatorFeeBps;
        i.platformFeeBps = platBps;
        i.minMint = minMint;
        i.horizonYears = horizonYears;
        i.driftBandBps = driftBandBps;
        haul = HaulDeployer(haulDeployer).deploy(i);
    }

    function _validateCreate(
        string calldata name,
        string calldata symbol,
        string calldata tagline,
        address[] calldata tokens,
        uint256[] calldata unitsPerHaul,
        uint16[] memory targetWeightBps,
        uint16 driftBandBps,
        uint16 creatorFeeBps,
        uint8 horizonYears
    ) internal view {
        if (bytes(name).length == 0 || bytes(symbol).length == 0) revert EmptyName();
        if (bytes(name).length > MAX_NAME_LEN || bytes(symbol).length > MAX_SYMBOL_LEN || bytes(tagline).length > MAX_TAGLINE_LEN) {
            revert InvalidMetadata();
        }
        uint256 n = tokens.length;
        if (n < MIN_COMPONENTS || n > MAX_COMPONENTS || n != unitsPerHaul.length) revert InvalidComponents();
        if (targetWeightBps.length != n) revert InvalidWeights();
        if (creatorFeeBps > MAX_CREATOR_FEE_BPS) revert InvalidFee();
        if (horizonYears != 0 && horizonYears != 1 && horizonYears != 3 && horizonYears != 5) revert InvalidHorizon();
        if (driftBandBps < MIN_DRIFT_BAND_BPS || driftBandBps > MAX_DRIFT_BAND_BPS) revert InvalidDriftBand();
        uint256 weightSum;
        for (uint256 i; i < n; ++i) {
            if (tokens[i] == address(0)) revert ZeroAddress();
            if (unitsPerHaul[i] == 0) revert InvalidUnits();
            if (targetWeightBps[i] == 0) revert InvalidWeights();
            weightSum += targetWeightBps[i];
            if (!allowedToken[tokens[i]]) revert TokenNotAllowed();
            for (uint256 j; j < i; ++j) {
                if (tokens[i] == tokens[j]) revert DuplicateToken();
            }
        }
        if (weightSum != BPS_DENOMINATOR) revert InvalidWeights();
    }

    function _equalWeights(uint256 n) internal pure returns (uint16[] memory w) {
        w = new uint16[](n);
        uint16 each = uint16(BPS_DENOMINATOR / n);
        uint16 acc;
        for (uint256 i; i < n; ++i) {
            w[i] = each;
            acc += each;
        }
        if (acc < BPS_DENOMINATOR) w[0] += uint16(BPS_DENOMINATOR - acc);
    }

    function _emitCreated(
        address haul,
        string calldata name,
        string calldata symbol,
        string calldata tagline,
        address[] calldata tokens,
        uint256[] calldata unitsPerHaul,
        uint16[] memory targetWeightBps,
        uint16 driftBandBps,
        uint16 creatorFeeBps,
        uint16 platBps,
        uint256 minMint,
        uint8 horizonYears
    ) internal {
        emit HaulCreated(
            haul,
            msg.sender,
            name,
            symbol,
            tagline,
            tokens,
            unitsPerHaul,
            targetWeightBps,
            driftBandBps,
            creatorFeeBps,
            platBps,
            minMint,
            horizonYears
        );
    }
}
