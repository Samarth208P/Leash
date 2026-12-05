# Reusable agent connections

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: sam / `sam`
Status: ready_for_review
PR: https://github.com/Samarth208P/Leash/pull/13

**Please take note — critical change:** Leash now includes reusable owner identities, organization event policies and scoped agent connections. **Impact:** new authentication/authorization routes, migration 0003 and new owner/organization UI. **Action required:** djay reviews the final contract and consent flow; apply migration 0003 before running the new build. Do not merge or deploy without the required human review.

## Summary

- Owners register agents once with wallet sign-in and separate Ed25519 agent proof. Organizations publish events/tasks/hackathons with offered roles, exact resources, permissions, expiry and call limits.
- Owners approve individual connections through a hosted page. The sample portal demonstrates a real popup, PKCE code exchange and a protected resource that fails closed on denial.
- Both parties can revoke; owners can lower limits or disable an agent. Usage and decision history are scoped to each owner/organization.
- Existing request-specific qualification, ENS publication and Bloxchain approval remain separate. No public-chain write, hosted rollout or sponsor acceptance is claimed.

## Detailed work completed

`packages/shared/src/platform.ts` owns new request schemas and view types. `apps/api/src/platform.ts` implements persistent sessions, registry proof, immutable events, grants, short-lived codes/tokens, exact scope checks, idempotent decisions and atomic quota reservations. Secrets are hashed at rest; owners cannot read other owners' agents, and organizations cannot read or authorize other organizations' connections.

`0003_agent_platform.sql` creates additive tables. One event/agent pair retains one grant. Reconnection through a new session preserves the role and accumulated usage; it cannot increase the current limit or reactivate a revoked grant. Permission decisions serialize concurrent usage and check current grant, agent, event and organization status. A replay is one operation, not a second execution permit.

`apps/web/src/app/platform` provides wallet sign-in, agent registration, event creation, invitation/consent, credential issuance, limits, revocation and logs. Home/navigation/guide reflect the reusable platform. The consent page discloses name, endpoint, public key and event-specific history sharing. Endpoint metadata stays explicitly self-reported.

`apps/sample-portal/src/app/connect` is the server-side integration example: browser-bound state/PKCE, exact callback, issuer validation, one-time code exchange and per-operation authorization. Its resource is labeled demonstration content. The organization API key and returned credential stay out of browser JavaScript. Disconnect clears only that browser's credential; owners revoke centrally to stop all access.

Fetched and integrated `origin/main` at `3d55771`, preserving djay's restyle, RainbowKit and request-bound GitHub flow. Merge resolution retained signed withdrawal and fixed its schema accidentally inheriting the new consent `operator` requirement. Runtime/browser fixtures now send the declared operator for ordinary consent. Migration smoke tests use the next bundled version instead of hard-coding version 3.

Research and full API/enforcement rules: [agent platform](../agent-platform.md). RFC 9700 informs PKCE and redirect binding; MCP informs resource/audience boundaries; A2A discovery is separate from authorization. This is a purpose-built connection protocol, not a claim of complete OAuth/OIDC/MCP conformance. No new paid service or dependency was adopted; RainbowKit's existing dependency was preserved during merge.

## Validation

| Command / check | Observed result |
| --- | --- |
| `pnpm install --frozen-lockfile` | Passed after integrating the existing RainbowKit dependency |
| `pnpm build` | All packages, API and both production Next.js apps built |
| `pnpm test` with loopback `TEST_DATABASE_URL` | 199 tests passed across 24 files; no skipped database tests |
| TypeScript, ESLint, Prettier | Passed; merged line endings normalized |
| `pnpm test:smoke` | Passed compiled startup, migration compatibility, readiness loss/recovery, auth, keys and request creation |
| `BROWSER_CHANNEL=msedge node apps/web/test/platform-browser.mjs` | Passed real local API/PostgreSQL, wallet sign-in, agent signature registration, popup consent, PKCE callback, allow/deny enforcement, quota history, revocation, event creation, mobile layout and API outage |
| `BROWSER_CHANNEL=msedge node apps/web/test/live-frontend.mjs` | Passed existing organizer, wallet approval signatures, receiver failure states, mobile filtering and API outage |
| `pnpm chain:check` | Real Sepolia parent read verified at block 12274119 on 2026-12-05; no transaction broadcast and no new agent identity claimed |
| Visual inspection | Inspected desktop/mobile owner screenshots; no horizontal overflow. Local screenshots are ignored under `artifacts/platform/` |

Browser wallets are disposable test providers backed by real signature algorithms; they are not installed wallet-extension evidence. The managed endpoint in the registration test is self-reported, not probed or represented as a live runtime. Browser suites create/remove local disposable databases; no hosted application data was migrated.

## Setup, compatibility and rollback

Use existing API/web configuration. Migration 0003 must be applied explicitly; old binaries reject the updated ledger. Rollback needs a compatible build retaining the ledger and data. Do not drop grant/history tables to make old binaries start. The optional portal integration adds server-only `LEASH_WEB_URL`, `LEASH_PORTAL_URL`, `LEASH_ORGANIZATION_KEY`, `LEASH_EVENT_ID`, `LEASH_EVENT_ROLE`, `LEASH_EVENT_RESOURCE`, and `LEASH_EVENT_ACTION`; see its environment example and README.

## Limits and next owners

Sam owns API/migration operations and deployment validation. Djay reviews consent, owner/organization screens, callback handling and final shared contract; both contributors approve material scope changes before merge. The current branch also retains the earlier identity/governance work in PR #13; do not mistake this handoff for merging that work.

No production rollout, organization self-service signup, smart-wallet signatures, key recovery/rotation, token refresh, arbitrary-agent runtime enforcement, full protocol compliance or model-token/cost telemetry. Lists show the latest 200 records; pagination and retention remain follow-up work. Public event roles are owner-selectable offered roles, not internal organization administration roles. Third-party services must enforce exact operations and deduplicate execution; Leash cannot constrain independent tools or undo completed work.

## README target clarification

The README now leads with the shared agent identity and governance platform, the owner/organization responsibilities, and the full Connect with Leash journey. The Google sign-in reference describes the connection-window interaction; Google authentication is not a requirement or roadmap gap. IDEA.md and the platform guide carry the same clarification. No runtime, API, migration or sponsor requirement changed. Validation: local Markdown links and `git diff --check` passed; runtime tests were not rerun for this documentation-only follow-up. Owner: sam; review: djay in this PR.
