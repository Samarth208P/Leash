# Proposal: the runtime receipt tool

Status: implemented on `sam` for review in PR #25 under the user-requested organization launch. Runtime signing tests and disposable-fork execution passed; public Sepolia acceptance remains outstanding. See [launch evidence](../handoffs/2026-12-05-sam-organization-launch.md).
Date: 2026-12-05 (Asia/Calcutta)

## Goal

Row 3 of the [identity and governed-account plan](README.md) says the agent executes one permitted research receipt through its governed account, with mined evidence of the allowed action and of a rejected one. djay owns this "runtime receipt tool"; sam owns the identity package, contracts and journal.

## What exists today

- `submitGovernedReceipt` (`packages/identity/src/receipts.ts`) builds the Bloxchain meta-transaction for `submitReceipt(bytes32,bytes32)` and checks it field by field. It then relays it through the journaled broadcaster.
- `chain-command receipt <request> --broadcast` (`apps/api/src/chain-command.ts`) runs it by hand. The executor's signature comes from a wallet on a loopback RPC (`LEASH_WALLET_RPC`), so a person holds the executor key.
- The executor is one address from the API's environment, `LEASH_EXECUTOR_ADDRESS`. `createRuntimeAdapters` writes it into every governed account's policy.
- The managed runtime (`packages/agent`) already derives a per-request Ed25519 key from its seed and signs research proofs. It never takes part in the receipt.

## Problems

1. **The receipt isn't the agent's action.** A person signs it. The plan asks for the agent's restricted executor.
2. **One executor for every account.** If that key leaks, an attacker can submit receipts for every account that names it. It's limited to receipts, but still all of them.
3. **Manual step.** Every demo run needs a person to sign at the right moment, inside the five-minute freshness window.

## Options

| | A. Per-agent executor in the runtime (recommended) | B. Keep the operator-held executor | C. Hosted key service |
| --- | --- | --- | --- |
| Who signs | The runtime, with a key derived for that request | A person's wallet, as today | A cloud KMS |
| Blast radius of a leak | One request's receipt | Every account using the address | One key, but an outside service |
| Cost | None | None | Paid; ruled out by the zero-spend rule |
| Work | Runtime route, provisioning change, tests | Docs only | Not considered |

## Recommended design (option A)

1. **Key.** The runtime gets a second secret, `LEASH_RUNTIME_EXECUTOR_SEED`, separate from the Ed25519 seed and never given to the API. For each request it derives a secp256k1 key as `HMAC-SHA256(executorSeed, "leash.executor.v1:" + requestId)`, reduced into the valid key range. The same request always gives the same executor, so restarts and retries are stable.
2. **Publishing the address.** The agent card adds `leash_executor_address` next to `leash_signing_key`. `provisionAgent` reads it the same way it reads the signing key, and uses it as `governed_account.executor` instead of `LEASH_EXECUTOR_ADDRESS`. The existing distinct-roles check still applies: operator, executor, broadcaster and recovery must all differ.
3. **Signing only the receipt.** A new A2A operation, `sign-receipt`, uses the same job token as the research job. The API sends the unsigned meta-transaction's EIP-712 typed data. The runtime signs only if all of these hold:
   - chain 11155111, value 0;
   - target is the receipt contract and the selector is `submitReceipt(bytes32,bytes32)`;
   - parameters are `receiptRequestHash(requestId)` and a result hash equal to `taskDigest` of a proof this runtime signed for the same request;
   - the signer is this request's executor, and the deadline is at most 300 seconds away.

   Anything else is refused, and the refusal is logged without the payload.
4. **Who pays gas.** The executor holds no ETH. It only signs the meta-transaction. The broadcaster sends it through the existing PostgreSQL journal (`createJournaledExecutor`), unchanged.
5. **Who starts it.** First version: `chain-command receipt` stays the entry point. `signReceipt` calls the runtime instead of the loopback wallet. A worker-driven flow can come after the first mined evidence.
6. **Rejected-action evidence.** A test-only command asks the runtime to sign a meta-transaction to a different target. The runtime must refuse. Separately, a transaction the guard must reject is mined using a fork-only signer for the same executor role. That shows both refusal layers.

## Changes by owner

- **djay:**
  - Runtime: key derivation, `leash_executor_address` in the agent card, the `sign-receipt` operation with its checks, and unit tests including every refusal case.
  - API: `runtime.ts` provisioning reads the executor from the card. The `signReceipt` adapter in `chain-command.ts` calls the runtime.
  - Participant preview: no change expected. `loadChainPlan` takes the executor from the agent record, so the per-agent address appears automatically. Add a test.
- **sam:**
  - Confirm `readAccountPolicy` and the approval digest need no change when the executor varies per account.
  - Fork tests with a derived executor (Foundry isn't installed on djay's machine).
  - The broadcaster key, faucet budget, and approval of the exact live configuration.
- **Shared contract:** one new agent-card field, `leash_executor_address`, and one new A2A operation. No change to signed results or the database.

## Open questions for sam

Implementation decisions: retain the global executor fallback for legacy cards/accounts; prefer the request-derived executor on new cards. Accept domain-separated HMAC derivation with an independent runtime-only master seed. A leaked master seed affects every derived executor, unlike a leaked single derived key. Keep the journaled broadcaster entry point and require separate dedicated operational authorities for public deployment; do not use the ENS parent-admin wallet as an operational signer. The questions below describe the original proposal context.

1. **Ordering (checked).** `loadChainPlan` reads the executor from the stored agent record (`governed_account.executor`), so the policy preview already comes after provisioning. It would show the per-agent address with no change. Only `apps/api/src/config.ts` and provisioning in `services/runtime.ts` read `LEASH_EXECUTOR_ADDRESS` today.
2. Are there existing governed accounts on a fork or on Sepolia that name the global executor and need to keep working? If not, `LEASH_EXECUTOR_ADDRESS` can be removed.
3. Broadcaster: keep the operator's loopback wallet for the first live run, or set up a dedicated faucet key in the worker?
4. Any objection to `HMAC-SHA256` derivation, compared with BIP-32-style derivation from one master key?

## Acceptance

- On a fork: a derived executor signs a permitted receipt that is mined and readable with `readResearchReceipt`, and a different target is refused by the runtime and rejected by the guard.
- Changing any field of the meta-transaction makes the runtime refuse to sign.
- On Sepolia, after sam approves the configuration: one mined permitted receipt and one mined rejected operation, with hashes recorded in a deployment manifest.
