# Leash

Managed onboarding, discoverable identity and governed accounts for AI agents. Built by **djay and sam** for ETHGlobal Agentic Markets, targeting **ENS and ParticleCS**.

## Status

**Budget: zero real-money spend.** Free tooling/local services or verified free tiers only; faucet-funded testnets, no paid API/hosting/mainnet fallback. The public demo must still work within those limits. See the shared idea and contribution guide for the full constraint.

The backend landed in [PR #4](https://github.com/Samarth208P/Leash/pull/4), followed by reviewed worker isolation in [PR #6](https://github.com/Samarth208P/Leash/pull/6). `onleash.eth` is registered on Sepolia for five ENS years, with its own resolver and subname registry. The current integration adds verified deployment configuration and opt-in live ENS discovery reads. Frontends on this branch remain starter shells; real GitHub/operator/runtime adapters, approved identity/account provisioning and a complete public demo are still required. Parent registration and local tests do not establish sponsor qualification. See [local setup](docs/local-setup.md).

## Start here

1. [Contribution and AI collaboration rules](contributing.md)
2. [Shared product idea](IDEA.md)
3. [Partner requirements](PARTNER_REQUIREMENTS.md)
4. [djay's work plan](djay.md) or [sam's work plan](sam.md)
5. [Handoff reading rules](docs/handoffs/README.md), recent PRs and actual code

`main` is the default integration branch. djay works on `djay` with Claude; sam works on `sam` with Codex. Both own the product. Changes reach `main` through a focused PR reviewed by the other contributor. This documents policy; GitHub settings must be verified separately.

The partner checklist is preserved verbatim as requested. Its historical `sampy` / Part 2 label refers to sam; Part 1 refers to djay. Current contributor names and paths are `sam.md` and `djay.md`.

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
pnpm db:up
pnpm build
```

Follow [API setup](apps/api/README.md) to generate a persistent signing key/setup secret, apply migrations and create an organization key before starting the API. Web shells still run with `pnpm dev:web` and `pnpm dev:portal`. For watch mode, export the API environment first, then `pnpm dev`.

`pnpm check` checks types, lint and formatting; `pnpm build` builds all JS workspaces. Set `TEST_DATABASE_URL` for `pnpm test` and `pnpm test:smoke`; Foundry v1.10.1 runs `pnpm --filter @leash/contracts test`. `pnpm db:down` stops PostgreSQL without deleting its volume. [Backend CI](https://github.com/Samarth208P/Leash/actions/workflows/ci.yml) runs in Samarth208P/Leash only.

Run `pnpm chain:check` to read the `onleash.eth` owner, lifetime, resolver, subregistry and factory provenance from Sepolia; no API key or signer is required. Set `LEASH_SEPOLIA_RPC_URL` in the API environment to enable read-only `ens_resolution` checks for existing agent records under this parent. Missing checks remain unavailable. Read the [required configuration](docs/required-configuration.md), [djay's PC setup](docs/djay-local-setup.md), [deployment evidence](docs/deployments/onleash-sepolia.json), [API contract](docs/api-contract.md), [chain custody notes](docs/chain-integration.md), and [feedback](FEEDBACK.md). No registered agent subname, deployed Leash governed account, complete hosted demo/video or sponsor-form submission exists yet. Playwright product scenarios await the real frontend flow.
