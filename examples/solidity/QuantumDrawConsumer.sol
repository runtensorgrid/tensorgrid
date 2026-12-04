// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title QuantumDrawConsumer (EXAMPLE ONLY)
/// @notice Example of how an onchain app can use a TensorGrid random draw.
///         NOT DEPLOYED. NOT AUDITED. Do not use with real value without your own review.
///
/// Flow:
///   1. Off chain: POST https://api.tensorgrid.run/api/v1/random/quote with your draw request.
///      It returns `request_hash` (sha256 of the canonical request).
///   2. On chain: the owner calls `commitRequest(roundId, requestHash)` BEFORE the draw,
///      so everyone can see which request the round will use.
///   3. Off chain: run the draw (POST /api/v1/random/draw, IBM Quantum hardware).
///      The finished job has `draw.request_hash`, `draw.outcome` (indexes in `draw.indexes`)
///      and a receipt hash (`leaf`) that TensorGrid anchors on Robinhood Chain.
///   4. On chain: the owner calls `postResult(roundId, receiptLeaf, winnerIndexes)`.
///      The contract checks the round was committed first and stores the result once.
///   5. Anyone opens https://tensorgrid.run/draw?leaf=<receiptLeaf> and checks that the
///      request hash and the winner indexes shown there match what this contract stored.
///
/// Trust model: this contract does NOT verify the quantum result on chain. It records a
/// commitment before the draw and the claimed result after it, so the owner cannot silently
/// change the request, and any mismatch with the public verify page is visible to everyone.
/// The owner could still run several paid draws and post the one they like; publishing the
/// request hash first and checking that only one receipt was posted for it limits this.
contract QuantumDrawConsumer {
    struct Round {
        bytes32 requestHash;   // sha256 request_hash from /api/v1/random/quote (32 bytes)
        bytes32 receiptLeaf;   // TensorGrid receipt hash of the draw job
        uint32[] winners;      // outcome indexes into your published entry list (draw.indexes)
        uint64 committedAt;
        uint64 resolvedAt;
    }

    address public owner;
    mapping(uint256 => Round) private rounds;

    event RequestCommitted(uint256 indexed roundId, bytes32 requestHash);
    event ResultPosted(uint256 indexed roundId, bytes32 receiptLeaf, uint32[] winners);

    error NotOwner();
    error AlreadyCommitted();
    error NotCommitted();
    error AlreadyResolved();
    error EmptyResult();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /// @notice Step 2: publish the request hash before the draw.
    function commitRequest(uint256 roundId, bytes32 requestHash) external onlyOwner {
        Round storage r = rounds[roundId];
        if (r.committedAt != 0) revert AlreadyCommitted();
        r.requestHash = requestHash;
        r.committedAt = uint64(block.timestamp);
        emit RequestCommitted(roundId, requestHash);
    }

    /// @notice Step 4: post the result of the draw, once.
    function postResult(uint256 roundId, bytes32 receiptLeaf, uint32[] calldata winnerIndexes) external onlyOwner {
        Round storage r = rounds[roundId];
        if (r.committedAt == 0) revert NotCommitted();
        if (r.resolvedAt != 0) revert AlreadyResolved();
        if (receiptLeaf == bytes32(0) || winnerIndexes.length == 0) revert EmptyResult();
        r.receiptLeaf = receiptLeaf;
        r.winners = winnerIndexes;
        r.resolvedAt = uint64(block.timestamp);
        emit ResultPosted(roundId, receiptLeaf, winnerIndexes);
    }

    function getRound(uint256 roundId)
        external
        view
        returns (bytes32 requestHash, bytes32 receiptLeaf, uint32[] memory winners, uint64 committedAt, uint64 resolvedAt)
    {
        Round storage r = rounds[roundId];
        return (r.requestHash, r.receiptLeaf, r.winners, r.committedAt, r.resolvedAt);
    }
}
