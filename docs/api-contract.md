# Backend API v1

Owner: sam; consumers: djay. Proposed in [PR #4](https://github.com/Samarth208P/Leash/pull/4). Runtime schemas in `packages/shared/src/index.ts` are authoritative. The server binds loopback by default and requires persistent PostgreSQL and signing configuration. This API does not yet have real Part 1 adapters.

## Organizations and requests

Send `Authorization: Bearer <organization-key>` for all `/v1` routes. Each query is organization-scoped; a foreign ID or pagination cursor returns 404. Missing/invalid/disabled credentials return 401. Keys are generated locally by the admin CLI and hashed in storage. A shared PostgreSQL quota allows 60 authenticated operations/minute/organization; an additional process-local IP limit is 120/minute. 429 includes `Retry-After`. Trusted-proxy behavior must be explicitly designed before changing it.

`POST /v1/agent-requests` requires `Idempotency-Key` (8–128 ASCII letters/digits/`_.:-`). Reusing it with the same parsed input returns the same request and setup link; changed input returns 409. Keys are scoped to the organization. Example body:

```json
{
  "reference": "hackathon-team-7",
  "action": "provision",
  "checks": ["operator_consent", "github_access", "agent_wallet_control", "runtime", "sample_task", "ens_binding", "ens_resolution", "account_policy"],
  "resource_scope": { "repo": "organization/public-demo", "permissions": ["contents:read"] },
  "deadline": "REPLACE_WITH_FUTURE_ISO_8601_TIME",
  "webhook_url": "https://organizer.example/leash"
}
```

Deadline must be within 30 days. `template` defaults to `github-research-v1`; `test_id` defaults to `repo-summary-v1`. Unknown fields, duplicate/unknown checks, omitted consent and proof-of-personhood requests fail validation. `connect_existing` requires an `existing_agent` with `mode: connected`, HTTPS endpoint and an Ed25519 PEM public key, plus the `agent_control` check. Connected fields are declarations, not verification evidence.

Creation returns 201 only for the call that inserts the request; replays, including concurrent retries, return 200. Both return the `RequestView`, `setup_url`, and `setup_expires_at`. The setup capability expires after one hour or the deadline, whichever comes first. Only its hash is stored. A persistent setup secret reproduces the same capability for creation retries. Detail/list responses do not disclose setup tokens. Expired links currently require a new request; automatic link reissue is deferred.

`GET /v1/agent-requests?limit=25&before=<request-id>` returns `items` and `next_cursor`. The cursor is scoped to the organization. Limit is 1–100. `GET /v1/agent-requests/{id}` returns the latest view and `signed_result` when a finished run exists. Each view contains every check: omitted checks are `not_requested`. `failed_steps` names failed checks or `provision_agent`. Processing states are `participant_action_required`, `provisioning`, `completed`, `action_required`. Admission is the receiver's decision based on individual current outcomes.

`POST /v1/agent-requests/{id}/refresh` requires a new `Idempotency-Key` and `{ "checks": ["runtime"] }`. Returns 202 with `request_id` and `run_id`. Repeating the key resumes that run; different content is 409. Only originally requested checks may be refreshed, one run may be active at a time, and expired requests cannot start new runs. Selected checks immediately become `pending`, hiding their earlier success until a new observation exists. Other observations retain their original timestamps. Resource creation remains keyed by request, never by refresh run.

## Participant capabilities

`GET /participant/{setupToken}` returns request scope, exact `consent_statement`, state and `remaining` actions. The statement includes organization/request, input digest, repository, checks and deadline. It does not authorize publication or transactions. Expired/unknown capabilities return the same 404. Token requests share a persisted limit of 30/minute/request. Bodies are capped at 32 KiB. Do not put capability URLs in access logs, analytics or referrers; responses use `no-store`/`no-referrer`.

| POST suffix | JSON body | Behavior |
| --- | --- | --- |
| `/consent` | `statement`, `signature`, `operator` (address) | Exact issued statement required. The API recovers the EIP-191 signer and requires it to equal the declared `operator` (any signature recovers *some* address, so the declared address is what binds it to the participant's wallet), stores the consent until the request deadline and returns `eip191_operator_signature` evidence (operator address, statement SHA-256). Refreshes rebuild the statement and verify the stored signature again; revoked or expired consent fails. Missing adapter: 503. |
| `/github-installed` | positive `installation_id`, opaque `state` | `state` is the web server's HMAC-signed *verified* state: it binds the request, the one-time nonce, the installation and the GitHub user the web server confirmed through OAuth. The API checks signature, expiry, request and installation, consumes the nonce (a replay fails), then requires an active installation on the repository owner with only Contents/Metadata read and a one-repository token that can read the repository. An installation ID alone is not accepted as proof. Missing GitHub configuration: 503. |
| `/wallet-challenge` | `address`, `role` | Issues one-use EIP-191 challenge for Sepolia. New challenge invalidates prior challenge of this kind. |
| `/wallet-verify` | `challenge_id`, `signature` | Atomically consumes the nonce before verification, including invalid attempts. Only `agent_wallet` satisfies `agent_wallet_control`; operator/payment proofs remain separate. |
| `/agent-challenge` | `{}` | Uses the existing agent's declared Ed25519 public key and endpoint. |
| `/agent-verify` | `challenge_id`, base64url `signature` | Requires both cryptographic verification and a configured endpoint verifier; missing endpoint verifier is `unavailable`. |

Challenges bind request, audience, chain, role, subject, endpoint and random nonce. They expire after five minutes. A successful control observation is valid for at most one hour. The API persists challenge use, wallet role and check outcomes; races cannot replace a newer challenge's result. Once initial processing starts, participant mutations close. Refreshing an interactive check requires an integration that can perform a fresh check; an old signature is never silently reissued as a fresh observation.

## Adapters and durable execution

Storage for these routes is migration `0002_participant_services.sql`: `consent_records`, `github_install_nonces` and `github_installations`. Installation tokens are never stored; they are minted per use and kept out of outcomes and logs.

`apps/api/src/adapters.ts` defines the integration boundary. `src/integrations.ts` is the one runtime wiring point. `provisionAgent` receives a stable `requestId:provision` operation ID. Check operations receive `runId:checkName`. Adapters must be idempotent/reconcilable, honor the abort signal, bound output and omit credentials/private logs. Successful outcomes need a matching check-specific result, method, observation time and evidence. Errors become explicit unavailable outcomes; independent checks remain visible. Fresh consent failures prevent later checks from using the old consent snapshot.

A consent verifier error, timeout or missing adapter makes that run's consent unavailable and blocks its remaining checks, including after worker recovery. It does not overwrite the last stored consent decision. A new refresh with `operator_consent` can retry while the stored consent is still verified and unexpired. Only verified or failed consent observations replace that decision; actual revocation and expiry still block later runs. Signed results keep the unavailable outcome until a fresh observation replaces it. This fix does not automatically restore requests whose stored consent was already overwritten by an older server.

Workers claim PostgreSQL jobs using `SKIP LOCKED`, a 60-second lease and random fencing token. Completed steps/outcomes survive reconnects. Each provider call is bounded to 15 seconds; SQL writes verify the lease. Expired leases are reclaimed; abandoned runs are limited to five attempts before remaining checks become unavailable. Provisioning after an external write but before the local commit requires the provider to reconcile by operation ID. On-chain helpers use a separate signed-transaction journal for this reason.

Result completion and webhook creation commit together. No in-memory-only queue is used. Operators should inspect dead outbox entries and failed steps; a queue dashboard/metrics endpoint, backup policy and retention scheduler remain follow-up work before a large deployment.

## Signatures and webhooks

`GET /.well-known/leash-keys` returns an Ed25519 JWKS. The result envelope is `{version:"1", algorithm:"Ed25519", key_id, payload, signature}`. `payload` is base64url UTF-8 JSON. The signed bytes are exactly `leash.v1.Ed25519.<key_id>.<payload>`; signature is base64url. Key IDs are SHA-256 fingerprints of DER SPKI. Verification must not reconstruct/reorder JSON.

Result payload includes request/organization/reference, agent, every check and timestamp, `run_id`, `latest_run_id`, `issued_at`, `expires_at`, state and `failed_steps`. Result lifetime is at most one hour, capped by the request deadline and observation expiries. A signature is historical evidence, not continuing authorization. `verifyResult` checks trusted JWKS, expected organization/request, expiry, observation age (five-minute default), consent and the receiver's required checks. Receivers decide their freshness threshold and must not accept `unavailable` as success.

Webhooks POST another signed envelope whose payload contains `delivery_id`, `request_id`, `organization_id`, `created_at` and the signed `result`. `Leash-Delivery-Id` repeats the signed delivery ID; trust the signed value. Verify both envelopes, compare audience/request and deduplicate delivery IDs in the receiver's database. A 2xx acknowledges delivery. Network failures, 408/425/429/5xx retry up to eight total attempts with exponential backoff and jitter; other statuses, including redirects, are terminal. Every retry sends identical bytes and the same delivery ID. A crash after send and before acknowledgement may deliver twice.

Webhook delivery allows public HTTPS hostnames on port 443 only. Every DNS address must be globally routable; the selected address is pinned to the TLS connection with the original SNI/Host. Redirects, private/link-local/loopback/mapped addresses and response-body buffering are disabled. DNS and connection timeouts are bounded. Service deployments should additionally enforce an egress firewall.
