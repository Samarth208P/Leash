# Hosted deployment readiness

Date: 2026-12-05 (Asia/Calcutta)
Owner: sam; branch: sam; status: ready_for_review; PR: https://github.com/Samarth208P/Leash/pull/13

**Please take note — significant change:** deploy the existing platform to Vercel using the existing Supabase database. **Impact:** new API HTTP function and isolated durable worker, production-only secrets, database migrations 0002–0003 and frontend API configuration. **Action required:** preserve canonical signing/setup secrets; djay reviews final deployment changes before merge. The user explicitly requested deployment in this session; this does not authorize merging the PR or chain transactions.

Scope: API cloud entrypoints/configuration, deployment manifests, private secret upload, existing web/portal projects, Supabase permissions and documentation. No paid upgrade, destructive reset, schema replacement or new public-chain transaction. Dependencies: existing restricted runtime DSN and administrator migration access; Vercel Hobby; Supabase Free. Order: test implementation locally, migrate/harden, deploy API/worker, connect frontends, verify hosted flow. Validation: config/entrypoint tests, local database tests, production builds, actual hosted readiness/authentication and browser connection flow. Missing chain/runtime/GitHub OAuth prerequisites remain explicitly unavailable.

Initial checks: Vercel Hobby confirmed; both frontend projects have no production env variables; Supabase project leash is ACTIVE_HEALTHY with migration 0001 only. Current main already integrated. Existing PR #13 remains open and has no reviews. No conflicting local edits.

## Completed work and evidence

- Added cloud PEM secret sources while retaining local file support; conflicting or incomplete sources fail validation. Existing canonical signing/setup secrets were preserved. Hosted JWKS matched the locally held signing identity.
- Added HTTP-only Vercel handler and separate non-root worker container. Worker polling is five seconds in cloud, with independent queues and existing durable leases. Added system CA certificates after observing the slim container lacked Vercel's configured CA path.
- Added API deployment manifest and a bounded PowerShell staging helper. The first API build exposed the missing static output directory; the manifest now declares the API's minimal public directory. The next deployment exposed the CLI custom-config daemon omission; a staged standard `vercel.json` built and registered the actual daemon. No HTTP-only deployment is reported as worker evidence.
- Applied the existing append-only migrations 0002 and 0003 using the separate administrator DSN. Reapplied tracked grants/RLS. All 24 tables have RLS; anon/authenticated lack schema usage; runtime cannot insert the migration ledger. Supabase advisor: no issues. A management-API SQL transport error was retried through the already configured direct administrator connection; readback confirmed the final permissions.
- Configured production-only API secrets and frontend origins. Portal has a dedicated demo organization/key and event. Sensitive values were supplied through stdin, not logged or committed. API upload allowlist and Docker exclusions were checked; no environment files/private keys were uploaded.
- Added no-referrer/noindex coverage for platform/portal routes. Existing preview protection remains enabled; public production aliases return without a Vercel login.

| Validation | Result |
| --- | --- |
| Final full local PostgreSQL suite | 204 tests passed in 26 files; no skips |
| Added real-PostgreSQL hosted startup test | Passed (readiness, auth boundaries, JWKS, stale-ledger rejection) |
| TypeScript and ESLint | Passed |
| Local worker Docker image | Built successfully |
| Vercel web and portal builds | Ready, public HTTPS reachable |
| Supabase compiled startup | Readiness 200; unauthorized platform read 401 |
| Public API | Readiness 200; canonical JWKS matches; request/owner/event reads without credentials return 401 and no-store |
| Hosted browser | Passed wallet signatures, agent-key proof, popup consent, PKCE, protected resource, usage, revocation/denial, agent disable, sign-out and mobile layout |
| Daemon | One ready 1-GiB instance in bom1; startup log confirms durable worker ready |
| Durable processing | Request `0590d2b9-0bb1-4eef-8397-cefae279c925` completed its run in one attempt; report signature/request binding and operator consent verified. Request correctly remains action_required because provisioning is not configured. A transient local HTTPS reset during polling was recovered by reading the same request, without resubmitting it. |

The browser tests used disposable software-wallet keys and a self-reported example endpoint, not a live agent runtime or installed extension. Test agents were disabled and connections revoked; audit history remains. The worker smoke request expires after one hour. No hosted test suite created/dropped schemas, no stored production data was deleted, and no chain transaction was broadcast.

## Operating limits and next actions

Current URLs, deployment IDs, secret names, expiry, rollback and exact deploy commands are in [deployment operations](../vercel-deployment.md). The portal demonstration event expires on 2027-01-05 00:00 IST and permits 20 reads per agent. The organization credential is retained privately outside Git for Sam; enter it in the organization workspace/dashboard, never publish it.

Vercel Hobby was confirmed by the account API. The daemon's 420 GB-hour monthly free quota permits about 17.5 continuous days at 1 GiB; quota exhaustion stops work without a paid fallback. Pause the worker outside demo use or run the same worker on existing hardware within the agreed free budget. Ordinary platform grants do not require the worker; queued qualification/webhooks do. Supabase free limits/inactivity rules remain applicable. This is not a load-tested, uninterrupted production SLA.

GitHub OAuth secret/callback configuration, a managed research runtime, real Sepolia agent identity/account and mined permitted/rejected execution remain separate qualification prerequisites. Do not describe the hosted connection demo as satisfying ENS/ParticleCS acceptance. Sam owns operations and quota monitoring; djay reviews the deployment/security/UI changes before merge. No automatic main merge or branch deletion is authorized by this rollout.


## Final deployment verification

API deployment `dpl_Daqd8BF1fUKGjyFgiHn2K5fkDtLe` is READY. The final worker image is `sha256:837412370c1f2deb053717db6f0af017740588cc89f2cc6d16571a05c016f7ea`; Vercel reports one ready/alive Mumbai instance and its only startup entry is `Leash durable worker ready` (the CA warnings are resolved). Final public `/ready` returns 200. The checked-in staging helper completed this rollout and cleaned up its own directory. Automatic approval review rejected manual cleanup of the earlier temporary upload directory with only `blocked by policy`; it remains local, contains no uploaded secrets and has no effect on production.
