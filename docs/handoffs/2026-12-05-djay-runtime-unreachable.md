# Rows 5–6: accept the managed runtime, report unreachable probes

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/18
Base: `main` at `63af758` (PR #17 merged)

## Significant change notice

None to wire formats or storage. The `runtime` check can now return `unreachable`, which the shared contract already allowed. Before, a failed probe returned `unavailable: check_failed`.

## Summary

- **Decision:** djay accepts sam's managed runtime (PR #13) as the delivery of `djay.md` rows 5 and 6, instead of the Docker, model and private-repository design described there.
  - One runtime process serves per-request A2A endpoints with derived Ed25519 keys.
  - `repo-summary-v1` is checked by an independent reread of the public README.
  - Not built: a model, per-agent containers, private repositories. They can be added later if needed.
- **Fix:** a failed runtime probe is now an observation. `runtime` returns `unreachable` when the endpoint refuses the connection, times out or answers with an HTTP error. That matches row 6's "Done when".
- **`djay.md`:** gains a dated status table for rows 1–6, refreshed milestones and the next steps.

## Detailed work completed

- `apps/api/src/services/runtime.ts` (`performRuntimeCheck`):
  - The job request is wrapped for the `runtime` check only.
  - A network failure gives `unreachable` with `reason` `connection_failed`, or `timeout` when the 12-second limit hits.
  - A non-2xx response gives `unreachable` with `reason: http_error` and `http_status`.
  - The probe's `latency_ms` is recorded.
  - **Unchanged:** a cancelled operation (the worker's own signal) still throws. `agent_control` and `sample_task` failures behave as before. A bad signature still gives `failed`.
- `apps/api/test/runtime.test.ts`: new tests for a live probe (`reachable`), a refused connection, HTTP 503, cancellation, and a sample-task network failure that must not become a runtime result.

## Contracts and setup

None.

## Validation

- `pnpm exec vitest run packages/agent/test apps/api/test/runtime.test.ts`: 11 passed. That is 4 existing qualification tests, 5 new probe tests and 2 agent package tests.
- Full checks: see the PR.

## Limitations and next actions

- **No model, no per-agent containers, no private repositories.** Revisit if a sponsor or the demo needs them. Each needs free-tier setup: a Gemini key, Docker Desktop.
- **Next for djay:** the portal webhook (row 3), the approval previews in the participant flow, the runtime receipt tool, and a review of sam's PR #13 screens and contract.
