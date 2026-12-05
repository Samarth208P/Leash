# Identity deployment preflight

Owner: sam. Branch: `sam`. Status: proposed. PR: https://github.com/Samarth208P/Leash/pull/25. Part of the [connected workflow changeset](2026-12-05-sam-connected-workflows.md); its handoff and PR record integration status.

**Please take note — significant change:** identity deployment now has a read-only prerequisite diagnostic. **Impact:** operators and application consumers can distinguish configured public addresses from current infrastructure observations. **Action required:** run the diagnostic in the reviewed signing environment and resolve its blockers before the existing separately approved chain workflow.

## Completed work

- Added `inspectIdentityDeploymentConfig(config)` and `checkIdentityDeployment({ config, client })` to `@leash/identity`, with explicit configuration/network checks and `blocked`, `unavailable` or `observed` report states.
- Added `node packages/identity/dist/cli.js check-deployment`. It accepts public address settings and a fee cap, uses read-only RPC calls and does not instantiate a wallet, sign or broadcast. Invalid configuration values and provider error contents are omitted from the report.
- Validates role separation and isolation of the ENS parent administrator. Reads parent provenance, the pinned ERC-8004 proxy/implementation, Bloxchain factory/template, configured receipt code/organizer and sender balances at one recent block. Replaced block observations are invalidated. Evidence expires after five minutes.
- Kept existing publication/policy approvals and transaction paths unchanged. An `observed` result means only prerequisite observations. It does not prove issuer/writer grants, reviewed receipt bytecode, sufficient gas, publication, an account policy, allowed/rejected transactions, or qualified admission.

No migration, deployed address change, public write, new custody or signing grant. The optional block argument on `verifyOnleashParent` is additive. Rollback removes the diagnostic and its export/CLI command; existing signed intents and chain state are unaffected.

## Current public observations

Command: `node --env-file=apps/api/.env packages/identity/dist/cli.js check-deployment` after the identity build. Observed at `2026-12-05T14:07:38.746Z` (5 December, 19:37:38 IST). The local API environment was inspected through the diagnostic's allowlist; no environment file contents or credentials were printed.

- Network: Sepolia, chain ID `11155111`.
- Block: [12276367](https://sepolia.etherscan.io/block/12276367), hash `0x97c9714a9eaa27b975f5ac082a8fa6078a3e7fe9a9a62863b5cce73ff07f8964`.
- Verified at that block: `onleash.eth` parent owner/expiry/routing/provenance, ERC-8004 proxy and pinned implementation, and Bloxchain factory/template deployment and pointer.
- Overall status: **blocked**, exit code 1, as expected. Local configuration lacks valid values for `LEASH_ENS_ISSUER_ADDRESS`, `LEASH_ENS_WRITER_ADDRESS`, `LEASH_EXECUTOR_ADDRESS`, `LEASH_BROADCASTER_ADDRESS`, `LEASH_RECOVERY_ADDRESS`, `LEASH_RECEIPT_ADDRESS`, `LEASH_RECEIPT_ORGANIZER` and `LEASH_MAX_FEE_WEI`.

These are point-in-time infrastructure reads and local configuration observations, not a claim about all hosted environment settings or public agent/account deployment. No receipt readback is possible without its configured deployment and organizer. Re-run to refresh the five-minute report.

## Validation

- `pnpm exec vitest run packages/identity/test`: 63 tests passed in seven files.
- `pnpm --filter @leash/identity typecheck`: passed.
- `pnpm exec tsc -p tsconfig.tests.json`: passed.
- Scoped ESLint for the diagnostic, CLI, parent reader and new tests: passed.
- `pnpm --filter @leash/identity build`: passed before the live read.
- `git diff --check -- packages/identity`: passed (Windows line-ending notices only).

New tests cover invalid/missing settings, role reuse, parent-admin isolation, wrong chains, stale/replaced blocks, changed upstream implementations, unfunded senders, missing receipt code and sanitized provider failures.

Next owner/action: sam prepares dedicated narrow authorities and the reviewed receipt configuration; participant/operator supplies request-bound publication and policy approvals through the existing flow. Djay reviews the final integration and custody boundaries. Public qualifying runs, allowed/rejected transaction evidence and independent receiving-portal admission remain outstanding.
