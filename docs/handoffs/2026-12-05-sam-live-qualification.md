# Completing live qualification

Owner: sam. Branch: `sam`. Status: in_progress. PR: https://github.com/Samarth208P/Leash/pull/25

**Please take note — critical change:** this follow-up tightens signer selection, ENS resolver isolation and current portal admission. **Impact:** public publication plans and local signing configuration need explicit review; a historical admission is insufficient for current access. **Action required:** djay reviews the final PR before merge. The user has separately reported joint custody and parent-grant review for the capped Sepolia bootstrap, as required by [the operations guide](../identity-governance-operations.md).

The hosted research workflow remains verified. The operational roles, receipt and request resolver are now deployed and verified. The remaining qualification tasks are GitHub user authorization, wallet proof, agent identity/account publication, public permitted/rejected transactions and current qualified admission. Public operations require the specific approvals described below; no secret belongs in repository evidence.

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

The user reported that sam and djay reviewed [the custody/grant proposal](../../packages/identity/bootstrap-review.md): eight proposed Sepolia transactions capped at 0.184363968 test ETH. This records the user's review report, not a GitHub approval or merge. The plan must be regenerated for the actual qualification request, with fresh nonce/fee/readback checks. Public writes are still absent at this point.

Next scope: prepare a strict, journaled bootstrap executor and a loopback operational signer that only accepts exact, short-lived capabilities for the actual request. Parent bootstrap and operational signing remain separate. No hosted API receives either wallet. The original request-specific consent and typed approvals remain mandatory. Record actual public receipts and receiver acceptance before marking sponsor qualification complete.

See the [hosted qualification walkthrough](../hosted-qualification-walkthrough.md) and [unsigned review artifact](../../packages/identity/bootstrap-proposal.json). The committed artifact uses a preparation-only UUID and is not executable evidence for a real participant.

Baseline validation before public execution: 12 environment tests, 9 bootstrap tests and 382 application tests in 43 files passed; full type checking and lint passed. Both frontend builds and the local browser regression passed. The returning-installation OAuth path is implemented and locally verified; a hosted provider callback is still pending. Independent bootstrap review found and resolved replacement-receipt binding: completion now verifies the exact journaled hash and every mined transaction field, with regression tests.

The actual qualification request is `fe2ea02d-4336-4531-b0b9-5b1cab09c8e7`. Its private invitation and request-specific consent remain outside the repository. The user separately approved the exact consent statement for read-only `Samarth208P/Leash` qualification and result sharing until 3 January 2027. Consent will be submitted only after the hosted role/receipt configuration is ready. Publication and policy remain separate approvals.

## Verified public bootstrap

All eight reviewed transactions were mined successfully with exact signed-byte/receipt binding and two confirmations, at Sepolia blocks 12276660–12276674. [Public evidence](../deployments/onleash-operations-live.json) records every transaction hash, block, role, verified receipt runtime hash and fee. The receipt is `0xFc72673D3D78BD929FccBAF3d6A32BC07D98303A`; the request-specific resolver is `0xA27e787B3c4F87E0CaE014F51f2E11fb75f58477`. Issuer root roles equal `1`; the isolated resolver provenance and text roles were read back as verified. No text grant was made on the parent's shared resolver.

The parent funded 0.174 test ETH in reserves. Actual fees were 0.000003889404827967 test ETH; total outflow was 0.174003889404827967, below the reviewed maximum 0.184363968. These are faucet-only Sepolia amounts. The parent signing process exited after the journaled sequence. No operational wallet bridge or per-agent publication/policy transaction has run.

Fresh deployment preflight passed every configuration/infrastructure observation at block 12276676. This is infrastructure evidence, not agent identity, account policy, a qualified research receipt or admission. The original proposal remains an immutable preparation artifact; the new live evidence file is the observed deployment record.

The operational wallet bridge passed 13 focused tests and independent review. It requires exact short-lived transaction/typed-data capabilities, persists fee/nonce reservations before key use, locks each signer across sessions and excludes the parent. Its default capture mode reads no keys. The PowerShell wrapper was syntax-checked; its real DPAPI-to-signing path remains unexercised.

## Hosted rollout and resume point

The web, API/runtime/worker and portal production deployments are READY:

- Web: `dpl_G9ayyyHtfekaKRtHCfdtQ1mNJPoc` at https://onleash-pearl.vercel.app.
- API/runtime: `dpl_3ZgGqo6DoM1irfK9QfXHnaAaAmU8` at https://onleash-api.vercel.app; the worker has one ready/live instance in bom1 with the same deployment and scoped environment launcher.
- Portal: `dpl_34HZwv3Qiggx2QLfQVBCZjshy2JK` at https://onleash-portal.vercel.app.

Canonical web/portal pages, API health/readiness, runtime health and the actual request's agent card responded successfully. The deployed API has the reviewed public issuer/writer/executor/broadcaster/recovery/receipt addresses; the receiver has the same verified receipt. No wallet key or administrator SQL connection was uploaded.

The user's exact request consent was signed with the reviewed operator and verified by the live API at `2026-12-05T15:22:48.060Z`, expiring `2027-01-03T15:06:12.287Z`. This used a local in-memory signer, not a browser-extension wallet. It approves read-only repository qualification and sharing check results only. No publication, account-policy or diagnostic signature follows from that consent.

The native browser reported that the user stopped Computer Use with the physical Escape key. No further browser actions were taken. Actual GitHub user authorization and executor wallet proof remain pending; no agent has been provisioned for this request yet. The private invitation expires `2026-12-05T16:07:38.951Z` (21:37 IST). Resume this same request before expiry; do not create duplicates or bypass capability expiry. Private continuation files and the signed bootstrap journal are outside Git. Preserve them, and inspect existing state before retrying any operation.

The negative-evidence helper is implemented separately and passed two unit tests and a full disposable fork, including revocation during broadcaster signing preventing any send. It requires an exact Bloxchain whitelist error before broadcast and at the mined block, exact transaction binding and the existing allowed receipt. It has not run publicly. A separately reviewed diagnostic permits at most 0.016 test ETH of gas and zero value; no negative-test authority has been granted yet.

Next owner: sam resumes the real GitHub authorization and wallet proof, then obtains the two exact publication/policy approvals before operational signing, refreshes all eight checks and verifies current portal admission. Djay reviews the final PR head before merge. Free-tier availability, independent production custody, monitoring/recovery drills and enterprise service guarantees remain outside the evidence established here.

Final tooling review resolved two additional edge cases: the diagnostic now rechecks live policy/receipt authority and its deadline immediately before broadcast, and the Windows signer wrapper selects one Node executable and safely handles failed process startup. The real harmless Node-version/failed-start smoke passed with the cleared child environment. The final negative-test fork proved that revocation during signing sends no diagnostic transaction. The operational bridge itself remains unstarted.
