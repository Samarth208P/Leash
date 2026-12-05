# Leash

Managed onboarding, discoverable identity and governed accounts for AI agents. Built by **djay and sam** for ETHGlobal Agentic Markets, targeting **ENS and ParticleCS**.

## Status

**Budget: zero real-money spend.** Free tooling/local services or verified free tiers only; faucet-funded testnets, no paid API/hosting/mainnet fallback. The public demo must still work within those limits. See the shared idea and contribution guide for the full constraint.

This branch integrates request-bound operator and GitHub consent, the managed public-repository research runtime, Sepolia identity publication, Bloxchain governance and independent receiver checks. Start with [local setup](docs/local-setup.md), then follow the [identity and governance runbook](docs/identity-governance-operations.md). Public agent publication requires funded testnet wallets, dedicated ENS issuance and resolver permissions, and explicit per-request signatures. The public frontend deployments have not been upgraded by this work. See [PR #13](https://github.com/Samarth208P/Leash/pull/13) for review status and test evidence.

## Reusable agent platform

Open `/platform` in the web app for owner agents, organization events, role permissions, consented connections, call limits and authorization history. The receiving portal at `/connect` demonstrates the popup consent and server-side permission check. This is an additive, locally validated platform implementation; it is not a hosted launch or a complete OAuth/OIDC provider. Read [the platform contract and setup](docs/agent-platform.md). Apply migration 0003 before starting this build. Existing ENS/Bloxchain qualification stays under `/dashboard`.

## onleash frontend

Run the [Scout web app](apps/web/README.md) on port 3000 for the landing page, organizer dashboard, request editor, participant setup and evidence reports. The [receiving portal](apps/sample-portal/README.md) on port 3001 verifies signed results. Both use the real API. These local changes do not update the hosted deployments.

## Start here

1. [Contribution and AI collaboration rules](contributing.md)
2. [Shared product idea](IDEA.md)
3. [Partner requirements](PARTNER_REQUIREMENTS.md)
4. [djay's work plan](djay.md) or [sam's work plan](sam.md)
5. [Handoff reading rules](docs/handoffs/README.md), recent PRs and actual code

`main` is the default integration branch. djay works on `djay` with Claude; sam works on `sam` with Codex. Both own the product. Changes reach `main` through a focused PR reviewed by the other contributor. This documents policy; GitHub settings must be verified separately.

The partner checklist is preserved verbatim as requested. Its historical `sampy` / Part 2 label refers to sam; Part 1 refers to djay. Current contributor names and paths are `sam.md` and `djay.md`.

## Agent identity and governed accounts

Start with the [identity and governed-account plan](docs/identity-and-accounts/README.md) for ownership, public Sepolia evidence, signer responsibilities and the three reviewable changes. Sam owns approvals, chain provisioning and policy readback. Djay owns the participant approval screens, runtime receipt tool and receiving portal. The parent name and upstream contracts exist. A live Leash agent identity, governed account and mined receipt are still pending. The first shared decision is who signs child-name issuance and what the participant approves.

**Run the local identity and account MVP** with `pnpm db:up` followed by `pnpm demo:local`. Use `pnpm demo:review` for manual approval prompts. One request goes through signed consent, two wallet approvals, ENS discovery, a local agent task, permitted and rejected account execution, and signed result verification. See the [prerequisites, evidence and limits](docs/identity-and-accounts/README.md). No transaction is broadcast.

## Workspace layout

| Paths | Responsibility |
| --- | --- |
| `apps/web`, `apps/sample-portal` | djay: participant, organizer and receiving portal |
| `packages/github`, `packages/operator`, `packages/agent` | djay: authorization and bounded runtime |
| `apps/api`, `packages/identity`, `contracts/` | sam: orchestration, identity and governed execution |
| `packages/shared` | both: agreed interfaces |

## Documentation

For djay's next implementation, follow the [backend integration guide](docs/djay-integration-guide.md): setup, adapter responsibilities, participant flow, result/webhook verification and acceptance checks in integration order.

Each implemented app/package needs a concise README covering purpose, owner, prerequisites, exact commands, environment-variable names without values, interfaces, tests and limitations. Keep setup instructions executable from a fresh clone. PRs include a short summary and detailed handoff so the other person and assistant can continue without a private chat.

## Local commands

Use Node 22.16+ within Node 22 and pnpm 11.9.0. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm build
```

Supabase hosts the PostgreSQL database used by the API and workers. PostgreSQL stores organization-scoped requests, consent and check outcomes, worker leases, signed results and pending webhook deliveries so processing can resume after a restart. The browser calls the API and has no access to the private database schema. Follow [Supabase setup](docs/supabase-setup.md) and [API setup](apps/api/README.md) to provision a restricted SQL login, persistent deployment signing/setup secrets and an organization key. Administrator migrations use a separate private env; runtime receives only its restricted credentials. Web shells run with `pnpm dev:web` / `pnpm dev:portal`. For watch mode, export the API environment first, then `pnpm dev`. Local `pnpm db:up` is retained only for isolated test/CI databases.

`pnpm check` checks types, lint and formatting; `pnpm build` builds all JS workspaces. Set `TEST_DATABASE_URL` for `pnpm test` and `pnpm test:smoke`; Foundry v1.10.1 runs `pnpm --filter @leash/contracts test`. `pnpm db:down` stops PostgreSQL without deleting its volume. [Backend CI](https://github.com/Samarth208P/Leash/actions/workflows/ci.yml) runs in Samarth208P/Leash only.

Run `pnpm chain:check` for fresh `onleash.eth` ownership/routing/provenance reads; no key is required. Set `LEASH_SEPOLIA_RPC_URL` in the API env for read-only `ens_resolution` on existing direct agent subnames. `pnpm github:check` verifies the configured `onleash-agents` App and a repository-scoped read-only token using a privately stored key; it does not implement participant GitHub authorization. Missing product checks stay unavailable. Read [configuration](docs/required-configuration.md), [djay's PC setup](docs/djay-local-setup.md), [deployment evidence](docs/deployments/onleash-sepolia.json), [API contract](docs/api-contract.md), [chain custody](docs/chain-integration.md), and [feedback](FEEDBACK.md). No registered agent subname, deployed governed account, complete hosted demo/video or sponsor-form submission exists yet. The two starter frontends are deployed through Vercel CLI; see [deployment details](docs/vercel-deployment.md). The API HTTP/worker and secret-loading layout still needs review. Playwright product scenarios await the real frontend flow.
