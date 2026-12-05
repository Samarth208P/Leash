# Rejection publishing, checklist status and submission draft

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/36
Base: `main` at `d599a9f` (PR #35 merged)

## Significant change notice

None. There is a new operator script, but no API, contract, env, dependency or database change. No transaction was signed or sent. The web build now also reads `docs/deployments/onleash-policy-rejection.json`.

## Summary

This assumes sam runs the public rejection. After that, one command publishes it and the evidence page updates; then only the video and the forms remain.

## Detailed work completed

**`packages/identity/scripts/publish-rejection.mjs`** (new). It takes the result file from `prove-rejection.mjs --broadcast` and trusts nothing in it:

- **Checked against the live record:** the result is a verified public rejection for the same request, account, executor, broadcaster and forbidden target (the operator), with `TargetNotWhitelisted`.
- **Re-read from Sepolia:**
  - the transaction reverted, in the stated block, with the stated fee;
  - it was sent by the broadcaster to the account, with zero value.
- **Replayed at its block** through the existing `requireWhitelistRejection`, so the exact Bloxchain revert must reappear.
- **Written out:** only the public fields go into `docs/deployments/onleash-policy-rejection.json`. If a different rejection is already published, the script refuses to overwrite it.
- **Errors:** it prints only its own check messages. A provider error can contain a private RPC URL, so those are reported as "chain read failed".

**`docs/deployments/onleash-policy-rejection.json`** (new). It says `not_run` for now: a status record, with no placeholder transaction.

**`apps/web/src/lib/chain-evidence.ts`.** `parseRejection` reads that record:

- `not_run` gives the "not run yet" card;
- a mined record must match the request and account and be well formed, or the build fails.

**`PARTNER_REQUIREMENTS.md`.** Eight items are ticked, each with linked evidence:

- all four ENS items;
- the ParticleCS account and repository items;
- G0 and G1.

The video, the form and submission, G2 (the rejection) and G3 stay open, with notes on what each waits on.

**`docs/submission.md`** (new). A draft of the ETHGlobal text: description, how it's made, links, a section for each sponsor and honest limitations. The places for the video, the rejection link and the form date are marked.

## Steps for sam (updated)

1. Run `prove-rejection.mjs` `--prepare`, then `--broadcast`, as in [the submission-prep handoff](2026-12-05-djay-submission-prep.md#steps-for-sam).
2. Soon after it is mined, run `node packages/identity/scripts/publish-rejection.mjs <result.json>`. Replaying an old block needs an archive RPC, which you can set with `LEASH_SEPOLIA_RPC_URL`.
3. Commit the updated `docs/deployments/onleash-policy-rejection.json`. The evidence page and dashboard then show the mined rejection.

## Validation

- **New `publish-rejection.test.mjs`** (3 tests, 19 refusal cases): one valid mined record; results that don't match the live record; and chain mismatches, including a wrong revert and a provider error. It is part of `pnpm test:rejection`.
- **Web tests** for `parseRejection` (3 more); all web tests pass.
- **Full `pnpm test`:** all node suites pass, and vitest reports 317 passed with 73 real-database tests skipped.
- `pnpm lint`, Prettier and `next build`: pass.
- **Browser:** `/evidence` was checked at 1440×900 with a temporary local mined record that used obviously fake values. The rejected card rendered with its transaction link, the revert and the target, and the console had no errors. The record was restored to `not_run` before committing.

Not exercised: `publish-rejection.mjs` against a real mined rejection, since none exists yet.
