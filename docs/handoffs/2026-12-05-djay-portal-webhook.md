# Row 3: the receiving portal takes Leash's webhook and unlocks the challenge

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/20
Base: `main` at `51942fb` (PR #19 merged)

## Significant change notice

**What changed:** the sample portal gets a webhook endpoint, a challenge page and its own Postgres store. It creates a `portal` schema in whatever database `PORTAL_DATABASE_URL` points to.

**Impact:** no API, shared contract or Leash schema change. Until the new variables are set, the hosted portal answers webhooks with 503 and Leash retries (up to eight attempts).

**Action required (sam, hosted portal):** set `LEASH_ORGANIZATION_ID` and `PORTAL_DATABASE_URL` on the `onleash-portal` Vercel project. A Supabase pooler URL works; ideally use a role that can only use the `portal` schema. Then send one real request with `webhook_url` set to `https://onleash-portal.vercel.app/api/leash/webhook`.

## Summary

- `POST /api/leash/webhook` verifies the signed delivery and the signed result inside it, then runs the same admission checks as the paste form. It records the decision and unlocks the challenge only when admission is eligible.
- `/challenge/<request_id>` shows "Unlocked." with a demonstration brief, or "Locked." with the reason, or that no verified result has arrived yet.
- Decision: the user chose Postgres over in-memory storage. A result is only fresh for five minutes, so the unlock has to be recorded when the delivery arrives; serverless memory doesn't survive between instances.

## Detailed work completed

- `src/server/trust.ts` and `src/server/admission.ts`: JWKS fetching, report verification and the admission evaluation, moved out of `verify.ts` so the paste form and the webhook share one policy. The evaluation now returns a status (`eligible`, `withheld`, `not_evaluated`, `error`) as well as the existing message. The paste form's output is unchanged.
- `src/server/webhook.ts` (`receiveWebhook`), wrapped by `src/app/api/leash/webhook/route.ts`:
  - **Checks, in order:** size cap (600 KB), outer signature against the trusted API's keys, signed `delivery_id` against the `Leash-Delivery-Id` header, organization against `LEASH_ORGANIZATION_ID`, already-processed delivery IDs, inner report verification, admission.
  - **Status codes follow the retry contract:** 503 only when a retry can help (store missing, keys, chain evidence or store unavailable). 400, 401 and 403 are final. A stale or ineligible report is acknowledged with 200 and stays locked.
- `src/server/store.ts`:
  - Postgres store with `deliveries` and `unlocks` tables, created in its own schema on first use.
  - One connection, no prepared statements, so either Supabase pooler works. TLS is pinned to the Supabase root CA, copied into `supabase-ca.ts` because Vercel functions can't read the API's cert file.
  - A decision for an older signed run never overwrites a newer one.
  - Memory store for local development only; in production, without a URL, the receiver refuses deliveries.
- `src/app/challenge/[requestId]/page.tsx`: the challenge page.
- Docs: portal README ("Webhook receiver"), `.env.example`, `docs/required-configuration.md`, `docs/vercel-deployment.md`, and the `djay.md` row 3 status and next steps.

## Contracts and setup

- New portal env: `LEASH_ORGANIZATION_ID`, `PORTAL_DATABASE_URL`, `PORTAL_DATABASE_SCHEMA` (default `portal`).
- New portal dependency: `postgres` 4.2.0, pinned exactly; the same version the API uses.
- No change to the API, `packages/shared` or the Leash migrations.
- `tsconfig.tests.json` now excludes `apps/sample-portal/**`, as it already did for `apps/web`. Turbopack can't resolve `.js` specifiers to `.ts` files, so the portal keeps extensionless imports, and its own Bundler-mode `typecheck` covers its tests.

## Validation

- `vitest run` (whole repository): 171 passed, 48 skipped (database suites without `TEST_DATABASE_URL`).
- New `test/webhook.test.ts` (5 tests):
  - Eligible delivery unlocks once, and redelivery is acknowledged as a duplicate.
  - Forged, altered-header, foreign-organization and malformed deliveries are rejected and nothing is recorded.
  - 503 cases for missing store, keys down and chain error, then a retry with the same bytes succeeds.
  - Ineligible and stale reports stay locked.
  - An older run can't overwrite a newer decision.
- New `test/store.test.ts`: passed against real Supabase Postgres through the pooler with TLS. It uses a temporary schema that the test creates and drops; `leash` and `leash_djay` were not touched.
- ESLint, Prettier and the type checks are clean. The portal production build lists `/api/leash/webhook` and `/challenge/[requestId]`.
- Local preview: the challenge page renders its "no result yet" state, and the webhook answers 503 `receiver_not_configured` without `LEASH_ORGANIZATION_ID`.
- **Not done:** a real delivery from the API's outbox. Delivery needs public HTTPS on port 443 and the hosted configuration above.

## Limitations and next actions

- **sam:** configure the hosted portal and send one real delivery. That confirms row 3's "Done when" and M2.
- Anyone who knows the request ID can open the challenge page. The brief is demonstration content.
- Processed delivery IDs and decisions are kept indefinitely; they are small, one row each.
- **Next for djay:** the approval previews in the participant flow, then the runtime receipt tool.
