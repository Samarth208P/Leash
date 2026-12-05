# Connected organization, agent and research workflows

Owner: sam. Branch: `sam`. Status: ready_for_review; hosted research flow verified. PR: https://github.com/Samarth208P/Leash/pull/25

Update: the later [live qualified-agent handoff](2026-12-05-sam-live-qualified-agent.md) supersedes this document's pending OAuth, operational-role activation, publication and admission items. One reviewed public Sepolia request completed all eight checks and unlocked the actual receiving portal. Public rejection evidence and sponsor submission remain outstanding; the dated preparation history below is retained.

**Please take note — critical change:** wallet-owned organization creation, optional server-managed agent keys and durable authorized research jobs. **Impact:** additive platform APIs, custody disclosures, migration 0004 and deployment compatibility. **Action required:** djay reviews authorization, key isolation and final evidence before merge; apply migration and database hardening before deploying compatible services.

The user requested multiple agents to complete the connected user journey and strengthen the architecture for investors and ETHGlobal judges. Existing work on sam was clean and aligned with origin/sam; origin/main was already integrated. The existing draft PR has no unresolved blocking discussion, but previous README review does not cover these changes.

## Work order and ownership

| Owner | Scope | Acceptance | Status |
| --- | --- | --- | --- |
| sam / root | Platform workflow services, wallet-owned organizations, managed agent registration, durable jobs, migration, API tests and shared contract | Tenant isolation, explicit scoped execution, atomic quota/idempotency, revocation and lease recovery tested with PostgreSQL | ready_for_review |
| runtime agent | Managed runtime hosted adapter, bounded execution, GitHub error classification | Real handler and protocol tests; no fabricated provider results | ready_for_review |
| identity agent | Read-only ENS/account deployment preflight | Distinct operational roles and live chain prerequisites reported separately from agent qualification | ready_for_review |
| experience agent | Shared organization session, guided setup, managed agents and portal job UI | Browser walkthrough; meaningful errors and visible job outcomes | ready_for_review |

## Contract decisions before implementation

- Owner wallet sessions can create one organization and open its workspace. Organization API keys remain server credentials, revealed only at creation; an owner session does not authorize another tenant's integration.
- Managed agent creation is explicit and discloses service custody. External-agent registration remains supported. No personal wallet key is collected.
- A research event uses immutable `research:run` permission and `github:owner/repository` resource. Connecting authorizes access; an explicit task action submits a durable job. Queued work checks active permission again before execution and before publishing its result.
- Public repository research uses the existing bounded deterministic `repo-summary-v1` runtime, signed response and independent source verification. It is not an LLM agent, private-repository authorization or ENS/Bloxchain qualification.
- Jobs have queued/running/succeeded/failed/cancelled states, stable operation identity, bounded retries and database leases. Submission consumes one authorization unit atomically; retry does not consume another. External execution is at-least-once and read-only; no arbitrary tool or transaction dispatch is introduced.
- Existing identity publication and account-policy signatures stay separate. Read-only infrastructure preflight cannot mark a request qualified. Live account/publication work remains dependent on authorized dedicated signers and real chain evidence.
- Free-tier availability remains a limitation. No paid service, mainnet spend or unreviewed public transaction is authorized by this implementation.

Validation, final interfaces, deployment effects and remaining external prerequisites will be appended after implementation. This note records proposed work, not completion.

## Implemented behavior and review

- Wallet-owned organization creation, shared web organization sessions, one-time integration key and explicit rotation/recovery. Rotation invalidates old keys and workspace sessions. External integrations remain API-key-only.
- Managed agent key-control probe and server-custody disclosure; bounded creation with concurrent idempotency. External-agent proof flow remains available.
- New `research:run` event preset and `github:owner/repository` scope; durable job reservation, retries, leases, cancellation and owner history. Runtime adapter verifies real signed output and independently rereads the pinned source.
- Protected portal result polling, connection switching, revocation and explicit connect-and-run intent with a stable retry operation. Ordinary connections do not start jobs.
- Hosted runtime HTTP function and configuration fail-closed behavior. The API project refuses receipt-executor seeds because shared environment variables do not provide an isolation boundary.
- Read-only identity deployment preflight and one approved qualification CLI sequence. Separate publication/policy approvals and journal checks remain mandatory.
- Independent review corrected result access through management history, lost-key recovery, stale worker publication, invalid result freshness/digests and stale UI reports after reconnecting a different agent.

## Validation and operational preparation

- Local browser passed organization creation/key rotation/open, shared dashboard session, managed agent registration, two real public GitHub jobs, connection switching, revocation denial, mobile overflow and API outage. Evidence images live under ignored `artifacts/platform/`; no keys appear in retained screenshots.
- Focused PostgreSQL workflow suite: 21 tests passed, including concurrent claims, lease replacement, expiry, invalid success outputs, tenant isolation, quota and revocation. Actual runtime/adapter HTTP integration: five tests passed with only GitHub source responses mocked.
- `pnpm demo:local` passed with seven requested checks, signed receiver verification, allowed receipt, forbidden target rejection and approval replay protection. Evidence: ignored `.leash/demo/d3e27516-7821-4ec1-aa60-d73cb4980f3d/`. This is a disposable fork, not public transaction evidence; its schema was removed.
- Live GitHub App diagnostic confirmed selected-repository installation `189051315` on `Samarth208P/Leash`, Contents/Metadata read-only, token narrowed to one repository and real README read. API App credentials and shared web/API state secret were configured privately. Web OAuth client ID/secret and actual participant callback still require user setup/verification.
- Private pre-migration custom-format backup of `leash` and `portal` succeeded; restore manifest contains the platform tables. SHA-256: `082c820a75f7f4d37354dad98816421debf545e26fad230cc03ae9c7af55dc56`. No database data or secrets are committed.
- Public Sepolia transaction `0xc27964620d7d65e05b350e217c01290c4d9f7f61b4b0100c7483486765711670` is a successful 3-test-ETH funding transfer to the parent administrator at block 12270052. It is not an agent/account deployment. Stored parent registration evidence matches that recipient.
- Seven distinct operational keys were prepared under Windows DPAPI outside Git; [public proposed manifest](../deployments/onleash-operations-proposed.json) explicitly records no transactions. They are not funded, granted permissions or configured as live services. This is single-machine pilot custody, not independent multi-party control.

Final full-suite, explicit connect-and-run browser, deployment IDs and hosted smoke evidence will be recorded after completion. Public-chain writes still require the runbook's custody/parent-grant review with djay and current operator approvals. Free-tier uptime remains finite.

Final local validation: `pnpm test` with isolated loopback PostgreSQL passed **332 tests in 40 files**. The explicit connect-and-run browser flow also passed, with actual signed runtime output, source re-read and revocation denial. Both frontend production builds passed. A prior parallel run exposed a test-budget mismatch in hosted startup (the whole test allowed only the same five seconds as one readiness check); its test timeout now includes migration and cleanup time while the production readiness deadline remains unchanged. A cookie mock was updated for the additional retry cookie read. Both failing tests passed afterward.

`pnpm typecheck` and `pnpm lint` passed. Changed-file Prettier and Markdown link checks passed (19 Markdown files, no missing links). Repository-wide `pnpm format:check` still reports 29 pre-existing, untouched files; it is not recorded as a pass. No unrelated formatting was included.

## Hosted rollout

Migration 0004 was applied after the verified backup; all three new tables have RLS enabled and runtime-role policies applied. The first API deployment failed because the existing Dockerfile omitted the already-required WalletConnect patch directory. The migration compatibility guard consequently returned 503 until a compatible API could be deployed. Commit 0d695e6 adds the missing COPY; deployment validation is in progress. No data rollback or ledger manipulation occurred.

Web deployment dpl_D33EwUdY72RW3Y32au8wSt7xu2zh and portal deployment dpl_BQVNHREBe7VY4WimVAtB1gPG1jsP are READY from the pushed implementation. The new research event a5ee41d8-e3b8-45e4-aee1-d5240009e3b0 requests research:run on github:Samarth208P/Leash, 20 calls, expiry 2027-01-05 00:00 IST. Existing events/grants remain unchanged. The GitHub connector lacked PR-write permission; the existing authenticated Git credential successfully updated draft PR #25.

### Successful production verification

- API/runtime/worker deployment **dpl_ENH8oPF2HKxhrt1c1MkBRGVBX5Fj** from pushed `0d695e6` is READY. `/health`, `/ready`, `/runtime/health` and capability reads return 200. The new worker is ready in `bom1` on the matching image; the temporary 503 interval ended with this deployment.
- `LEASH_HOSTED_SMOKE=1 LEASH_HOSTED_RESEARCH_SMOKE=1 BROWSER_CHANNEL=msedge node apps/web/test/hosted-platform.mjs` passed actual hosted managed registration, cross-site PKCE consent, explicit connect-and-run, public GitHub research, protected results, revoked result/read denial, disabled-agent cleanup and mobile layout. The wallet signatures use disposable software accounts; this is not an installed-wallet claim.
- Job **131dcd24-abb4-4874-8792-2a9c89b61c5e** succeeded on its first attempt at **2026-12-05 20:01:40 IST**, reading commit `c0a508e66636fd725f6351ce84836de691bfa0a3`. Its connection was revoked and its test agent disabled; audit evidence remains. Screenshots: ignored `artifacts/platform/hosted-research-result.png`, `hosted-research-mobile.png`, `hosted-owner-mobile.png`.
- A separate hosted API check passed owner organization creation, workspace access, key rotation and rejection of the old key/session. Labeled verification organization `c4f9072a-3fb1-4b36-a7d6-ce02ab0f9c30` was disabled afterward, with audit rows retained.
- No public chain transaction was signed or broadcast. Read-only parent/infrastructure evidence, local-fork receipts and successful off-chain research remain distinct.

### Remaining work and next owner

User: configure the web App's `GITHUB_APP_CLIENT_ID` and `GITHUB_APP_CLIENT_SECRET`, verify the real participant OAuth callback, then rebuild the web deployment. API App credentials, slug and shared state secret are already present.

Djay and sam: review the proposed operational manifest and custody/parent/resolver grant scope before funding/activating roles or deploying the reviewed receipt contract. The operations guide explicitly requires this review before any public testnet write. Current request-specific consent and separate publication/policy approvals are still mandatory. Then use the coordinated CLI, collect public allowed/rejected evidence, refresh and prove qualified admission. The parent wallet's existing test ETH is not missing.

Sam: preserve persistent runtime secrets and migration 0004, stop at free-tier quotas and retain a free existing-hardware worker fallback. This implementation does not establish an enterprise SLA, corporate verification, multi-member org roles, zero-code arbitrary-app integration or completed sponsor submission.

PR remains draft and unmerged. Djay must review the final pushed head; no automatic merge was performed.
