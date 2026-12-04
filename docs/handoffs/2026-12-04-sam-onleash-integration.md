# Live onleash parent integration and setup

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: sam / `sam`
Status: ready_for_review; unmerged
PR: https://github.com/Samarth208P/Leash/pull/7

## Significant change notice

**Please take note — significant change:** onleash.eth deployment addresses and opt-in live ENS discovery are now configured. **Impact:** API configuration constructs a real read-only discovery adapter; djay must preserve it when composing Part 1 integrations. **Action required:** sync the reviewed integration PR, follow the fresh-PC guide, and keep chain writes unavailable until publication/policy approvals and custody are implemented.

## Summary

- Records the real five-year Sepolia ENS parent/resolver/subregistry registration, public evidence and custody limits.
- Adds parent/provenance readback, direct-subname discovery verification, a chain-check CLI and opt-in API environment wiring.
- Documents current/future credentials, Gemini free-tier and temporary-public-preview constraints, and djay's independent Windows setup. Ignores private key/keystore/secret-directory artifacts in addition to environment files.

## Detailed work completed

`packages/identity/src/onleash.ts` owns public runtime configuration and checks parent owner, expiry, resolver/subregistry pointers, address resolution, ENSv2 support and factory provenance at one block. Agent discovery only accepts direct children and compares on-chain lifetime, owner, endpoint and exact identity/account context to the supplied record. RPC outages remain unavailable; record/namespace mismatches fail. Five-minute observations include block evidence. Discovery is separate from ERC-8004 binding, approved metadata, endpoint reachability and agent control.

`onleashIdentityConfig` points approved publication helpers at the real parent and caps child lifetime at the recorded parent expiry. It never sends. `pnpm chain:check` runs fresh public reads. `apps/api` constructs adapters from optional `LEASH_SEPOLIA_RPC_URL`; other checks/provisioning remain absent. There is no application wallet signer, approval route or automatic registration.

Reviewed PR #6 at `a865c8d` was approved by djay with passing CI and merged with merge commit `dc447a0` before this separate scope. Unmerged participant PR #5 is not included. Sam's local API environment/signing/setup secrets were generated outside tracked files, NTFS permissions restricted, and the Gemini key file was checked for presence without printing values. Each contributor must create their own local API secrets; no private material is copied into deployment evidence or this PR.

## Contracts and setup

Optional new API variable: `LEASH_SEPOLIA_RPC_URL`. No shared wire schemas, database migrations, signing formats or dependency versions change. `createAdapters(config)` replaces the static empty `adapters` export; the API entrypoint supplies its loaded config. The real adapter handles only `ens_resolution`; all other services remain unavailable. Model/GitHub configuration names in the inventory are preparation for unfinished modules, not active adapters. Public registry addresses are code configuration, not user secrets.

## Validation

- `pnpm check`: passed TypeScript including tests, ESLint and Prettier.
- `TEST_DATABASE_URL=<local PostgreSQL> pnpm test`: 68 tests passed across eight files, none skipped.
- `pnpm build`: all eight JS workspaces passed.
- `TEST_DATABASE_URL=<local PostgreSQL> pnpm test:smoke`: compiled startup/migration/auth/keys/request creation passed.
- `pnpm chain:check`: real Sepolia parent readback verified at blocks `12270118` and `12270158`; parent registration at block `12270089`, two confirmations at initial readback. Public evidence contains the actual transaction hashes.
- Secret-ignore checks passed for API/agent environment paths, PEM/private keys and local secret/wallet directories; no matching secrets are tracked. Gemini value was never printed or used for a model call.
- New unit tests use chain doubles and cover expiry/routing drift, wrong chain, namespace mismatch, changed discovery records, unavailable failures and cancellation. No live registered agent subname/end-to-end sponsor acceptance is claimed. No frontend/Solidity implementation changed; new browser/Foundry acceptance is outside this scope.

## Limitations and next actions

Sam: implement separately persisted publication/policy approvals, ERC-8004 registry validation, durable chain provisioning/signers, then actual agent and governed-account evidence. Djay: review the final PR, follow [fresh-PC setup](../djay-local-setup.md), implement consent/GitHub/runtime adapters and compose them with ENS discovery. Both: finish public frontend/runtime integration, stable no-charge hosting, permitted/rejected receipt evidence and partner submission.

Implementation was committed as `ed8bfcb` and pushed to `origin/sam`; PR #7 requests djay's review. The final documentation follow-up records that PR URL. The integration remains unmerged; neither a successful local check nor an open PR is a merge claim.

The user wants public hosting. Quick Tunnels are a documented development preview option only; no stable hostname or complete hosted flow is claimed. Automatic approval review blocked the attempted public tunnel launch with "blocked by policy" and no more specific reason; no tunnel/public URL was created. The official cloudflared binary was downloaded outside the repository and verified against its release SHA256, but not launched. A failed/absent preview must never become a hard-coded ENS endpoint. Gemini is only a proposed verified-free model choice until the runtime and actual account limits are validated. Stop at quota; local inference/unavailable is the free fallback. No paid fallback or mainnet spend.

Rollback: remove the RPC variable/revert API integration to disable reads; preserve parent ownership/key and chain evidence. Git reverts do not undo the on-chain registration or proxy deployments. Sam's wallet recovery depends on the original Windows user/profile; djay must not receive that key or use it as an agent key.
