// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {IHaulFactory} from "./interfaces/IHaulFactory.sol";
import {Haul} from "./Haul.sol";
import {MockDex} from "./mocks/MockDex.sol";
import {ReentrancyGuard} from "./lib/ReentrancyGuard.sol";
import {SafeERC20} from "./lib/SafeERC20.sol";
import {B20Constants} from "./b20/B20Constants.sol";
import {B20Policy} from "./b20/B20Policy.sol";

/// @title HaulZapper
/// @notice Testnet helper: buy a haul's components with Circle USDC via MockDex, then mint.
/// @dev Redeem is always in-kind on the haul itself, never through this contract.
///      Mint requires a short-lived EIP-712 approval from the current approver (geo-signed off-chain).
///      On mainnet a production zap would route through Aerodrome or Uniswap.
contract HaulZapper is ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant MINT_APPROVAL_TYPEHASH =
        keccak256("MintApproval(address buyer,address haul,uint256 deadline)");
    bytes32 private constant DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    bytes32 private constant NAME_HASH = keccak256("HaulZapper");
    bytes32 private constant VERSION_HASH = keccak256("1");

    uint64 public constant APPROVER_DELAY = 2 days;

    MockDex public immutable dex;
    IERC20 public immutable usdc;
    IHaulFactory public immutable factory;
    address public immutable owner;

    address public approver;
    address public pendingApprover;
    uint64 public approverEffectiveAt;

    event MintedWithUsdc(address indexed haul, address indexed buyer, uint256 gross, uint256 toUser, uint256 paid);
    event Rescued(address indexed token, address indexed to, uint256 amount);
    event ApproverProposed(address indexed next, uint64 effectiveAt);
    event ApproverChanged(address indexed approver);

    error ZeroAmount();
    error Slippage();
    error Expired();
    error NotHaul();
    error MintingIsPaused();
    error TransferFailed();
    error NotOwner();
    error ZeroAddress();
    error CannotRescueUsdc();
    error BadApproval();
    error ApproverDelayPending();
    error PolicyForbids(bytes32 scope, address account);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address dex_, address factory_) {
        if (dex_ == address(0) || factory_ == address(0)) revert ZeroAddress();
        dex = MockDex(dex_);
        usdc = IERC20(address(MockDex(dex_).usdc()));
        factory = IHaulFactory(factory_);
        owner = msg.sender;
        approver = msg.sender;
        emit ApproverChanged(msg.sender);
    }

    function DOMAIN_SEPARATOR() public view returns (bytes32) {
        return keccak256(abi.encode(DOMAIN_TYPEHASH, NAME_HASH, VERSION_HASH, block.chainid, address(this)));
    }

    function approvalDigest(address buyer, address haul, uint256 deadline) public view returns (bytes32) {
        return keccak256(
            abi.encodePacked(
                "\x19\x01",
                DOMAIN_SEPARATOR(),
                keccak256(abi.encode(MINT_APPROVAL_TYPEHASH, buyer, haul, deadline))
            )
        );
    }

    /// @notice Queue a new approver. Takes effect after `APPROVER_DELAY` once `acceptApprover` is called.
    function proposeApprover(address next) external onlyOwner {
        if (next == address(0)) revert ZeroAddress();
        pendingApprover = next;
        approverEffectiveAt = uint64(block.timestamp + APPROVER_DELAY);
        emit ApproverProposed(next, approverEffectiveAt);
    }

    function acceptApprover() external {
        if (pendingApprover == address(0) || block.timestamp < approverEffectiveAt) revert ApproverDelayPending();
        approver = pendingApprover;
        pendingApprover = address(0);
        approverEffectiveAt = 0;
        emit ApproverChanged(approver);
    }

    /// @notice USDC required to mint `gross` haul tokens at the current MockDex prices.
    function quoteMint(address haul, uint256 gross) public view returns (uint256 usdcNeeded, uint256[] memory amounts) {
        amounts = Haul(haul).requiredForMint(gross);
        address[] memory tokens = Haul(haul).tokens();
        for (uint256 i; i < tokens.length; ++i) {
            usdcNeeded += dex.quote(tokens[i], amounts[i]);
        }
    }

    /// @notice Pull USDC from the caller, buy every component, mint the haul, and send haul tokens to the caller.
    /// @param maxUsdc Slippage cap, in USDC base units (6 decimals).
    /// @param deadline Unix timestamp after which this call and the EIP-712 approval revert.
    /// @param approval 65-byte EIP-712 signature by the current approver over (buyer, haul, deadline).
    function mintWithUsdc(address haul, uint256 gross, uint256 maxUsdc, uint256 deadline, bytes calldata approval)
        external
        nonReentrant
        returns (uint256 toUser, uint256 paid)
    {
        if (block.timestamp > deadline) revert Expired();
        _requireApproved(msg.sender, haul, deadline, approval);
        if (gross == 0) revert ZeroAmount();
        if (!factory.isHaul(haul)) revert NotHaul();
        if (factory.mintingGloballyPaused() || Haul(haul).mintingPaused()) revert MintingIsPaused();
        _requireTokenPolicies(haul, msg.sender);

        (paid,) = quoteMint(haul, gross);
        if (paid > maxUsdc) revert Slippage();
        _pullAndBuy(haul, gross, paid);
        uint256 leftover = usdc.balanceOf(address(this));
        if (leftover > 0) {
            if (leftover > paid) leftover = paid;
            usdc.safeTransfer(msg.sender, leftover);
            paid -= leftover;
        }
        toUser = Haul(haul).mint(gross);
        _payUser(haul, toUser);
        usdc.forceApprove(address(dex), 0);
        emit MintedWithUsdc(haul, msg.sender, gross, toUser, paid);
    }

    function _requireApproved(address buyer, address haul, uint256 deadline, bytes calldata approval) internal view {
        if (approval.length != 65) revert BadApproval();
        address rec = _recover(approvalDigest(buyer, haul, deadline), approval);
        if (rec == address(0) || rec != approver) revert BadApproval();
    }

    function _recover(bytes32 digest, bytes calldata sig) internal pure returns (address rec) {
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly {
            r := calldataload(sig.offset)
            s := calldataload(add(sig.offset, 32))
            v := byte(0, calldataload(add(sig.offset, 64)))
        }
        if (v < 27) v += 27;
        if (uint256(s) > 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0) revert BadApproval();
        rec = ecrecover(digest, v, r, s);
    }

    function _pullAndBuy(address haul, uint256 gross, uint256 paid) internal {
        usdc.safeTransferFrom(msg.sender, address(this), paid);
        usdc.forceApprove(address(dex), paid);
        address[] memory tokens = Haul(haul).tokens();
        uint256[] memory amounts = Haul(haul).requiredForMint(gross);
        uint256 n = tokens.length;
        for (uint256 i; i < n; ++i) {
            dex.buy(tokens[i], amounts[i], type(uint256).max);
            IERC20(tokens[i]).forceApprove(haul, amounts[i]);
        }
    }

    function _payUser(address haul, uint256 toUser) internal {
        if (toUser > 0) {
            bool ok = Haul(haul).transfer(msg.sender, toUser);
            if (!ok) revert TransferFailed();
        }
    }

    /// @notice Recover a token left on the zapper. USDC held mid-swap should not accumulate;
    ///         still blocked from sweeping USDC to avoid touching a user's in-flight payment.
    function rescue(address token, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        if (token == address(usdc)) revert CannotRescueUsdc();
        IERC20(token).safeTransfer(to, amount);
        emit Rescued(token, to, amount);
    }

    /// @dev Buyer must be an allowed sender/receiver; the haul and this zapper must be
    ///      allowed as sender, receiver and executor.
    function _requireTokenPolicies(address haul, address buyer) internal view {
        address[] memory tokens = Haul(haul).tokens();
        for (uint256 i; i < tokens.length; ++i) {
            address token = tokens[i];
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_SENDER_POLICY, buyer);
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_RECEIVER_POLICY, buyer);
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_SENDER_POLICY, haul);
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_RECEIVER_POLICY, haul);
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_EXECUTOR_POLICY, haul);
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_SENDER_POLICY, address(this));
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_RECEIVER_POLICY, address(this));
            B20Policy.requireAuthorized(token, B20Constants.TRANSFER_EXECUTOR_POLICY, address(this));
        }
    }
}
