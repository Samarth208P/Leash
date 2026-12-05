# Leash — Part 2: Core API and on-chain identity

**Built by:** sam · **Owners:** djay and sam, together. The split only decides who builds which part. Either of us can review and change anything in the project.

**Partner doc:** [djay.md](djay.md) (djay) · **Full idea:** [IDEA.md](IDEA.md)

**Workflow:** Read [contributing.md](contributing.md) before work. Use the `sam` branch; target `main` through a PR reviewed by the other contributor.

## What this part covers

**ENS + ParticleCS additions:** Follow [PARTNER_REQUIREMENTS.md](PARTNER_REQUIREMENTS.md). Part 2 owns real ENSv2 registration/resolution, Bloxchain governed-account provisioning and policy readback, the research-receipt contract, and on-chain success/rejection evidence. Row 6 below is a baseline identity requirement; ENSIP-25 alone is not the complete ENSv2 integration. Add governed-account integration alongside it. Complete the partner integration gates before secondary requester demos. Shared-contract additions are proposed in that checklist and must be applied identically to both part documents during implementation.

Part 2 is backend and on-chain work with no UI: the API server, its database and orchestration, signing, and the identity library. Each row below is a self-contained module with a clear spec and tests. Part 1 (djay) is the web pages, GitHub App and Docker agent runtime.

## What Part 2 owns

| # | Area | What to build | Done when |
| --- | --- | --- | --- |
| 1 | **Request API** (`apps/api`) | The `/v1/agent-requests` endpoints and the `/participant/{setupToken}` endpoints in the contract below. One API key per organization, so each organization sees only its own requests. Short-lived setup tokens. Rate limits per organization. | An organizer can create a request (reference, action `provision` or `connect_existing`, checks, resource scope, deadline) and gets back a request ID and setup link. Another organization's key gets a 404 for it. |
| 2 | **State machine and storage** (`apps/api`) | Postgres schema for organizations, requests, agents, steps and check outcomes. States: `participant_action_required`, `provisioning`, `completed`, `action_required` (after a failure). Save every completed step so a retry resumes where it stopped. | Killing the server mid-flow and restarting it continues from the last completed step, with no second agent, wallet or ENS name. |
| 3 | **Check orchestrator and refresh** (`apps/api`) | Reads the requested checks, calls the right Part 1 or Part 2 function for each, and stores each `CheckOutcome`. `refresh` re-runs only the checks the organization asks for. | Every requested check runs, and the others are `not_requested`. A failed check leaves the rest visible with the failed step shown. |
| 4 | **Signed result and webhooks** (`apps/api`) | Build the result JSON in the shape shown in IDEA.md, sign it with a Leash key, and publish the public key at `/.well-known/leash-keys`. Send webhooks with `request_id` and a unique `delivery_id`, retrying with backoff. | A receiver can verify the signature. A repeated delivery has the same `delivery_id` and can be safely ignored. |
| 5 | **Key and wallet challenges** (`packages/identity`) | Agent control: a nonce the agent must sign with its declared key, checked at its endpoint. Wallet control: an EIP‑191 / EIP‑712 signed challenge, with the option to create a dedicated agent wallet. Keep the agent's signing key, the operator's wallet and the payment address as separate roles. Never hold a participant's personal wallet key. | `agent_control` and `agent_wallet_control` are `verified` for the right key and `failed` for a wrong one, with method `signed_challenge`. |
| 6 | **ERC‑8004 and ENS** (`packages/identity`, `contracts/`) | Register the agent in an ERC‑8004 identity registry on Sepolia (deploy our own if there is no usable one). Publish only the metadata the operator approved. Issue a `<name>.leash.eth` subname (or one under a Sepolia test parent) and set the records for ENSIP‑25. Read the chain afterward to confirm both. | `registerIdentity` fills `AgentRecord.registry` and `ens`. `ens_binding` is `verified` only after the on-chain read confirms it, and the evidence includes the tx hashes. |

## Organization launch task (2026-12-05)

Owner: sam. Status: in_progress. User requested completion of the remaining integration blockers and easier hosted organization setup. Work order, decisions and validation: [launch handoff](docs/handoffs/2026-12-05-sam-organization-launch.md). Shared addition: optional immutable `roster.members` (1–500 unique Ethereum addresses), required exactly for `team_membership`; canonical lowercase sorted storage, digest-only evidence, no list in response views. Existing requests without a roster remain readable; new membership requests require one. No migration. Djay reviews the final shared changes.

## Shared contract

Connected-workflow extension (2026-12-05, sam, ready_for_review): migration 0004 adds wallet-owned organization creation/key recovery, managed agent registration and durable public-repository jobs. `research:run` requires an immutable `github:owner/repository` scope. Submission, dispatch and protected result access enforce current authority; job retries share one quota reservation. Shared schemas, endpoints, custody and rollback are specified in [connected workflows](docs/connected-workflows.md). Ordinary research success does not satisfy ENS/account qualification. Djay reviews the final API, custody and UI changes in PR #25 before merge.

This section is identical in both docs. The v1 baseline landed in PR #4. Update both files together when changing the contract. Runtime schemas in packages/shared and docs/api-contract.md specify exact v1 fields. The tables below describe responsibilities; adapters.ts defines executable function signatures.

**Layout:** `apps/web`, `apps/sample-portal`, `packages/github`, `packages/operator`, `packages/agent` (Part 1). `apps/api`, `packages/identity`, `contracts/` (Part 2). `packages/shared` belongs to both of us. **Starter stack:** TypeScript, Node 22, pnpm, Next.js/React/Tailwind, Fastify, Postgres/Drizzle, viem, wagmi/RainbowKit, Octokit, Zod and Bloxchain SDK/contracts. Vitest/Playwright and ESLint/Prettier are configured; Docker/Foundry are separate prerequisites. See [local setup](docs/local-setup.md). **Testnet:** Sepolia.

### Shared types (`packages/shared`)

```ts
type CheckName =
  | "operator_consent" | "team_membership" | "proof_of_personhood" | "github_access"
  | "agent_control" | "agent_wallet_control" | "ens_binding" | "ens_resolution" | "account_policy" | "runtime" | "sample_task";

type CheckResult = "verified" | "failed" | "unavailable" | "not_requested" | "pending"
                 | "reachable" | "unreachable" | "passed";   // runtime and sample_task use these

interface CheckOutcome {
  result: CheckResult;
  method?: string;              // e.g. "signed_challenge", "organizer_roster"
  observed_at: string;          // ISO 8601
  expires_at?: string;
  evidence?: { kind: string; ref: string }[];   // tx hash, signature, log URL, test version
  detail?: Record<string, unknown>;
}

interface AgentRecord {
  id: string;
  mode: "provisioned" | "connected";
  endpoint?: string;
  signing_key?: string;          // agent's HTTP signing public key
  ens?: string;
  registry?: { chain_id: number; standard: "ERC-8004"; address: string; agent_id: string };
  governed_account?: { chain_id: 11155111; address: string; operator: string; executor: string; broadcaster: string; recovery: string };
  wallets: { role: "agent_wallet" | "operator_wallet" | "payment_address"; chain_id: number; address: string }[];
}
```

### Functions Part 1 provides (called by Part 2's orchestrator)

Provisioning is idempotent on `requestId`: retries reuse the same agent, identity and governed account. Check refreshes perform fresh observations; a check-run ID distinguishes a new run from a retry of that run. Never reuse a stale check just because the request ID matches. API adapters receive operation IDs and AbortSignals; they must reconcile external writes after a crash. Missing real adapters return unavailable. Public metadata and account-policy approval are separate from ordinary onboarding consent.

| Function | Returns |
| --- | --- |
| `provisionAgent({ requestId, template, repo })` | `AgentRecord` |
| `checkRuntime({ agent })` | `CheckOutcome` for `runtime` |
| `runSampleTask({ requestId, agent, testId })` | `CheckOutcome` for `sample_task` |
| `getRepoToken(requestId)` | short-lived GitHub token for the approved repo only |
| `checkGithubAccess({ requestId })` | `CheckOutcome` for `github_access` |
| `verifyConsent({ requestId, statement, signature })` | `CheckOutcome` for `operator_consent` |
| `checkRoster({ requestId, operator })` | `CheckOutcome` for `team_membership` |

### Functions Part 2 provides (inside `packages/identity`)

| Function | Returns |
| --- | --- |
| `startAgentControlChallenge({ requestId, endpoint, publicKey })` / `verifyAgentControl({ requestId, signature })` | challenge text / `CheckOutcome` for `agent_control` |
| `startWalletChallenge({ requestId, address, role })` / `verifyWallet({ requestId, signature })` | challenge text / `CheckOutcome` for `agent_wallet_control` |
| `registerIdentity({ requestId, agent, publicMetadata })` | updated `AgentRecord` + `CheckOutcome` for `ens_binding` |

### HTTP API Part 2 provides (`apps/api`)

| Endpoint | Used by |
| --- | --- |
| `POST /v1/agent-requests`, `GET /v1/agent-requests/{requestId}`, `POST /v1/agent-requests/{requestId}/refresh` | Organizers and the dashboard |
| `GET /v1/agent-requests` | The dashboard's request list |
| `GET /participant/{setupToken}` | Participant flow: request details and what's left |
| `POST /participant/{setupToken}/consent` | Participant flow: signed consent statement |
| `POST /participant/{setupToken}/github-installed` | Participant flow: GitHub App install callback |
| `POST /participant/{setupToken}/wallet-challenge`, `POST /participant/{setupToken}/wallet-verify` | Participant flow: wallet connect |
| `POST /participant/{setupToken}/agent-challenge`, `POST /participant/{setupToken}/agent-verify` | Participant flow: existing-agent proof plus endpoint verification |
| `GET /.well-known/leash-keys` | Sample portal: public key for result and webhook signatures |

Creation/refresh require Idempotency-Key. Results use versioned Ed25519 envelopes and per-run observation times; webhook retries preserve signed bytes/delivery ID. Read [API v1](docs/api-contract.md), [chain approval and custody](docs/chain-integration.md) and the shared schemas before implementing consumers.

## Identity and governance implementation under review

[PR #13](https://github.com/Samarth208P/Leash/pull/13) integrates the separate publication and policy approval endpoints, signed withdrawal and receiver status check. The [API contract](docs/api-contract.md) defines their wire format. The [operating guide](docs/identity-governance-operations.md) covers signer roles, provisioning, qualification, receipt verification and withdrawal. Earlier milestones below describe the baseline. Do not assume production deployment or public chain evidence.

## Milestones

### Merged prerequisite — backend migration readiness

Sam owns the API startup and readiness checks. [PR #8](https://github.com/Samarth208P/Leash/pull/8) merged. Both checks must detect a ledger that differs from the bundled migration without writing to the database. The compiled smoke test uses a disposable PostgreSQL database to verify startup refusal, HTTP readiness loss and recovery. This task depends on the merged backend and does not change the shared contract.

### Merged baseline and remaining acceptance

[PR #4](https://github.com/Samarth208P/Leash/pull/4) landed the backend, [PR #6](https://github.com/Samarth208P/Leash/pull/6) isolated the workers, and [PR #7](https://github.com/Samarth208P/Leash/pull/7) added hosted Supabase setup, Sepolia parent discovery and the GitHub App setup diagnostic. [PR #5](https://github.com/Samarth208P/Leash/pull/5) landed the first participant UI. Its mock flow is development evidence only.

| Work rows | Implemented locally | Remaining acceptance |
| --- | --- | --- |
| 1–4 | Authenticated request/participant API, PostgreSQL state/leases/steps, strict outcomes/refresh, Ed25519 results/JWKS and durable webhook outbox | Wire djay's real consent/GitHub/runtime functions; complete hosted flow and operational validation |
| 5 | Persisted one-use EIP-191 wallet and Ed25519 agent challenges; replay/audience/role/expiry tests | Real endpoint adapter and participant UI; provisioned execution-key custody/recovery integration |
| 6 + partner account work | ENSv2/ERC-8004 publication/readback helpers, signed transaction journal, Bloxchain policy helpers, receipt contract and actual local Bloxchain enforcement tests | Validate the ERC-8004 registry, persist metadata/policy approvals, and demonstrate agent registration and governed execution on Sepolia |

The [local MVP](docs/identity-and-accounts/README.md) now persists publication and policy approvals, exercises governed execution on a fork and verifies the signed result. Sam owns production integration and custody. Live signing remains pending. Djay owns request-bound consent, GitHub and runtime adapters. Both contributors still need to validate the hosted flow. See the [API contract](docs/api-contract.md), [chain integration](docs/chain-integration.md) and [hosted setup handoff](docs/handoffs/2026-12-04-sam-onleash-integration.md) for the evidence behind these boundaries.

| # | Part 2 (sam) | Together |
| --- | --- | --- |
| **M0** | Repo skeleton for your folders. A funded Sepolia deployer wallet. Pick or deploy the ERC‑8004 registry and pick the ENS parent name. | Agree on the contract above and write `packages/shared`. |
| **M1** | API, state machine and orchestrator running against mocked Part 1 functions. Challenges, ERC‑8004 and ENS registration working from a test script on Sepolia. | — |
| **M2** | Signed results and webhooks. Retry and reconcile logic with evidence references on every outcome. | **Integration:** the real API calls the real functions. Run the full GitHub hackathon flow on Sepolia. |
| **M3** | `connect_existing` path: agent-control challenge instead of provisioning. | The same request with an existing agent returns the same result shape. |
| **M4** | A second requester type (a data API) using the same request and response with different checks. Track organizer touches per agent, completion rate and time to a usable result. | Demo run. |

## Next identity and account work

Review the two implemented approval payloads and per-operation signers with djay using `pnpm demo:review`. Verify parent issuance grants separately from agent ownership. Coordinate previews with djay and test crash recovery with the same account, token and name. Follow the [identity and governed-account plan](docs/identity-and-accounts/README.md) for dependencies, dated evidence and acceptance checks.

## How to work through it

- Take one numbered row at a time, with that row, the shared contract and the "Done when" column as the acceptance tests. Review each change before merging.
- Rows 5 and 6 need a Sepolia RPC, so run those tests somewhere with internet access.
- Never put the deployer wallet's private key or API secrets in a commit. Keep them in a `.env` file that is git-ignored.

## Rules to keep (from IDEA.md)

- An organization sees only its own requests and results.
- Register only public identifiers on-chain. Keep logs, prompts, tokens and private profile data off-chain.
- Every check carries its own time. Reachability, revocation and expiry are separate fields.
- Before using a provisioned wallet for funds, write down who owns it, how it's recovered and who can approve a transfer.

## Reusable platform task (2026-12-05)

Owner: sam. Status: ready_for_review. User-requested extension: reusable owner agents, organization events and roles, scoped consent connections, revocation and usage decisions. Affected paths: apps/api/src/platform.ts, migration 0003, packages/shared/src/platform.ts, apps/web/src/app/platform, docs/agent-platform.md. Preserve djay's wallet/GitHub UI. Additive contract: /v1/platform; existing onboarding unchanged. Acceptance: real PostgreSQL tests for isolation, ownership, consent, PKCE replay, revocation and concurrent usage limits; browser walkthrough of owner/event/connection screens. Djay reviews the final shared contract and UI before merge.

## Hosted deployment task (2026-12-05)

Owner: sam. Status: ready_for_review in PR #13. User-authorized hosted rollout of the reusable connection platform: API function, durable Vercel worker, existing web/portal sites and Supabase migrations/permissions. No chain transaction or paid upgrade. Hosted browser consent/access/revocation and a real signed worker result verified. Djay reviews the final security/UI/deployment contract before merge. See [deployment operations](docs/vercel-deployment.md) and [handoff](docs/handoffs/2026-12-05-sam-hosted-deployment.md) for finite free-tier worker hours and remaining qualification prerequisites.
