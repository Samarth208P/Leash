// SPDX-License-Identifier: MIT
pragma solidity 0.8.35;

/// @notice Stores public result hashes submitted by the request's governed account.
/// @dev The organizer is immutable. This contract does not implement Bloxchain policy.
contract ResearchReceipt {
    address public immutable organizer;
    struct Permission { address account; uint64 expiresAt; }
    mapping(bytes32 requestId => Permission) public permissions;
    mapping(bytes32 requestId => bytes32 resultHash) public receipts;

    error Unauthorized();
    error InvalidPermission();
    error InvalidReceipt();
    error ReceiptConflict();
    event Authorized(bytes32 indexed requestId, address indexed account, uint64 expiresAt);
    event Revoked(bytes32 indexed requestId);
    event ReceiptSubmitted(bytes32 indexed requestId, address indexed account, bytes32 resultHash);

    constructor(address organizer_) {
        if (organizer_ == address(0)) revert InvalidPermission();
        organizer = organizer_;
    }
    function authorize(bytes32 requestId, address account, uint64 expiresAt) external {
        if (msg.sender != organizer) revert Unauthorized();
        if (requestId == bytes32(0) || account.code.length == 0 || expiresAt <= block.timestamp) revert InvalidPermission();
        if (receipts[requestId] != bytes32(0)) revert ReceiptConflict();
        permissions[requestId] = Permission(account, expiresAt);
        emit Authorized(requestId, account, expiresAt);
    }
    function revoke(bytes32 requestId) external {
        if (msg.sender != organizer) revert Unauthorized();
        delete permissions[requestId];
        emit Revoked(requestId);
    }
    function submitReceipt(bytes32 requestId, bytes32 resultHash) external {
        Permission memory permission = permissions[requestId];
        if (msg.sender != permission.account || block.timestamp >= permission.expiresAt) revert Unauthorized();
        if (resultHash == bytes32(0)) revert InvalidReceipt();
        bytes32 previous = receipts[requestId];
        if (previous != bytes32(0)) {
            if (previous != resultHash) revert ReceiptConflict();
            return;
        }
        receipts[requestId] = resultHash;
        emit ReceiptSubmitted(requestId, msg.sender, resultHash);
    }
}
