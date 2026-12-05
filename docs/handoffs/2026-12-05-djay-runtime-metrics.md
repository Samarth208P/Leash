# M4: runtime metrics for each qualification request

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/21
Base: `main` at `15258b6` (PR #20 merged)

## Significant change notice

**What changed:** a new read-only API route, `GET /v1/agent-requests/{id}/metrics`, and a new schema in `packages/shared`, `runtimeMetricsSchema`. Both are additions.

**Impact:** no change to existing routes, signed payloads or migrations.

**Action required:** none. sam, please review the shared schema.

## Summary

- **API:** computes setup time, health-check latency, run duration and cost from records Leash already keeps. No new writes and no migration.
- **Dashboard:** the request page gets a "Runtime metrics" card.
- **djay.md:** the two approval previews were already in the participant flow from sam's PR #13, so that item is marked done.

## Detailed work completed

- `packages/shared/src/metrics.ts`: `runtimeMetricsSchema` and its `RuntimeMetrics` type. Every duration is milliseconds or `null` (not yet measured).
- `apps/api/src/metrics.ts` (`runtimeMetrics`):
  - `participant_ms`: request `created_at` to the first `check_runs.created_at`.
  - `setup_ms`: from then to `agents.created_at`.
  - `health_check`: the newest `runtime` outcome's `detail.latency_ms`.
  - `run_ms`: the latest completed run's `completed_at - created_at`.
  - `sample_task_ms`: the newest `sample_task` outcome's `detail.duration_ms`.
  - `cost`: `0` / `measured` for `provisioned` agents. For `connected` agents it is `null` / `unknown`; external costs are never estimated or self-reported.
- `apps/api/src/app.ts`: the route, scoped to the organization through the same `owned` check as the request detail.
- `apps/web`: `metrics()` in `src/lib/organizer.ts`. `RequestRecord` loads it next to the detail and shows the `Metrics` card (request view only, not the evidence report), with unknown values labeled as such.
- Docs: `docs/api-contract.md` and `djay.md` (M4 row, milestones, next steps).

## Contracts and setup

- Additions only: the route and the shared schema.
- Metrics aren't signed and aren't evidence.

## Validation

- Type checks, ESLint and Prettier are clean.
- New `api.test.ts` test, run against real Postgres in a temporary schema. It checks:
  - Null metrics before the participant finishes.
  - Measured values after a run.
  - `$0` cost for a provisioned agent.
  - 404 for another organization and 401 without a key.
- Local end to end:
  - Seeded one request into djay's private `leash_djay` schema through the API's own routes and worker, with stand-in check adapters.
  - The running API returned plausible values: participant 3.9 s, setup 2.3 s, health check 184 ms, run 4.3 s, research task 2.3 s, cost $0.
  - `leash_djay` was migrated to 0003 to start the API; the shared `leash` schema was not touched.
- Dashboard: the request page renders the "Runtime metrics" card in its grid, checked in the preview in its no-key state. **Not done:** the filled-in state; the seeded organization key stays in the scratchpad and was never put into chat.

## Limitations and next actions

- **Not measured:** time inside the participant's wallet or GitHub screens, and model cost (there is no model). Real chain costs from the receipt tool would also need adding once it exists.
- **No organization-wide summary.** Metrics are per request.
- **Next for djay:** the runtime receipt tool design with sam.
