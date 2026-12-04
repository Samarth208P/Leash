# Workspace starter

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: sam / `sam`
Status: ready_for_review; user requested merge; consult PR/Git for final status
PR: https://github.com/Samarth208P/Leash/pull/3

## Significant change notice

**Please take note — significant change:** dependency versions, package manager and workspace boundaries are now initialized. **Impact:** both contributors must use the same lockfile and Node/pnpm versions. **Action required:** read `docs/local-setup.md`, install with the frozen lockfile, and do not scaffold a competing app or package manager.

## Summary

- Added pnpm workspaces for two Next.js apps, a Fastify API shell, five private packages and an empty contracts workspace.
- Installed the agreed free local development stack, shared TypeScript/lint/format/test tooling, and PostgreSQL Compose configuration.
- Added package READMEs and environment examples. Preserved earlier zero-spend edits and the partner checklist.

## Detailed work completed

Web and portal contain only a root layout, Tailwind stylesheet and starter notice. API contains startup/shutdown and GET `/health`; its response is not a database or partner health assertion. Package exports are empty. No product schemas, onboarding, GitHub authorization, agent execution, wallet connection, identity logic or Solidity contracts were implemented.

Direct npm versions are pinned and a single lockfile controls installation. RainbowKit/wagmi and TypeScript/linter peer compatibility informed version selection. The manifest exposes local development, build and validation commands. Test frameworks are configured but there are no product tests; empty suites must not be reported as passed tests.

PostgreSQL binds to loopback and uses development-only credentials with a named volume. No paid services, model provider, hosted resources or testnet transactions are provisioned. Native Foundry remains a separate prerequisite. The internal source exports are for Next.js/tsx development; compiled cross-package server packaging must be addressed when real imports land.

## Contracts and setup

No domain/API contract changes. Both work-plan shared sections now list the same initialized stack. Follow app-local READMEs for ports and env handling. The current Docker engine is stopped and Foundry is unavailable on this host, so database startup and Solidity work are not verified by this scaffold.

## Validation

- `pnpm install --frozen-lockfile`: passed with all 10 workspace projects and no unresolved peer-dependency errors.
- `pnpm check`: passed TypeScript, ESLint and formatting checks, including after disabling generated Next.js AI rules.
- `pnpm build`: passed all eight JavaScript app/package builds; empty Foundry workspace excluded.
- `pnpm dev`: all three apps started; browser inspection confirmed both starter pages, and GET `/health` returned the starter response. Processes were stopped after verification.
- `docker compose config --quiet`: passed configuration validation. Database startup not tested because the local engine is stopped.
- Documentation links, matching shared-contract sections and unchanged partner checklist SHA256 verified. `git diff --check` passed.
- Install reported deprecated transitive packages in wallet/Drizzle dependencies; no claim of a security audit or completed wallet integration. Strict peer resolution remains enabled.

No product tests or Solidity tests exist yet. Foundry is unavailable on this host. These limits are documented rather than presented as passing integration checks.

## Next actions

- Both: agree domain schemas and run the real partner-dependency spike before feature implementation.
- djay: build participant/runtime behavior within the initialized packages; select a no-charge model arrangement.
- sam: implement API storage/orchestration and real identity/account integration; install Foundry when starting Solidity work.
- Both: select verified no-charge live-demo hosting later. Preserve the zero-spend requirement and separate scaffolding from completed features.
