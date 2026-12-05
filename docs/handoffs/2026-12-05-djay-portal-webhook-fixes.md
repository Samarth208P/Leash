# Portal: webhook receiver fixes for issues #23 and #24

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/29
Base: `main` at `4eabc02` (PR #28 merged)

## Significant change notice

None. The change touches the sample portal's receiver only. No API, contract, env, dependency or database change. Sam: please review the result-verification semantics, as #23 asks.

## Summary

Fixes the two open portal bugs.

- **#23:** an authentic, newer run that failed a required check left an earlier challenge unlocked.
- **#24:** a delivery that arrived before the Sepolia RPC or receipt address was configured was stored as final, so it could never be evaluated.

## Detailed work completed

**`apps/sample-portal/src/server/admission.ts`**

- New `verifyAuthentic` checks that a report is authentic without judging it:
  - it is signed by Leash;
  - it is for this organization and request;
  - it is the request's latest run;
  - it is inside its validity window.

  It mirrors `verifyResult` in `@leash/identity`, minus the required-check loop. The identity package is unchanged.
- `evaluateAdmission` now checks the report's own completeness before the chain configuration. An incomplete run is ineligible however the receiver is configured. The paste form still shows "Not evaluated" for a complete report when configuration is missing.

**`apps/sample-portal/src/server/webhook.ts`**, in order:

1. **Authenticity.** If it fails, the reply is `200 report_not_accepted` and nothing is recorded, as before. Forged, misdirected, not-latest and expired results can therefore never change a decision.
2. **Qualification.** An authentic run whose required checks fail is recorded as a locked `withheld` decision, with reply `200 not_qualified`. It replaces an earlier unlock through the existing newer-run rule, and its delivery ID is deduplicated. An older failed run still cannot overwrite a newer decision. No chain read is needed for this case.
3. **Admission.** `not_evaluated` (no RPC, or a missing or invalid receipt address) now returns `503 receiver_not_configured` and records nothing, so Leash retries the same bytes. A retry after the configuration is fixed is evaluated normally.

**Definition of a stale but authentic report**

- If the report itself is expired, it is not accepted and nothing changes.
- If the report is current but a required check was observed too long ago, it is an authentic run that does not qualify, so the challenge is locked.

**`apps/sample-portal/README.md`** documents the new steps, the retry rule, and how to recover a delivery already consumed by #24: fix the configuration, then refresh the request. Each run is delivered under a new delivery ID.

## Validation

**New tests in `apps/sample-portal/test/webhook.test.ts`:**

- eligible, then a failed refresh: checks the reply, the stored decision and deduplication;
- an older failed run against a newer unlock;
- a forged inner signature, the wrong request, a run that is not the latest, and an expired result: none changes the decision or is recorded;
- a missing RPC, a missing receipt address and an invalid receipt address: each returns 503, records nothing, and recovers on retry;
- an ineligible report with no chain configuration stays final.

**Results:**

- Seven of the new tests fail on the previous code and pass now.
- Full `vitest`: 178 passed, 52 real-database tests skipped.
- Prettier, ESLint, `tsc` and the portal production build: pass.

Not exercised: a hosted delivery or the Postgres store (that test needs a database). The store code is unchanged.
