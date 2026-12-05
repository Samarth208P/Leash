# Proving a governed-account rejection

**Please take note — critical change:** this diagnostic can deliberately submit one forbidden action for public policy evidence. **Impact:** the reviewed broadcaster pays testnet gas for an expected revert. **Action required:** use a separate exact diagnostic approval and run it explicitly after the permitted receipt has succeeded. The API, runtime and normal qualification worker do not invoke it.

Owner: sam. `scripts/prove-rejection.mjs` uses the same current governed account and restricted executor as the successful receipt. It first verifies the deterministic account's current policy and the existing request-bound receipt. It constructs a fresh permitted receipt message, then changes only its target to the operator EOA. The receipt selector, request hash, result hash and zero value remain unchanged. The operator target must have no code.

The script requires the exact `TargetNotWhitelisted(operator, submitReceipt-selector)` error before broadcasting. It rechecks current policy, receipt authorization and the signed deadline after the final wallet review, immediately before sending. After two confirmations, it requires the exact journaled transaction hash, a reverted receipt, matching mined transaction fields and the same named error from a call replayed at the mined block. It checks that the account policy and successful receipt remain valid afterward. A signature error, stale nonce, expired deadline, receipt-contract rejection, missing revert data or generic revert cannot produce verified policy evidence.

## Prepare without signing

Build contracts and identity first. Create a public input file from the actual qualified request and its verified chain evidence:

```json
{
  "request_id": "<canonical-request-uuid>",
  "account": "<verified-governed-account>",
  "policy": {
    "operator": "<operator>",
    "executor": "<restricted-executor>",
    "broadcaster": "<broadcaster>",
    "recovery": "<recovery>",
    "receipt": "<reviewed-receipt-contract>"
  },
  "result_hash": "<existing-public-receipt-result-hash>"
}
```

From the repository root:

```text
node scripts/with-env.mjs chain node packages/identity/scripts/prove-rejection.mjs <public-input.json> <private-journal-directory> <unsigned-review.json> --prepare
```

Preparation reads chain state and writes an unsigned proposal. It does not contact a signing wallet, create the private journal or establish a mined rejection. Output paths must be unused. The proposed typed data expires within five minutes; execution generates a fresh exact proposal for the diagnostic bridge to review.

## Execute the separately approved diagnostic

Stop the positive signing session first. Create a separate reviewed wallet capability manifest for this request containing only the executor and broadcaster roles. Allow targets for the governed account, reviewed receipt and operator EOA. The operator target is the deliberate exception for this diagnostic; do not widen the positive production manifest. Approve only the captured exact negative typed-data digest and its matching broadcaster transaction digest. The managed research runtime must continue refusing forbidden-target signatures; there is no fallback through it.

The script uses `LEASH_WALLET_RPC` on `http://127.0.0.1`, with the separate restricted bridge. It does not open a wallet file or accept a private key. `LEASH_MAX_FEE_WEI` must be positive and at most **2 gwei**. The explicit outer gas limit is **8 million**, so the maximum diagnostic fee is **0.016 test ETH**; transaction value is always zero. The bridge's total transaction budget must cover at most this one approved attempt. A local simulation is expected to revert and never substitutes for a mined rejection.

After review, the coordinating operator explicitly invokes the same command with `--broadcast` and a fresh evidence-output filename. The script journals the exact signed bytes outside the repository before sending. It never increases the fee, skips a nonce or replaces a transaction automatically. On interruption, retry the same request, input and private journal: an already mined transaction is reconciled, and only the original signed bytes may be replayed. Preserve the journal after any failure. If an unsigned or unbroadcast intent expires, or a process leaves a lock, reconcile process state and on-chain hashes before preparing another attempt; do not delete journal state to bypass checks.

Successful output is public evidence containing the chain, account, executor, broadcaster, allowed receipt, forbidden target, selector, decoded policy error, exact transaction/block hashes and actual gas cost. It contains no private keys. If historical RPC replay is unavailable or a different error occurs, the script stops without a verified evidence report, even when a transaction has mined as reverted.

## Validation

```text
node --test packages/identity/test/rejection-proof.test.mjs
node packages/identity/test/governance-fork.mjs --with-rejection-proof
```

The unit tests reject unrelated receipt failures, mismatched target/selector errors, missing provider evidence and successful calls. The opt-in fork runs real account provisioning, policy configuration, allowed receipt submission, exact named rejection before and after mining, and journal retry with the same hash. It uses disposable local actors on a loopback Sepolia fork. These tests passed on 2026-12-05; this helper has not submitted a public diagnostic transaction.
