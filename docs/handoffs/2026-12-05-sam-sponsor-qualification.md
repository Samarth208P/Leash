# ENS and Bloxchain qualification audit

Owner: sam. Branch: `sam`. Status: ready_for_review. PR: https://github.com/Samarth208P/Leash/pull/13

**Please take note — significant change:** correct ENS discovery to the current ENSIP-26 lowercase `agent-endpoint[a2a]` record. **Impact:** publication and independent resolution must use the same standard key. **Action required:** djay reviews the final discovery change; any legacy uppercase-only test records need republishing. No live agent child has been published by this run.

Scope: check the user's ENS and Bloxchain qualification requirements against current official specifications and real Sepolia reads, fix demonstrated integration gaps, and distinguish implementation from submission evidence. Paths: identity publication/resolution and tests, fork fixture, chain documentation. No API/schema change. Current main is integrated, the worktree started clean, and PR #13 has no human review yet.

Dependencies for the later live demonstration: participant signatures, dedicated issuer/writer/executor/broadcaster/recovery authorities and faucet funds, hosted GitHub OAuth and managed runtime. The user chose manual wallet approvals and explicitly deferred live registration, transactions, recording and submission. Current work is implementation readiness using local forks, not public writes. Existing parent-wallet files are not permission to bypass per-request consent or export its key into the application.

The user narrowed the priority to the basic workflow. Validate existing allowed/rejected contract execution in the local fork; defer a new public rejection CLI rather than expanding signing behavior during this readiness fix. The later public demonstration still needs a reviewed way to submit the negative action; the current CLI supports the allowed receipt path but has no `reject` command. No shared API/schema changes.

Validation planned: focused identity tests, typecheck/lint, current upstream package/address checks, Sepolia parent and registry/factory reads. Live issuance and mined allowed/rejected execution require the signing dependencies above. The accepted free worker quota is sufficient for the user's planned demo window.

## Observed evidence

- npm latest: `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0, matching the installed versions.
- `node packages/identity/dist/cli.js check-onleash`: parent ownership, expiry, registry/resolver provenance and address resolution verified at Sepolia block 12274262.
- `node docs/identity-and-accounts/check-sepolia.mjs`: ERC-8004 proxy/implementation, ERC-721 support and Bloxchain factory/template code verified at safe block 12274215 (`0xd9701193327ebb68ee999adeb0ad401edd01aa0d90c7d1a2d5cc9158f0480cb0`). These upstream contracts are not a Leash governed Account.
- Current [ENSIP-26](https://docs.ens.domains/ensip/26/) uses lowercase protocol identifiers; uppercase `A2A` remains the ERC-8004 service name, which is a different field.

## Qualification still pending

The hosted connection demo is live, but it is not yet the complete sponsor demo. Required evidence remains: a registered/resolving agent child with real discoverable runtime; a live governed Account; an allowed receipt and a Bloxchain-enforced rejected action on Sepolia; public explorer links; a 2–4 minute video; completed feedback form acknowledgement. Root FEEDBACK.md exists but the form is not submitted. ENSIP-28 account consent and ENSIP-31 payment preferences are not implemented and must not be claimed; payment functionality is outside the agreed MVP, while those resources are distinct from the mandatory name/live-demo qualification requirements.

## Basic workflow validation

- Fixed publication, verification, independent name discovery and the Solidity fork fixture to use the standard lowercase record. ERC-8004's `A2A` service name is unchanged. Added a regression check for the written key and rejection of an uppercase-only record.
- Fixed the SQL-backed chain rehearsal's stale consent payload to include the declared operator; the API's stricter consent verification remains unchanged. The initial fork run exposed this missing field and correctly failed rather than claiming success.
- `pnpm test` with disposable loopback PostgreSQL: 205 tests passed in 26 files. After the final test typing fix, all 54 identity tests passed. `pnpm typecheck`, `pnpm lint`, `pnpm format:check`: passed.
- `forge test --root contracts`: 11 tests passed, including permitted receipt execution, forbidden target and executor-administration rejection. Foundry v1.10.1 was present outside PATH; used the existing local executable. Upstream compiler warnings remain.
- `node packages/identity/test/governance-fork.mjs --with-identity --with-db`: publication and SQL-backed consent/policy/account/receipt/retry/withdrawal/revocation steps passed against a disposable fork of Sepolia block 12274279.
- `TEST_DATABASE_URL=<loopback> BROWSER_CHANNEL=msedge node apps/web/test/live-frontend.mjs`: passed organizer workflow, real typed approval signatures, receiver failure states and responsive UI. Wallet provider and provisioning are test fixtures; this is not a live extension/OAuth demonstration.
- Added [demo rehearsal](../demo-rehearsal.md), linked from README, with prerequisites, command sequence and the later recording/submission checklist.
- `pnpm demo:local`: passed the combined fork workflow. Receiver accepted all seven requested checks and the signed result; allowed receipt verified and forbidden target rejected. Local evidence: `.leash/demo/32209202-22c6-438e-91a5-052df78077d0/` (ignored). The name, Account and token in that artifact exist only in the local fork and are not submission evidence.

No migration, public chain write, form submission or deployed-environment change in this readiness patch. Deploy the corrected identity package in API/worker and receiving portal together before public agent publication. Rollback can restore the prior code, but must not mix uppercase publishers with lowercase readers. Djay reviews the final PR head; sam prepares the signer/runtime/OAuth prerequisites for the later live run.
