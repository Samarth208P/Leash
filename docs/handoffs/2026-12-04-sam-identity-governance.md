# Identity and governed receipts

**Please take note — critical change:** this changes participant approval, testnet signing, and how a receiver verifies a governed agent. **Impact:** wallet consent, deployment configuration and verification outcomes. **Action required:** review with djay before enabling any signer or merging. No production deployment or permission grant is part of this change.

Sam owns the identity package, receipt and policy checks, and operator execution. The participant approval interface and receiver changes touch djay's area. PR #12 independently changes consent and GitHub verification. Preserve its request-bound verification and configuration when integrating the two branches.

## Proposed scope

- Derive separate policy and publication previews from the stored request and consent. Persist and verify typed signatures before signing any transaction.
- Resolve an agent from its public name, verify its identity and read its governed receipt. Keep the portal read-only.
- Exercise the flow locally, report exactly which dependencies were real, and leave custody outside the API. Do not use the parent administrator or participant private keys in a worker.

## Implementation and evidence

[PR #13](https://github.com/Samarth208P/Leash/pull/13) is the review branch. It incorporates djay’s PR #12 head dd11581 and resolves its conflicts with Scout. PR #12 remains independently open. Coordinate merge order with djay. No changes were pushed to djay or main.

- Participant flow uses a real GitHub installation callback, separate EIP-712 publication and policy previews, and signed consent withdrawal. The API checks current consent before a wallet operation and again before network broadcast.
- Managed agents serve signed, request-scoped research responses for a bounded public README task. The worker independently checks the source commit. Off-chain task evidence remains distinct from chain receipt evidence.
- The operator CLI verifies the deterministic account, checks signer output, journals transactions and verifies inner Bloxchain execution. The receiver verifies ENS ownership, ERC-8004 metadata, current account policy, permission expiry, the expected receipt and the issuer’s current result. It returns eligibility without provisioning access in an external system.
- Removed the unused RainbowKit dependency and redundant directory markers. Moved the participant mock into the test suite. No additional paid dependency or private-key storage.
- Tested against disposable PostgreSQL, real browser-wallet signature algorithms in Edge, the compiled API, Forge and a local Sepolia fork. The public GitHub read and Sepolia reads were real. The testnet writes happened only on local forks. The fork’s issuer grants, signed test wallets, agent/qualification fixtures and local GitHub tests do not constitute a hosted participant run.
- The local approval demo now selects one recent Sepolia block for both passes. A previously hard-coded block required archive credentials from the free RPC. The demonstration does not pay for archive access.

## Setup, rollback and next owners

Follow the [operating guide](../identity-governance-operations.md). Use the combined API’s migrations including 0002 from PR #12. Preserve the database journal, signer isolation and revocation records during recovery. Stop signing before reverting application code. An older API cannot serve a newer migration ledger. Roll back using a compatible build or a reviewed database backup. Public chain history cannot be rolled back.

Sam verifies the real Sepolia deployment, narrow ENS grants, signers and faucet funds. Djay reviews the consent/runtime/receiver changes and configures the hosted GitHub callback and trusted origins. Both rehearse the final journey with a new participant. Hosted services, OAuth with a real participant, live account and child issuance, mined policy enforcement and a sponsor submission remain unverified.

## Validation for review

| Check | Observed result |
| --- | --- |
| Frozen install, workspace build and `pnpm check` | Production builds, TypeScript, lint and format checks exercised locally. |
| `pnpm test` with loopback PostgreSQL | 187 tests passed across 23 files. Includes withdrawn consent, a late worker result, result-status changes, receiver rejection and signer substitution. |
| `pnpm test:smoke` and Edge via `node apps/web/test/live-frontend.mjs` | Compiled HTTP server, migrations, setup link, both real typed wallet signatures with a disposable wallet, receiver failure states, mobile layout and unavailable API. |
| `forge test --root contracts` | 11 Solidity tests passed, including forbidden target and executor administration denial. |
| `pnpm demo:local` | Scenario with disposable wallets, scoped signatures, local signed agent response, identity/account simulation, permitted receipt and forbidden-target rejection. |
| `node packages/identity/test/governance-fork.mjs --with-identity --with-db` | Exit 0 at fork block 12270791. Two test requests on one fork exercised TypeScript publication, name resolution, SQL-backed wallet RPC commands, deterministic account policy, permitted receipt, retry, withdrawal and revocation. Test-only grants and fixture qualification were confined to the local fork/database. |
| Public reads | GitHub App repository read verified. Managed runtime independently exercised a public README at 7c358545. The real Sepolia parent read passed at block 12270800. No public issuance, live OAuth approval or hosted acceptance claimed. |
