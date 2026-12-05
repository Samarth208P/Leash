# Completing live qualification

Owner: sam. Branch: `sam`. Status: in_progress. PR: https://github.com/Samarth208P/Leash/pull/25

**Please take note — critical change:** this follow-up tightens signer selection, ENS resolver isolation and current portal admission. **Impact:** public publication plans and local signing configuration need explicit review; a historical admission is insufficient for current access. **Action required:** djay reviews the final PR before merge. The user has separately reported joint custody and parent-grant review for the capped Sepolia bootstrap, as required by [the operations guide](../identity-governance-operations.md).

The hosted research workflow remains verified. The remaining qualification tasks are GitHub user authorization, dedicated operational roles and receipt deployment, agent identity/account publication, public permitted/rejected transactions and current qualified admission. Public operations require the specific approvals described below; no secret belongs in repository evidence.

## Work ownership and acceptance

| Owner | Paths and work | Acceptance |
| --- | --- | --- |
| sam / root | Portal current-admission helper/challenge page, GitHub setup, integration and deployment | Expired, superseded or withdrawn qualification cannot remain visibly unlocked; current evidence must be reverified |
| identity agent | `packages/identity`, API chain plan, bootstrap tooling | Exact reviewable Sepolia calldata; narrow issuer permission and isolated resolver; no broadcast |
| runtime agent | API chain-command receipt signing, focused tests and configuration docs | Explicit local-wallet or isolated-runtime selection; no implicit use of the hosted research server as a signer |
| experience agent | Participant flow/messages, dashboard refresh, browser regression | Reconnect wallet after provisioning, review independent approvals and refresh all requested checks |

Remote state was fetched: `sam` matched `origin/sam` at `0123b9c`, and `origin/main` was already integrated. PR #25 remains draft and unmerged; the earlier README review does not approve these changes. GitHub web OAuth settings are now configured and saved; the rotated secret is in the ignored root environment and hosting. API/runtime health is ready. Dedicated role/receipt settings still await the verified public bootstrap before rollout.

Validation, exact operational artifacts and remaining human actions will be recorded after the changes are checked.

## Verified implementation

The participant can reconnect the original operator wallet after provisioning, review the independent publication/policy approvals and refresh all requested checks. The receiving challenge now rechecks the recorded run against the current signed report, required outcomes, live chain observations and issuer consent status on every page load. Expired, withdrawn, superseded and unreadable evidence remains locked. Historical webhook decisions are retained as history.

Receipt signing explicitly selects `LEASH_RECEIPT_SIGNER=wallet|runtime`; configured research runtime credentials no longer select a signer implicitly. The complete CLI validates this selection before any earlier step can broadcast. Publication requires the deterministic request-specific resolver with verified provenance and exact text roles. A shared operational writer still controls every resolver explicitly assigned to it; this pilot is not separate tenant custody.

At the user's request, local configuration was consolidated into one ignored root `.env`. Existing Supabase service, portal and migration connections, GitHub settings, runtime secrets, organization/event configuration and encrypted wallet/signing-file references were preserved. Administrator credentials use explicit migration-only names. Five service templates were replaced by root `.env.example`, and launchers select only each service's variables. Legacy service files are rejected. Environment scoping prevents accidental propagation; same-user filesystem access is not a sandbox. No raw wallet key was added to the root file or hosting. Supabase password synchronization now updates only the root administrator connection and preserves its ACL and other settings.

Validation before the subsequent existing-installation OAuth and signing-runner changes:

- `pnpm test` with isolated loopback PostgreSQL: 12 environment tests and 366 application tests in 43 files passed.
- `pnpm typecheck`, `pnpm lint`, changed-code formatting and diff checks passed.
- Both frontend production builds passed through the scoped wrappers. The local Edge/API/PostgreSQL regression passed wallet reconnection, both typed approval signatures, refresh-all scope, invalid/missing challenge records, and superseded admission staying locked, plus mobile and outage states.
- The live GitHub App diagnostic passed from root `.env`: one selected repository, read-only permissions and actual README access. This is not proof of participant OAuth.
- Identity tests and a disposable Sepolia fork passed isolated resolver deployment, denial on unassigned/shared resolvers, publication/discovery and the allowed/rejected governed receipt flow. No public transaction was sent by these checks.
- The Supabase updater passed synthetic credential-encoding, unrelated-value preservation, wrong-administrator rejection and sanitized-error checks. No database password was changed by validation.

## Live completion work in progress

GitHub's production callback and OAuth-during-installation setting were saved and verified in the signed-in settings page. Web client ID/secret and canonical web origin were configured in Vercel; the user reported completing secret rotation, and the replacement was uploaded privately. An actual returning-user callback still needs validation after deployment. The existing-installation path is being added because reinstall/update redirects do not reliably supply the callback's required installation ID and authorization code. It uses explicit user authorization, signed state, PKCE, trusted request scope and an ephemeral user token that is revoked after verification; no API state schema change is intended.

The user reported that sam and djay reviewed [the custody/grant proposal](../../../packages/identity/bootstrap-review.md): eight proposed Sepolia transactions capped at 0.184363968 test ETH. This records the user's review report, not a GitHub approval or merge. The plan must be regenerated for the actual qualification request, with fresh nonce/fee/readback checks. Public writes are still absent at this point.

Next scope: prepare a strict, journaled bootstrap executor and a loopback operational signer that only accepts exact, short-lived capabilities for the actual request. Parent bootstrap and operational signing remain separate. No hosted API receives either wallet. The original request-specific consent and typed approvals remain mandatory. Record actual public receipts and receiver acceptance before marking sponsor qualification complete.

See the [hosted qualification walkthrough](../hosted-qualification-walkthrough.md) and [unsigned review artifact](../../../packages/identity/bootstrap-proposal.json). The committed artifact uses a preparation-only UUID and is not executable evidence for a real participant.

Baseline validation before public execution: 12 environment tests, 9 bootstrap tests and 382 application tests in 43 files passed; full type checking and lint passed. Both frontend builds and the local browser regression passed. The returning-installation OAuth path is implemented and locally verified; a hosted provider callback is still pending. Independent bootstrap review found and resolved replacement-receipt binding: completion now verifies the exact journaled hash and every mined transaction field, with regression tests.

The actual qualification request is `fe2ea02d-4336-4531-b0b9-5b1cab09c8e7`. Its private invitation and request-specific consent remain outside the repository. The user separately approved the exact consent statement for read-only `Samarth208P/Leash` qualification and result sharing until 3 January 2027. Consent will be submitted only after the hosted role/receipt configuration is ready. Publication and policy remain separate approvals.
