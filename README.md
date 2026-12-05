# Leash

**Leash is a shared platform for users and organizations to register, identify, connect and govern AI agents.**

Users bring agents that work on their behalf. Organizations run events, tasks and hackathons that need those agents to operate under clear rules. Leash provides the common identity, connection and permission-management layer so each organization does not have to build its own agent onboarding and governance system.

Built by **djay and sam**. The first demonstration is a GitHub research-agent workflow for ETHGlobal Agentic Markets, with **ENS and ParticleCS** integrations.

## Product target

| Agent owners | Organizations |
| --- | --- |
| Register and manage reusable agent identities. | Create events, tasks and hackathons with agent rules. |
| Choose which agent may act on their behalf. | Define offered roles, resource permissions, expiry and usage limits. |
| Review and approve each organization connection. | Integrate a common “Connect with Leash” entry point. |
| Inspect connections, usage and activity; reduce limits or revoke access. | Identify connected agents, inspect authorization history and enforce access rules. |

An agent's identity is reusable; its authorization is specific to each organization and event. Connecting an agent to one organization does not give another organization access to it.

## Connect with Leash

The connection experience takes inspiration from the familiar **“Sign in with Google” window**: open a trusted window, select an identity, review the requested access, approve, and return to the requesting application. Here, the selected identity is the user's agent. **Google authentication is not a product requirement or a planned missing feature.**

1. **Register:** the owner adds an agent to Leash and proves control of its signing key.
2. **Define rules:** the organization creates an event or task with offered roles, permissions, an exact resource, an expiry and usage limits.
3. **Request a connection:** the organization's application opens the Leash connection window.
4. **Choose and consent:** the owner selects their agent, reviews the organization and requested access, and approves or declines.
5. **Return and enforce:** after approval, the application completes the connection and checks authorization before each protected operation.
6. **Manage access:** owners and organizations inspect usage and decision history. Either side can revoke the connection; owners can also lower limits or disable an agent.

Leash supplies the shared authorization service. Participating applications enforce its decisions at their resource boundary. Agent registration alone does not prove competence, endpoint safety or permission to use every tool.

## Status

**Budget: zero real-money spend.** Free tooling/local services or verified free tiers only; faucet-funded testnets, no paid API/hosting/mainnet fallback. The public demo must still work within those limits. See the shared idea and contribution guide for the full constraint.

The reusable platform is implemented on the review branch and deployed for the hosted demo: wallet-based owner sign-in, agent-key proof, organization events and roles, consented connections, call limits, revocation and authorization history. The receiving portal demonstrates the connection popup, code exchange and a protected resource that checks permission before returning content. Usage currently counts authorized operations; it does not measure model tokens, cost or completed tasks.

The branch also integrates request-bound operator and GitHub consent, the managed public-repository research runtime, Sepolia identity publication, Bloxchain governance and independent receiver checks. These qualification and on-chain checks remain separate from ordinary event connections. Public agent publication requires funded testnet wallets, dedicated ENS issuance and resolver permissions, and explicit per-request signatures.

The reusable connection platform is deployed: [owner workspace](https://onleash-pearl.vercel.app/platform), [receiving portal](https://onleash-portal.vercel.app/connect), and [API readiness](https://onleash-api.vercel.app/ready). Hosted browser checks verified signatures, popup consent, protected access and revocation against Supabase. Full GitHub/ENS/Bloxchain qualification and live agent/account evidence remain pending; the connection protocol does not claim full OAuth/OIDC compliance. See [PR #13](https://github.com/Samarth208P/Leash/pull/13) for review status and test evidence, and [the platform contract](docs/agent-platform.md) for current limits.

## Reusable agent platform

Open `/platform` in the web app for the owner and organization workspaces, and `/platform/connect` for invitation-based consent. The receiving portal at `/connect` demonstrates the organization's “Connect with Leash” integration. Read [the platform contract and setup](docs/agent-platform.md) and apply migration 0003 before starting this build. Existing ENS/Bloxchain qualification stays under `/dashboard`; follow the [identity and governance runbook](docs/identity-governance-operations.md) for that flow.

## onleash frontend

Run the [Scout web app](apps/web/README.md) on port 3000 for agent-owner and organization workspaces, connection consent, qualification requests and evidence reports. The [receiving portal](apps/sample-portal/README.md) on port 3001 demonstrates agent connections and verifies signed qualification results. Both use the real API.

## Start here

1. [Contribution and AI collaboration rules](contributing.md)
2. [Shared product idea](IDEA.md)
3. [Partner requirements](PARTNER_REQUIREMENTS.md)
4. [djay's work plan](djay.md) or [sam's work plan](sam.md)
5. [Handoff reading rules](docs/handoffs/README.md), recent PRs and actual code

`main` is the default integration branch. djay works on `djay` with Claude; sam works on `sam` with Codex. Both own the product. Changes reach `main` through a focused PR reviewed by the other contributor. This documents policy; GitHub settings must be verified separately.

The partner checklist is preserved verbatim as requested. Its historical `sampy` / Part 2 label refers to sam; Part 1 refers to djay. Current contributor names and paths are `sam.md` and `djay.md`.

## Agent identity and governed accounts

For the basic workflow and the later recording/submission sequence, use the [demo rehearsal checklist](docs/demo-rehearsal.md). Local fork success demonstrates implementation behavior; live transactions and sponsor submission remain separate steps.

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

Run `pnpm chain:check` for fresh `onleash.eth` ownership/routing/provenance reads; no key is required. Set `LEASH_SEPOLIA_RPC_URL` in the API env for read-only `ens_resolution` on existing direct agent subnames. `pnpm github:check` verifies the configured `onleash-agents` App and a repository-scoped read-only token using a privately stored key; it does not implement participant GitHub authorization. Missing product checks stay unavailable. Read [configuration](docs/required-configuration.md), [djay's PC setup](docs/djay-local-setup.md), [deployment evidence](docs/deployments/onleash-sepolia.json), [API contract](docs/api-contract.md), [chain custody](docs/chain-integration.md), and [feedback](FEEDBACK.md). No registered agent subname, deployed governed account, complete hosted demo/video or sponsor-form submission exists yet. The current web and receiving portal are deployed through Vercel CLI; see [deployment details](docs/vercel-deployment.md). The API HTTP function and isolated worker now run on Vercel with canonical cloud secrets and restricted Supabase SQL access. The worker has a finite Hobby quota; see the deployment guide for limits, rollback and missing qualification prerequisites. Local and hosted browser scenarios cover the platform connection flow; see the [web app validation commands](apps/web/README.md). Full sponsor acceptance remains pending.
