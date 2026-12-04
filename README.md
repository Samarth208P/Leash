# Leash

Managed onboarding, discoverable identity and governed accounts for AI agents. Built by **djay and sam** for ETHGlobal Agentic Markets, targeting **ENS and ParticleCS**.

## Status

**Budget: zero real-money spend.** Free tooling/local services or verified free tiers only; faucet-funded testnets, no paid API/hosting/mainnet fallback. The public demo must still work within those limits. See the shared idea and contribution guide for the full constraint.

Starter stage: dependencies/tooling, two minimal Next.js shells and an API health endpoint are present. No product features, contracts or partner integrations are implemented. See [local setup](docs/local-setup.md) for prerequisites and commands.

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

Each implemented app/package needs a concise README covering purpose, owner, prerequisites, exact commands, environment-variable names without values, interfaces, tests and limitations. Keep setup instructions executable from a fresh clone. PRs include a short summary and detailed handoff so the other person and assistant can continue without a private chat.

## Local commands

Use Node 22.16+ within Node 22 and pnpm 11.9.0. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Web: http://127.0.0.1:3000 · Sample portal: http://127.0.0.1:3001 · API health: http://127.0.0.1:3002/health. No accounts, keys or database are needed for the starter shells.

`pnpm check` runs typechecking, lint and formatting checks. `pnpm build` builds JavaScript workspaces. PostgreSQL is optional: start a local Docker engine, then `pnpm db:up`; `pnpm db:down` stops it without deleting the volume. Foundry is a separate prerequisite for the empty contracts workspace.

Test tooling is installed but product suites do not exist yet. `pnpm test` and `pnpm test:e2e` report no tests rather than pretend acceptance checks passed.
