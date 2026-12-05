# Djay's backend integration guide

Owner of the next integration: **djay**, on `djay`. Backend owner: **sam**, on `sam`. Backend prerequisite: [PR #4](https://github.com/Samarth208P/Leash/pull/4), currently proposed for review. Check GitHub before assuming it is merged. This guide describes how to consume the implementation; it does not change the shared API.

**Please take note — significant change:** the backend now requires persistent storage, signed consent and versioned result verification. **Impact:** the starter frontend/runtime packages do not complete onboarding by themselves. **Action required:** follow the integration order below, implement real adapters and verify the full flow before claiming readiness.

## 1. Read and synchronize first

Read [contributing](../contributing.md), [the product](../IDEA.md), [partner acceptance](../PARTNER_REQUIREMENTS.md), [your plan](../djay.md) and [the backend handoff](handoffs/2026-12-04-sam-backend.md). Use [API v1](api-contract.md) for wire details and [chain integration](chain-integration.md) for publication, account policy and custody. Source types are authoritative:

| File | Why it matters |
| --- | --- |
| [shared schemas](../packages/shared/src/index.ts) | Request fields, check names/results, agent roles and signed payloads |
| [adapter interface](../apps/api/src/adapters.ts) | Actual callable signatures; the plan tables describe responsibilities |
| [runtime wiring](../apps/api/src/integrations.ts) | The single place to connect real Part 1 services to the API |
| [worker](../apps/api/src/worker.ts) | Provisioning order, retries, persisted observations and refresh behavior |
| [signing/verifier](../packages/identity/src/signing.ts) | Exact-byte signatures and receiver admission checks |
| [API integration tests](../apps/api/test/api.test.ts) | Examples of the supported flow and failure cases; adapters here are test doubles |

Before the backend PR is merged, review its diff and checks without treating it as the integration baseline. After the other human's review and merge, synchronize in your own checkout with a clean or intentionally committed worktree:

```sh
git fetch origin
git switch djay
git merge --ff-only origin/djay
git merge origin/main
```

If these report divergence/conflicts, inspect both changes and resolve deliberately. Preserve local work; do not force-push, reset or blindly choose one side. Do not check out `sam` to implement Part 1. If pre-merge integration is necessary, first document that dependency and merge order in the PR per the contribution guide.

## 2. Start the real backend locally

Prerequisites: Node 22.16+ within Node 22, pnpm 11.9.0, PostgreSQL 17 (native or Compose); Foundry v1.10.1 for contract tests. Full setup: [local setup](local-setup.md) and [API README](../apps/api/README.md).

```sh
pnpm install --frozen-lockfile
pnpm db:up
pnpm build
```

Generate a persistent result-signing key **outside this repository** using `pnpm --filter @leash/api keygen <private-file-path>`. Its parent directory must exist. Save the separate setup secret printed once. If root `.env` does not already exist, copy the root `.env.example` there; fill `LEASH_SIGNING_KEY_FILE` and `LEASH_SETUP_SECRET`, and verify `DATABASE_URL`/origin/port. Preserve existing environment files. Never share the generated private values in the PR.

From the root, run:

```sh
pnpm --filter @leash/api db:migrate
pnpm --filter @leash/api organization:create "Local integration organizer"
pnpm --filter @leash/api start
```

The organization command creates an organization and prints its API key once; repeat only when you intend another organization. Store the key in your server's private configuration. The package scripts load only scoped settings from root `.env`; the API does not auto-migrate. Migrations require explicit `LEASH_MIGRATION_DATABASE_URL` and `LEASH_MIGRATION_DATABASE_SCHEMA`, separate from the service SQL role. For watch mode use `pnpm dev:api`. See [current local setup](local-setup.md) for precedence and isolation.

Expected baseline: `/health` reports process liveness and `/ready` checks database/migration readiness and configured integrations. The [managed runtime](../packages/agent/README.md) and participant verifiers are implemented, but configuration flags are not end-to-end evidence. Run the real participant flow and the [qualification walkthrough](hosted-qualification-walkthrough.md); do not copy successful test doubles into the running app.

This PowerShell 7 example creates one local request without requiring chain configuration. Keep the key/token values private and reuse the same body/key if retrying this POST:

```powershell
$apiOrigin = 'http://127.0.0.1:3002'
$orgKey = Read-Host 'Local organization API key' -MaskInput
$createKey = [guid]::NewGuid().ToString()
$requestBody = @{
  reference = 'local-integration-1'
  action = 'provision'
  checks = @('operator_consent', 'runtime', 'sample_task')
  resource_scope = @{ repo = 'Samarth208P/Leash'; permissions = @('contents:read') }
  deadline = [DateTime]::UtcNow.AddHours(1).ToString('o')
} | ConvertTo-Json -Depth 5
$created = Invoke-RestMethod -Method Post -Uri "$apiOrigin/v1/agent-requests" `
  -Headers @{ Authorization = "Bearer $orgKey"; 'Idempotency-Key' = $createKey } `
  -ContentType 'application/json' -Body $requestBody
$created.request_id
```

The result includes a one-hour-or-deadline `setup_url` capability. It points at the API's participant JSON route, not an already-built page. Your organizer server should map that capability into your participant UI route and forward to the configured API origin. Validate the returned origin before extracting/forwarding the token; never follow a user-supplied upstream URL. Keep the API's configured audience unchanged when signing its challenge text.

## 3. Implement services, then wire adapters

Build in `packages/operator`, `packages/github` and `packages/agent`; add only the composition layer to `apps/api/src/integrations.ts`. Those packages currently export no product functions. The adapter receives `{ requestId, organizationId, operationId, input, signal }`, plus the fields below. Persist any service state you need by request/organization; the API does not hand an authenticated browser session to the adapter.

| Adapter | Extra input / return | Djay's implementation obligation |
| --- | --- | --- |
| `verifyConsent` | `statement`, `signature` → `CheckOutcome` | Verify the exact issued statement using a real authenticated operator/signature binding. Persist who consented, request/scope, evidence and revocation/expiry. A checkbox or possession of the setup link is insufficient. |
| `githubInstalled` | `installationId`, `state` → `CheckOutcome` | Validate one-use server-issued installation state against operator/request; confirm the installation covers the approved repository with read-only access. Persist the binding. The API does not issue this OAuth/install state; implement that Part 1 server flow. |
| `provisionAgent` | context → `AgentRecord` | Reconcile by request/operation ID, start/reuse one bounded runtime and return its actual endpoint/public signing key, mode and role-labeled addresses. Private keys never enter the returned record. |
| `check` | `name`, `agent` (possibly null) → `CheckOutcome` | Dispatch each requested check to its real verifier. Refresh must observe current state, not replay a previous success or create another resource. |
| `verifyAgentEndpoint` | `endpoint`, `challengeId`, `signature` → boolean | Prove the declared endpoint itself serves this request's proof. The API already verifies the Ed25519 signature; an HTTP 200 alone is insufficient. Use protected/pinned public egress, bounded response size/time and no redirects. Agree the agent proof endpoint protocol before implementing both ends. |

Use the exported `Adapters` type for the final wiring (`satisfies Adapters` or an explicit annotation). Do not invent function exports that the Part 1 packages do not implement yet. Keep runtime services injectable for tests; production imports must point to real implementations.

Before importing these packages into the compiled API, update their package exports for compiled Node ESM: `packages/agent`, `packages/github` and `packages/operator` currently point their default export at `src/index.ts`. They already emit `dist` and declarations, but the production entry must resolve `dist/index.js`/`dist/index.d.ts`; use `.js` relative imports and verify the actual Node entrypoint. A working `tsx` dev server alone does not prove compiled deployment works. The API already declares these workspace dependencies; add any new service dependencies to the owning package and update the lockfile deliberately.

`getRepoToken` is a Part 1 server/tool responsibility, not an existing public API route. Keep installation credentials and short-lived repository tokens inside the trusted GitHub/tool service. Never put them in the model context, browser, `AgentRecord`, check evidence or logs. Provisioning must enforce CPU/memory/time/tool limits and use a verified no-charge model/runtime arrangement; no paid fallback is available.

The `check` dispatcher needs these cases:

| Check | Positive result | Service/evidence |
| --- | --- | --- |
| `operator_consent` | `verified` | Fresh verification of the persisted request-specific consent and current revocation/expiry |
| `team_membership` | `verified` | Authenticated operator compared with this organizer's roster, with roster/version reference |
| `github_access` | `verified` | Current installation/repository permissions; fetch scoped short-lived tokens at tool time |
| `agent_control` | `verified` | Fresh key/endpoint control observation; initial connected-agent proof uses participant routes |
| `agent_wallet_control` | `verified` | Actual control evidence for the agent wallet, distinct from operator/payment proofs |
| `runtime` | `reachable` | Current endpoint/container observation and latency |
| `sample_task` | `passed` | Actual `repo-summary-v1` execution and versioned rubric evidence |
| `ens_binding`, `ens_resolution` | `verified` | Sam's `verifyIdentity` chain readback, separately mapped to each outcome |
| `account_policy` | `verified` | Sam's `readAccountPolicy` current permission evidence |

`proof_of_personhood` cannot be requested in this pilot; the API supplies `not_requested`. For other missing dependencies use `unavailable` with a safe reason; actual negative observations use the relevant failure result. Successful outcomes require `method`, `observed_at` and nonempty `evidence`. Use real timestamps, optional valid expiry, safe evidence IDs/links and at most 8 KiB per outcome. Do not include credentials, private reports, provider exception messages or invented transaction hashes.

Every provider operation is bounded to 15 seconds. Honor `signal` and bound subprocesses/network calls; timing out does not undo an external side effect. Provision operation IDs are `<requestId>:provision`; check IDs are `<runId>:<checkName>`. Persist/reconcile by those IDs before writing externally. A new refresh gets a new run ID and fresh observations; a retry of the same run reuses its operation ID.

Docker creation, model startup and chain confirmation may exceed the adapter timeout. Design a durable service operation that can reconcile progress on retry, or coordinate an explicit worker scheduling change with sam. Returning `pending` from an adapter is rejected by the current outcome validator; do not assume it automatically schedules a later check. Never reuse an old timestamp while claiming a fresh observation.

## 4. Connect the participant and organizer flow

Keep organization credentials and all `@leash/identity` signing/verification imports on the server. That package uses Node crypto; it is not a client component module. Frontend requests should go through authenticated same-origin server routes. The API has no permissive CORS or trusted-proxy configuration. Authenticate the organizer session and choose its organization key server-side; do not accept an arbitrary organization key/ID from the browser as authorization.

Implement this sequence, using [API v1](api-contract.md) for exact bodies/status codes:

1. **Organizer create:** send the schema-validated request and one stable `Idempotency-Key` per creation intent. Preserve the key/body on retries. Store the returned request ID and participant-link mapping server-side. A changed intent needs a new key.
2. **Participant load:** retrieve `GET /participant/{token}` through the server. Show repository, checks, deadline, exact `consent_statement` and `remaining` actions. Capability URLs must not appear in analytics, access logs or referrers.
3. **Consent/install:** submit the signed exact statement; complete the real GitHub install/state flow when requested. A 200 response still requires inspecting `check.result`. Failed consent/install verification must remain visible as an action to resolve.
4. **Wallet proof:** request a challenge, sign its unmodified message with the intended EOA, then POST its ID/signature once. A failed attempt consumes it; request another challenge. Only the `agent_wallet` role satisfies `agent_wallet_control`. An operator or payment address must not satisfy it. Smart-account permission verification is separate.
5. **Start and observe:** processing begins automatically when required participant checks verify; there is no start endpoint. Poll organizer detail with bounded backoff, respecting quotas/429. Render every check with its own observation time, expiry and evidence. `completed` does not replace verification of the receiver's required checks; `action_required` exposes `failed_steps`.
6. **Refresh:** send an originally requested subset with a new run's idempotency key. Reuse that key/body for retries. Show selected checks as `pending`; preserve the older timestamps of unselected checks. Do not expand requested scope, create resources or rerun registration/configuration.

Initial blockers are consent and, when requested, GitHub access, agent-wallet proof and connected-agent proof. For `provision`, agent-control verification happens in the worker after the agent exists. Participant mutations close once processing begins. Expired setup links currently require a new request, and interactive refresh cannot reopen the old participant flow; return unavailable until a real fresh verifier or jointly reviewed renewal flow exists.

Build one real provisioned-agent path first. Existing-agent support then uses `action: connect_existing`, `existing_agent.mode: connected`, an HTTPS endpoint/Ed25519 public key, and requested `agent_control`; use `/agent-challenge` and `/agent-verify` with the endpoint adapter. Supplied registry/account fields are declarations until their independent checks verify.

## 5. Verify results and receive webhooks

Put receiver logic in `apps/sample-portal` server routes. Store the expected organization/request mapping and required checks independently of the incoming payload. Fetch JWKS from your configured trusted Leash origin, never from a URL/key supplied by a result. Bound and validate received bodies before interpreting them.

For direct results, call `verifyResult(envelope, trustedJwks, { organizationId, requestId, requiredChecks, maxAgeMs })`. The helper checks signature, schema, audience, expiry, consent and required checks; default observation age is five minutes. Handle verification failure without granting access. Do not reconstruct the JSON to verify its signature.

For webhook delivery:

1. Verify the outer envelope with `verifyEnvelope`, then runtime-validate its delivery payload. TypeScript's `DeliveryPayload` type argument does not perform runtime validation.
2. Match its signed organization/request against your persisted mapping. Verify the nested `result` with `verifyResult` using your own expected IDs/check policy. Confirm outer IDs match the nested verified IDs. The header alone is not authoritative for `delivery_id`.
3. Before granting/updating admission, reconcile with current organizer detail and compare `latest_run_id`. The verifier only checks run consistency within its signed payload; an older correctly signed result can arrive after a newer refresh. Deduplicating delivery IDs alone does not prevent an old success from overwriting a newer failure. Do not admit while a newer run is pending; refresh/read current evidence according to your freshness policy.
4. Atomically record the verified delivery ID and receiver decision in the portal's durable store. Identical verified redelivery should acknowledge without duplicating effects. Return 2xx only once delivery handling is durable; return a retryable server error for temporary persistence failure. An authentic failed-check report is a handled delivery even when admission is denied.

Receiver storage, body schemas and routes above are work for djay; they are not implemented by importing the helper. Leash retries the same signed bytes/ID up to eight attempts. Redirects are terminal; use the final HTTPS URL directly. Localhost/private webhook URLs are intentionally blocked. For purely local development omit `webhook_url` and verify polled results; test actual delivery with an approved public HTTPS receiver when available. Do not weaken egress rules to make a localhost demo appear complete.

## 6. Coordinate chain integration with sam

The `onleash.eth` parent/resolver/subregistry are deployed on Sepolia and read-only discovery is wired when `LEASH_SEPOLIA_RPC_URL` is set. Follow [your fresh-PC guide](djay-local-setup.md) and run `pnpm chain:check`; no wallet key is needed. Agent registration, ERC-8004 binding, approved account provisioning and live Bloxchain evidence remain pending. Local Bloxchain tests are evidence of local enforcement only. Compose your real Part 1 checks with the existing discovery adapter; do not replace it with mocks or assume discovery verifies agent control.

Agree these items before invoking chain writes:

- Separate persisted operator approval for the exact public metadata and account-policy digests. Ordinary onboarding consent explicitly excludes these approvals. Approval capture/storage/routes are not implemented yet; coordinate this extension with sam.
- Verified registry/parent/resolver addresses, ownership/lifetime, official factory/network manifest and faucet-only budget. Read [custody/recovery requirements](chain-integration.md) before assigning operator, executor, broadcaster and recovery addresses.
- One durable transaction journal/nonce allocator per dedicated sender and an approved signer injection. Persist approved configuration/resources so retries reuse the same name, agent and account.
- Where immutable provisioning results are composed: `provisionAgent` returns the full `AgentRecord` to store. The `check` adapter returns only `CheckOutcome` and cannot persist an updated agent record. Compose approved identity/account provisioning before returning the final record, or agree a staged persistence/worker extension with sam. Do not silently mutate the passed record and assume it is stored.
- A cancellation/reconciliation plan for confirmation longer than 15 seconds. Refresh calls read-only `verifyIdentity`/`readAccountPolicy`, never registration or policy mutation helpers.

The portal must resolve ENS to discover the actual endpoint, inspect separate identity/account evidence, and exercise the receipt tool through the governed account. Record genuine mined permitted/rejected action evidence, then the hosted demo/video and submitted feedback form. Follow partner G0–G3; do not mark them complete from mocks or local EVM tests.

## 7. Validate and hand back

Run the existing checks before and after integrating. In PowerShell, set `TEST_DATABASE_URL` to your expendable local database before the test commands; database tests otherwise skip. `test:smoke` needs database-creation permission and a preceding build.

```sh
pnpm check
pnpm test
pnpm build
pnpm test:smoke
pnpm --filter @leash/contracts test
```

Baseline implementation evidence: 48 JavaScript tests and 11 Solidity tests (including 256 fuzz cases); [backend handoff](handoffs/2026-12-04-sam-backend.md) and [PR checks](https://github.com/Samarth208P/Leash/pull/4/checks) record actual validation. Add meaningful integration coverage for your new services; preserve existing tests. Provider doubles belong in tests only. Frontend changes also require a real browser walkthrough.

Acceptance before marking the integration ready:

- [ ] A real operator completes one request, provisions one bounded runtime and produces genuine runtime/sample-task evidence.
- [ ] A second organization cannot read/list/refresh the first one's request; browser bundles/logs contain no organization key or setup token.
- [ ] Duplicate creation, server restart and interrupted provider calls reuse resources; refresh does not create another agent/name/account.
- [ ] Declined/revoked consent, removed GitHub permission, wrong/expired/replayed proof and provider outage show the correct failed/unavailable/action state.
- [ ] Portal rejects tampered, wrong-audience, expired/stale and superseded results; duplicate/out-of-order webhooks cannot duplicate or reverse admission incorrectly.
- [ ] All requested adapter cases have real implementations or explicit unavailable outcomes. Chain/UI limitations remain visible until actual evidence exists.
- [ ] The compiled API starts with real Part 1 imports; all three package exports resolve built ESM, and secrets remain server-side.
- [ ] GitHub CI passes on the final `djay` PR head; real-service/browser/network evidence is linked separately from automated test doubles.

Open/update one focused `djay` → `main` PR after local review/commit/push. Include setup/config names, exact validation, real versus simulated evidence, remaining gaps and owner, significant-change notice when applicable, and a dated handoff. Ask sam to review the final head; do not merge/deploy by assumption. Keep zero real-money spend and both persistent branches intact.

## Troubleshooting

| Symptom | Check/action |
| --- | --- |
| Startup fails / `/ready` is 503 | Confirm environment loading, database reachability and explicit migration; no memory-storage fallback exists. |
| 401 on `/v1` | Use the server-held key printed by organization creation; verify the organization is enabled. |
| 404 on participant route | Token is invalid/expired, deadline passed or organization disabled. Existing capability expiry cannot be extended by replaying creation. |
| 409 | Inspect error code: changed idempotent input, active run, closed participant action or consumed/replaced challenge; do not blindly mint new resources. |
| 429 | Respect `Retry-After`/backoff. Defaults are 60 operations/minute/organization, 30/minute/participant request and 120/minute/IP. |
| Consent/install 503 | Required real adapter is absent; completing the UI alone cannot satisfy it. |
| All checks look good but admission fails | Inspect timestamps, consent freshness, requested checks, audience and latest run; never disable verification to proceed. |
| Delivery never arrives | Inspect durable outbox state and final public HTTPS/DNS target; expired retries and redirects become terminal. |
| Package import fails in Node/client build | Build workspace packages first; keep identity helpers on Node server, use compiled `.js` imports, avoid browser bundling of secrets/Node crypto. |
