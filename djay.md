# Leash — Part 1: Web apps, GitHub and the agent runtime

**Built by:** djay · **Owners:** djay and sam, together. The split only decides who builds which part. Either of us can review and change anything in the project.

**Partner doc:** [sam.md](sam.md) (sam) · **Full idea:** [IDEA.md](IDEA.md)

**Workflow:** Read [contributing.md](contributing.md) before work. Use the `djay` branch; target `main` through a PR reviewed by the other contributor.

## What this part covers

**ENS + ParticleCS additions:** Follow [PARTNER_REQUIREMENTS.md](PARTNER_REQUIREMENTS.md). Part 1 owns the hosted live demo, consent/policy UI, real ENS-based discovery in the portal, agent receipt-submission tool, and presentation of successful and rejected on-chain actions. Show evidence supplied by Part 2; do not mock qualification results in the submission demo. Complete the partner integration gates before secondary requester demos. Shared-contract additions are proposed in that checklist and must be applied identically to both part documents during implementation.

Part 1 is the work you run on your own machine and check by looking at it: the web pages, the GitHub App configured on github.com, and the agent container started with Docker. Part 2 (sam) is the backend and on-chain work, each module with a clear spec and tests.

## What Part 1 owns

| # | Area | What to build | Done when |
| --- | --- | --- | --- |
| 1 | **Participant flow** (`apps/web`) | The pages behind the setup link: sign in, consent screen for *this* agent and *this* request, "install the GitHub App on selected repos", wallet connect when a wallet check is requested, and a "what's left" view. It talks only to the Part 2 API. | A participant can go from the link to a finished request without help. Declining GitHub consent shows the one action left to take. |
| 2 | **Organizer dashboard** (`apps/web`) | Create a request, see progress per request, see each check with its time and evidence, click refresh. | The pilot can run with only the hosted link and the dashboard, with no API integration. |
| 3 | **Sample organizer portal** (`apps/sample-portal`) | A tiny app that plays the hackathon: receives Leash's webhook, checks the signature with Leash's public key, and "unlocks the challenge" when the checks it needs pass. | The one-sentence demo in IDEA.md works end to end. |
| 4 | **GitHub App and operator checks** (`packages/github`, `packages/operator`) | Create the Leash GitHub App (read-only contents and metadata). Store the installation, mint short-lived tokens for the approved repo only, and record exactly which repos and permissions were granted. Check the operator's consent signature, and check team membership against an organizer-uploaded roster. `proof_of_personhood` returns `not_requested` for the pilot. | `getRepoToken`, `checkGithubAccess`, `verifyConsent` and `checkRoster` return correct `CheckOutcome`s, each with a method, a time and evidence. |
| 5 | **Agent template and provisioning** (`packages/agent`) | One template: a GitHub research agent with a model and only read-only repo tools. It runs in a Docker container with CPU, memory, time and tool limits, and gets its own HTTP signing key. The agent's tools fetch the GitHub token at call time, so the token never enters the model's context. | `provisionAgent` returns a running agent with an endpoint and signing key. Calling it twice with the same `requestId` returns the same agent. The token never appears in prompts or logs. |
| 6 | **Readiness and sample task** (`packages/agent`) | `checkRuntime`: ping the endpoint or container and record latency. `runSampleTask` with `repo-summary-v1`: the agent summarizes the approved repo and is scored against a known rubric, under resource limits. | `runtime` returns `reachable` or `unreachable` with its time and latency. `sample_task` returns `passed` or `failed` with the test version, run duration and cost (if the model provider reports it). |

### Status (2026-12-05)

| # | Status |
| --- | --- |
| 1 | Done: request-bound consent, GitHub App install and RainbowKit wallet connection (PRs #5, #12, #16), restyled with the rest of the web app (PR #28). PR #25 added wallet reconnection after provisioning and the separate publication and policy approvals. Sam's live run of a real request passed all eight checks, including GitHub access and wallet control, but signed through a local signing process, not a browser wallet. Still to confirm the "Done when" with a browser wallet. |
| 2 | Done in sam's Scout frontend (PR #11). The dashboard keeps a one-hour organization session instead of the key (PR #27) and was restyled (PR #28). |
| 3 | Done: the portal receives Leash's webhook at `/api/leash/webhook`, verifies both envelopes and admission, and unlocks `/challenge/<request_id>` (PR #20). PR #29 fixed issues #23 (an authentic failed run now relocks an earlier unlock) and #24 (a receiver without chain configuration replies 503, so the delivery is retried). Confirmed live on 2026-12-05 (PR #25): the hosted portal received a real signed delivery on its first attempt and unlocked the challenge for request `fe2ea02d`. The challenge page now rechecks current qualification on every load, so an expired or superseded result relocks it. |
| 4 | Done. The GitHub App and operator checks landed in PR #12. Sam accepted the [roster proposal](docs/roster-proposal.md) and built it in PR #25: a request carries an immutable roster of 1–500 addresses, entered in the dashboard and stored sorted and lowercase. `team_membership` checks the consenting operator against it, and the evidence holds only the roster's digest. |
| 5 | Done to sam's design (`packages/agent`, `apps/api/src/services/runtime.ts`), accepted by djay on 2026-12-05. One runtime process serves every agent, with a per-request A2A endpoint and an Ed25519 key derived from a runtime seed, so the same `requestId` always gives the same agent. It reads only the approved **public** repository's README, with no model and no GitHub token, so no token can reach a prompt or log. Bounds are request size, concurrency and time limits in the process, not a Docker container per agent. Private repositories, a model and per-agent containers are not built. PR #25 added the receipt tool: the runtime signs a receipt of its own recent research for the governed account, with the signer chosen explicitly (`LEASH_RECEIPT_SIGNER=wallet` or `runtime`). |
| 6 | Done to the same design. `runtime` returns `reachable` with latency, or `unreachable` with the reason when the probe fails. `sample_task` runs `repo-summary-v1` and is passed only when an independent reread of the README at the same commit matches the agent's signed summary. There is no model, so there is no cost to report. |

Still open (updated 2026-12-05, after PR #25). The roster, the receipt tool, the hosted delivery and the live Sepolia run are done. No code is left in Part 1; what remains is evidence and the submission.

| Item | Kind | Waiting on |
| --- | --- | --- |
| Row 1: browser-wallet run | Confirmation | A participant run with a browser wallet through RainbowKit |
| Public rejected action on Sepolia | Live run, together | Its own reviewed scope. The helper and fork test are ready; the diagnostic is capped at 0.016 test ETH of gas |
| M4: demo and sponsor submission | Live run, together | The demo video, the feedback form and the submission |

The M2 flow ran live on Sepolia on 2026-12-05: bootstrap, agent ENS name and ERC-8004 identity, restricted account, receipt and portal admission. Evidence: [onleash-qualified-agent.json](docs/deployments/onleash-qualified-agent.json) and [onleash-operations-live.json](docs/deployments/onleash-operations-live.json).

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

PR #4 landed the backend and local identity/contract tests. [PR #5](https://github.com/Samarth208P/Leash/pull/5) landed the first participant UI. PR #7 verified the GitHub App setup. PR #12 added request-bound consent and GitHub verification, and PR #16 RainbowKit. Sam's PR #11 added the organizer dashboard and PR #13 the managed agent runtime, ENS discovery and reusable agent connections. The portal webhook receiver landed next (row 3); it still needs hosted configuration and one real delivery for M2. The two approval previews were already in the participant flow from PR #13 (`chain-approval.tsx`). M4's runtime metrics followed: `GET /v1/agent-requests/{id}/metrics` and a dashboard card. Still open: the hosted Sepolia run, the runtime receipt tool and the roster upload contract.

| # | Part 1 (djay) | Together |
| --- | --- | --- |
| **M0** | Repo skeleton for your folders. GitHub App created. Docker running locally. | Agree on the contract above and write `packages/shared`. |
| **M1** | Participant flow and dashboard working against a mocked API. `provisionAgent`, `checkRuntime`, `runSampleTask` and the GitHub and operator checks working from a test script. | — |
| **M2** | Sample organizer portal verifying real signed webhooks. | **Integration:** the real API calls the real functions. Run the full GitHub hackathon flow on Sepolia. |
| **M3** | "Connect an existing agent" path in the participant UI. Declined-consent case with a clear "one action left". Done in code (checked 2026-12-05): the dashboard's "Connect an existing agent" option, the participant's agent-control signature step, and a decline that says nothing was sent and how to continue. | The same request with an existing agent returns the same result shape. |
| **M4** | Runtime metrics from your side: setup time, health-check latency, run duration, cost. Done in code (2026-12-05): metrics endpoint and dashboard card. | Demo run. |

## Next identity and account work

Request-bound consent and GitHub verification are done (PR #12). The receiving portal's webhook (row 3) is built; confirm it with a real delivery once the hosted portal is configured. The approval previews (PR #13) and M4 runtime metrics are done. Next: the runtime receipt tool, which needs agreement with sam on where the executor key lives, plus faucet funds and approval for live signing. Portal discovery by ENS name has a first version from sam. Follow the [identity and governed-account plan](docs/identity-and-accounts/README.md) for dependencies, dated evidence and acceptance checks.

## How to work through it

Start with the [backend integration guide](docs/djay-integration-guide.md). It maps the implemented API to your service adapters, gives local setup and flow steps, and identifies the chain/approval dependencies to coordinate with sam. Use the merged v1 API as the baseline and coordinate new approval interfaces before implementation.

- Take one numbered row at a time, so each piece of work stays small.
- For rows 1–3, start the dev server and check the pages in a browser, not just that the code builds.
- Treat this file and the shared contract as the spec. The "Done when" column is the test.
- Never paste real GitHub tokens or private keys anywhere outside a `.env` file, and keep `.env` git-ignored.

## Rules to keep (from IDEA.md)

- Return only the fields the operator consented to share with that organization.
- Keep model and tool credentials out of the model's context.
- Run managed agents with resource and tool limits, and rate-limit provisioning.
- Label self-reported metrics from external agents as self-reported, and unknown values as unknown.

## Reusable platform task (2026-12-05)

Owner: sam. Status: ready_for_review. User-requested extension: reusable owner agents, organization events and roles, scoped consent connections, revocation and usage decisions. Affected paths: apps/api/src/platform.ts, migration 0003, packages/shared/src/platform.ts, apps/web/src/app/platform, docs/agent-platform.md. Preserve djay's wallet/GitHub UI. Additive contract: /v1/platform; existing onboarding unchanged. Acceptance: real PostgreSQL tests for isolation, ownership, consent, PKCE replay, revocation and concurrent usage limits; browser walkthrough of owner/event/connection screens. Djay reviews the final shared contract and UI before merge.

## Hosted deployment task (2026-12-05)

Owner: sam. Status: ready_for_review in PR #13. User-authorized hosted rollout of the reusable connection platform: API function, durable Vercel worker, existing web/portal sites and Supabase migrations/permissions. No chain transaction or paid upgrade. Hosted browser consent/access/revocation and a real signed worker result verified. Djay reviews the final security/UI/deployment contract before merge. See [deployment operations](docs/vercel-deployment.md) and [handoff](docs/handoffs/2026-12-05-sam-hosted-deployment.md) for finite free-tier worker hours and remaining qualification prerequisites.
