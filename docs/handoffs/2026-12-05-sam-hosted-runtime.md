# Hosted bounded research runtime

Date: 2026-12-05 (Asia/Calcutta)
Owner / branch: sam / `sam`
Status: proposed; implemented locally, not deployed or merged by this lane
PR: coordinated with the connected-platform change; root handoff records its review URL

> **Please take note — significant change:** the API deployment can serve bounded managed research through a separate HTTP function. **Impact:** runtime secrets and the API routing configuration must be reviewed before deployment. **Action required:** configure the independent research identity seed privately, redeploy, verify health and a signed task, and retain human review before merge. The shared API project refuses receipt-executor custody.

## Completed work

- `packages/agent/src/server.ts` separates the bounded protocol service from its standalone Node transport. The hosted and standalone transports use the same job authorization, deterministic request identity, signature and receipt policy implementation.
- `packages/agent/src/hosted.ts` exposes Vercel's documented Web Request handler, preserving raw streamed-body enforcement. Runtime settings initialize lazily and recover after failed initialization. Missing configuration returns a generic 503; the handler opens no listener, creates no polling loop and uses no database credentials.
- `api/runtime.mjs` and `vercel.api.json` route `/agents/*` and `/runtime/health` to the runtime with a 15-second function cap. The existing API and durable worker retain their responsibilities. No additional daemon is configured.
- The runtime health check proves configuration initialization only. Qualification, GitHub account authorization, ENS publication and governed-account readiness remain separate evidence.
- Hosted initialization rejects `LEASH_RUNTIME_EXECUTOR_SEED` even when every signer setting is present. Project-wide environment variables are shared with API functions and the worker, so this deployment is not an isolated signing boundary. Receipt signing remains available only through a separately isolated standalone runtime. The common API receipt-address setting alone does not enable signing.
- Standalone startup validates settings without logging secret-bearing validation errors and handles shutdown signals. Upstream research is cancelled when its HTTP caller disconnects.
- GitHub transport rejects redirects, caps streamed JSON at 1 MiB and cancels rejected responses. HTTP 429 and HTTP 403 with rate-limit headers yield `unavailable: github_rate_limited`, preserving ordinary forbidden responses as failures. Provider bodies and secrets are never surfaced in outcomes.
- Module READMEs and the runtime environment example document setup, ownership boundaries, replay/concurrency limitations and free-tier constraints.

## Validation

- `pnpm exec vitest run packages/agent/test packages/github/test apps/api/test/runtime.test.ts`: **57 passed**, six files. Includes hosted initialization/recovery, signed probe/replay, malformed settings, executor-custody rejection, raw-body limits, concurrent capacity/recovery and GitHub quota/transport cases.
- `pnpm exec vitest run apps/api/test/platform-runtime.test.ts`: **5 passed**. Actual HTTP runtime plus `createPlatformRuntime` proves registration and execution together, with only GitHub upstream responses replaced by pinned fixtures. Tests reject foreign origins/agent paths before any credential leaves the API, changed runtime signing identity, and an authentically signed summary that differs from the independent source.
- `pnpm --filter @leash/agent build`, `pnpm --filter @leash/github build`: passed.
- `pnpm --filter @leash/agent typecheck`, `pnpm --filter @leash/github typecheck`, `pnpm exec tsc -p tsconfig.tests.json`: passed.
- `pnpm exec eslint packages/agent packages/github`, scoped Prettier and `git diff --check`: passed.
- A local invocation of the compiled hosted handler performed actual public GitHub reads for `Samarth208P/Leash` at commit `c0a508e66636fd725f6351ce84836de691bfa0a3`. Its Ed25519 proof verified and an independent README reread matched. This was a local handler rehearsal using disposable secrets, not a hosted deployment, participant GitHub authorization, portal admission or chain evidence. The per-run result hash is not a published receipt.
- `pnpm demo:local`: passed against loopback Docker PostgreSQL and a read-only public Sepolia fork, using generated disposable wallets. The receiver accepted all seven requested checks and the signed result; the permitted receipt and forbidden-target rejection passed in fork state, along with separate approvals and replay rejection. Local evidence: `.leash/demo/d3e27516-7821-4ec1-aa60-d73cb4980f3d/README.md` and `evidence.json` (ignored artifacts). Forge 1.5.1-stable was found in `%USERPROFILE%/.foundry/bin` and added to this command's PATH only; despite the older documentation naming 1.10.1, this installed toolchain completed the rehearsal. No hosted database, private wallet configuration or public broadcast was used.

## Provider evidence and operating limits

Checked 2026-12-05: [Vercel Node/Web handler documentation](https://vercel.com/docs/functions/runtimes/node-js), [function limits](https://vercel.com/docs/functions/limitations), [Hobby plan](https://vercel.com/docs/plans/hobby), and [GitHub rate-limit behavior](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

Hobby function allowances currently include 4 active CPU-hours, 360 GB-hours and one million invocations monthly. Quota exhaustion can pause service. No paid fallback, new hosted provider, model API or availability guarantee is introduced. The free fallback is the same standalone runtime on existing hardware, with securely provisioned server-only configuration.

The eight-job concurrency bound and nonce replay cache are per instance. Cross-instance replay may repeat a public read/research response while its short authorization is still valid; it cannot expand signed scope. Durable application leases govern workflow retries. Public cards for valid UUIDs do not prove enrollment. This is a bounded public README researcher, not a model agent, private-repository worker or arbitrary-code sandbox.

## Remaining work and rollback

Sam: deploy reviewed code with private research settings, verify actual routed requests and signed results, and retain production evidence in the main handoff. GitHub OAuth client settings/participant callback and the separate chain authorities remain operational dependencies. Djay: review the integrated flow and shared contract before merge.

No secrets, paid services, public transactions or account permissions were changed by this lane. Roll back by removing the runtime routes/function or promoting a previous compatible API deployment; preserve the persistent agent seed and database history. Do not enable the receipt executor seed in the API project.
