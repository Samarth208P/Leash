# Hosted backend, GitHub App and live onleash setup

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: sam / `sam`
Status: ready_for_review; unmerged
PR: https://github.com/Samarth208P/Leash/pull/7

## Significant change notice

**Please take note — significant change:** the API now connects to hosted Supabase through a private schema/restricted SQL role, alongside live onleash discovery and verified GitHub App setup. **Impact:** database/schema credentials, administrator migration access and shared-versus-independent deployment secrets must be configured deliberately; djay must preserve ENS discovery when composing his adapters. **Action required:** review the final PR and follow the Supabase/fresh-PC guides; keep chain writes unavailable until publication/policy approvals and custody exist.

## Summary

- Records the real five-year Sepolia ENS parent/resolver/subregistry registration, public evidence and custody limits.
- Adds parent/provenance readback, direct-subname discovery verification, a chain-check CLI and opt-in API environment wiring.
- Creates/links the hosted Supabase project, applies the unchanged application migration in private `leash`, enables RLS and restricted backend grants, and verifies the real API connection/readiness/rollback behavior.
- Verifies GitHub App `onleash-agents` and a repository-scoped read-only token with a setup diagnostic, without exposing its key or tokens.
- Documents credentials, Gemini free-tier/Vercel constraints and djay's independent Windows setup. Environment, key/keystore, Supabase link/cache and Vercel local artifacts stay ignored.

## Detailed work completed

`packages/identity/src/onleash.ts` owns public runtime configuration and checks parent owner, expiry, resolver/subregistry pointers, address resolution, ENSv2 support and factory provenance at one block. Agent discovery only accepts direct children and compares on-chain lifetime, owner, endpoint and exact identity/account context to the supplied record. RPC outages remain unavailable; record/namespace mismatches fail. Five-minute observations include block evidence. Discovery is separate from ERC-8004 binding, approved metadata, endpoint reachability and agent control.

`onleashIdentityConfig` points approved publication helpers at the real parent and caps child lifetime at the recorded parent expiry. It never sends. `pnpm chain:check` runs fresh public reads. `apps/api` constructs adapters from optional `LEASH_SEPOLIA_RPC_URL`; other checks/provisioning remain absent. There is no application wallet signer, approval route or automatic registration.

Reviewed PR #6 at `a865c8d` was approved by djay with passing CI and merged with merge commit `dc447a0` before this separate scope. Unmerged participant PR #5 is not included. The user's Supabase/App scope extension was posted in PR #7 before database configuration edits. Private API/signing/setup/model/App/database credentials remain outside tracked files, with local sensitive files restricted to sam's Windows account; values are not printed or copied into evidence. Independent developer APIs need isolated data plus separate secrets; all instances serving one schema need a coordinated deployment identity.

Supabase CLI 3.5.0 created/linked project `shnmpodizdrwtgayfeds` in new `Leash` organization, Mumbai. `bootstrap.sql` / `harden.sql` are reviewed deployment setup, not a second application migration history. The API/CLI accept `DATABASE_SCHEMA`; runtime `leash_sam` has backend DML in the private schema but no superuser/bypassrls/DDL or ledger-write access. All twelve tables have RLS; Data API roles have no schema usage. Verified TLS uses Supabase's bundled public CA and rejects transaction pooling. SSL enforcement was enabled/read back. Local PostgreSQL remains isolated test infrastructure; hosted data is not used by destructive tests.

`packages/github/scripts/check-app.mjs` authenticates App ID `6059958`, slug `onleash-agents`, owner `Samarth208P`; installation `189051315` was observed on `Samarth208P/Leash`. The diagnostic requires selected-repository access, requests a Contents/Metadata read-only token narrowed to that repo, and actually reads its README. No private key/JWT/token/content is emitted or persisted. The user created/installed the App; its downloaded key was moved into the protected user directory. This is setup verification, not a request-bound participant adapter.

## Contracts and setup

New API variables: optional `LEASH_SEPOLIA_RPC_URL` and `DATABASE_SCHEMA` (default `public`, explicitly `leash` for the hosted deployment). Shared wire/signature formats and checksummed migration 0001 are unchanged. Deployment schema/permissions are new. Supabase CLI dev dependency is pinned to 3.5.0; local CLI migration/seed automation is disabled. `createAdapters(config)` replaces the static empty export; it handles only real `ens_resolution`. The GitHub setup CLI consumes App ID/slug/private-key-file/repository variables from its ignored `.env`; request-bound GitHub/runtime/model adapters remain absent. The bundled public `.crt` must accompany the compiled API. No Supabase browser/service-role key is used.

## Validation

- `pnpm check`: passed TypeScript including tests, ESLint and Prettier.
- ENS-stage baseline: `TEST_DATABASE_URL=<local PostgreSQL> pnpm test` passed 68 tests across eight files. After the Supabase additions there are 71 tests, including three new hosted-connection configuration tests. The local full rerun could not connect because Docker Desktop was stopped; the hosted database was not used as a substitute for destructive tests. Final CI runs the full suite on isolated PostgreSQL.
- `pnpm build`: all eight JS workspaces passed.
- `TEST_DATABASE_URL=<local PostgreSQL> pnpm test:smoke`: compiled startup/migration/auth/keys/request creation passed.
- `pnpm chain:check`: real Sepolia parent readback verified at blocks `12270118` and `12270158`; parent registration at block `12270089`, two confirmations at initial readback. Public evidence contains the actual transaction hashes.
- Secret-ignore checks passed for API/agent environment paths, PEM/private keys and local secret/wallet directories; no matching secrets are tracked. Gemini value was never printed or used for a model call.
- New unit tests use chain doubles and cover expiry/routing drift, wrong chain, namespace mismatch, changed discovery records, unavailable failures and cancellation. No live registered agent subname/end-to-end sponsor acceptance is claimed. No frontend/Solidity implementation changed; new browser/Foundry acceptance is outside this scope.
- Supabase actual network checks: compiled API SQL user `leash_sam`, schema `leash`, no bypassrls, strict CA/hostname TLS, `/ready` returned 200. A row insert/read/lock was rolled back with no verification row left. All twelve tables have RLS; anon/authenticated schema usage and runtime ledger inserts are denied. Security advisors reported no issues. `supabase config validate` passed. No destructive test suite was pointed at the hosted project.
- `pnpm github:check`: actual App/installation/token/README read passed for the selected repository with read-only permissions. Gemini key presence is configuration evidence only; no model request was made.
- New database configuration tests passed all three cases. After the diagnostic's explicit Node-global imports, `pnpm check` passed again. Local PostgreSQL tests/smoke remain environment-limited while Docker is stopped; the PR checks are the authoritative final-head CI evidence.
- Final local run with the database intentionally omitted: 49 tests passed and 22 PostgreSQL tests were explicitly skipped; all eight JS workspaces built. The password-sync helper passed PowerShell AST parsing; it requires a user-entered hidden password and has not collected one through chat.

## Limitations and next actions

Sam: implement separately persisted publication/policy approvals, ERC-8004 registry validation and durable chain provisioning/signers. Djay: review the final PR; follow [fresh-PC setup](../djay-local-setup.md) and [Supabase operation](../supabase-setup.md); obtain a separate restricted developer SQL schema/login and App key through an approved secret channel; implement consent/GitHub/runtime adapters and compose them with ENS discovery. Both: finish the HTTP/worker/secret-loading layout for the planned Vercel deployment, hosted integration, permitted/rejected receipt evidence and submission. No keys or whole `.env` files should be sent through chat/Git/PRs.

Implementation was committed as `ed8bfcb` and pushed to `origin/sam`; PR #7 requests djay's review. The final documentation follow-up records that PR URL. The integration remains unmerged; neither a successful local check nor an open PR is a merge claim.

The user wants public hosting. Quick Tunnels are a documented development preview option only; no stable hostname or complete hosted flow is claimed. Automatic approval review blocked the attempted public tunnel launch with "blocked by policy" and no more specific reason; no tunnel/public URL was created. The official cloudflared binary was downloaded outside the repository and verified against its release SHA256, but not launched. A failed/absent preview must never become a hard-coded ENS endpoint. Gemini is only a proposed verified-free model choice until the runtime and actual account limits are validated. Stop at quota; local inference/unavailable is the free fallback. No paid fallback or mainnet spend.

The user reset the Supabase project `postgres` password after setup and ran `supabase/sync-admin-password.ps1` locally. Both the updated administrator DSN (read-only query) and restricted runtime readiness were reverified successfully afterwards. The hidden-input helper updates only the protected admin env/DPAPI backup, not the runtime env. Future resets require another local synchronization; never reuse a stale saved administrator password or ask for its value in chat.

Rollback: remove the RPC variable/revert code to disable ENS reads; deliberately restore the previous database env only if needed, preserving hosted data/credentials/ledger. No project/schema deletion, migration reset or password rotation is a code rollback. Reverts do not undo the on-chain registration/proxy deployments. Sam's wallet recovery depends on his original Windows profile; djay must not receive that key or use it as an agent key. Vercel deployment is planned only; current Fastify/polling workers need an explicit HTTP/worker split and backend secret provisioning, even though Daemons are now available on Hobby within quotas.

## Vercel frontend deployment follow-up

The user subsequently requested deployment through Vercel CLI. Separate Hobby projects `onleash` and `onleash-portal` now deploy the two current starter frontends. See [deployment configuration and evidence](../vercel-deployment.md). `.vercelignore` explicitly excludes secrets/cache files from uploads. This supersedes the frontend-only planned status above; API/worker deployment and full participant integration remain pending. No merge of PR #5 or #7, backend credential upload or paid upgrade was performed.
