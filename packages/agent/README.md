# @leash/agent

The managed research agent reads one approved public GitHub repository. Each request has a reproducible HTTPS endpoint and a distinct Ed25519 identity. It supports the synchronous [A2A 0.3 JSON-RPC message/send method](https://a2a-protocol.org/v0.3.0/specification/). It does not execute repository code, use model APIs, hold personal wallet keys, or support private repositories.

## Run

From the workspace root run `pnpm --filter @leash/agent build`, set the following environment variables for the runtime process, then run `pnpm --filter @leash/agent start`.

| Setting | Purpose |
| --- | --- |
| `LEASH_RUNTIME_URL` | Public HTTPS origin, with no path or trailing slash. Configure the same value on the API worker. Isolated transport tests can use HTTP loopback. Published agent records require HTTPS. |
| `LEASH_RUNTIME_SECRET` | Random worker-to-runtime authorization secret of at least 32 characters. Configure the same secret on the worker. |
| `LEASH_AGENT_SEED` | Separate persistent random signing secret of at least 32 characters, held only by the runtime. Replacing this value changes every agent public key. |
| `HOST`, `PORT` | Listener settings. Defaults are `127.0.0.1` and `3003`. Terminate TLS in front of the listener for public deployment. |

Generate each independent secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` in a private terminal. Keep both secrets out of public cards and results.

## Request and evidence

The public card at `/agents/<request-id>/.well-known/agent-card.json` describes the protocol and verification key. The endpoint at `/agents/<request-id>` accepts a bearer credential bound to the request ID, operation, repository, commit, expiration and nonce. A card alone does not establish enrollment. Provisioning checks current wallet consent. When governance is requested, configure `LEASH_SEPOLIA_RPC_URL`, `LEASH_EXECUTOR_ADDRESS`, `LEASH_BROADCASTER_ADDRESS` and `LEASH_RECOVERY_ADDRESS` on the API worker. The proposed account address comes from the factory prediction for the request and consenting operator. Participant approvals and chain readback govern whether the account has been configured.

For `repo-summary-v1` the worker rechecks the request's GitHub App access, obtains the repository HEAD commit, and authorizes that revision. The agent reads the public README through the [GitHub REST API](https://docs.github.com/en/rest/repos/contents#get-a-repository-readme), extracts the first Markdown heading and introductory prose, hashes the README and signs the result. The worker verifies the signature and independently rereads the revision before reporting a pass. The result digest binds the request, repository, commit and findings and remains stable across fresh challenges. A missing heading or introductory prose fails the rubric. Provider errors, quotas and unsupported private sources leave qualification unavailable.

Reads are capped at 128 KiB of README data. The service limits incoming jobs to 8 KiB, eight concurrent requests and an eight-second upstream timeout. An in-memory nonce cache rejects duplicate short-lived authorizations within each running instance. Worker retries sign a fresh nonce. The only external effect of replay after restarting an instance is another public GitHub read. Exhausting the free quota stops the operation.

Run `pnpm exec vitest run packages/agent/test apps/api/test/runtime.test.ts` for the signed transport, bounds and qualification tests.

## Optional restricted receipt signer

Set `LEASH_RUNTIME_EXECUTOR_SEED` (independent random secret, at least 32 characters), `LEASH_RECEIPT_ADDRESS` and positive `LEASH_MAX_FEE_WEI` together in the runtime only. The API needs only the existing runtime job secret and origin. Cards publish `leash_executor_address`, derived separately for each request. Seed compromise affects all derived executors; a per-request key compromise affects that request. Back up the seed privately to preserve addresses across restarts.

The `sign-receipt` data operation uses a separate HMAC domain over the entire canonical request. It accepts the recent Ed25519 research proof and unsigned Bloxchain meta-transaction, never caller-defined EIP-712 types. It checks Sepolia, request/result hashes, configured receipt, zero value/payment, exact selector/calldata, derived executor, handler/account binding, fee cap, short deadline and SDK-generated message hash. It refuses other operations. The executor holds no gas; the existing journaled broadcaster relays. No automatic broadcast is added. CLI `chain receipt` uses this operation when runtime settings exist and continues to require current stored participant approvals.

Runtime transport nonce protection is per instance; after restart, an otherwise still-valid signing request can be replayed. Bloxchain's on-chain signer nonce and the journal prevent duplicate execution. Expired research proofs (older than five minutes) require requalification. Existing configured accounts are not migrated or silently re-keyed.
