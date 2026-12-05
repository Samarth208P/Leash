# Public policy rejection published to the evidence page

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/37
Base: `main` at `a3a9356` (PR #36 merged)

## Significant change notice

None. No transaction was signed or sent, and there is no code, API, contract, env, dependency or database change. Only the published record, one test and documentation change.

## Summary

Sam broadcast the public rejection and posted its fields on PR #35. This PR checks it independently on Sepolia and publishes it. The evidence page and dashboard now show both mined outcomes. Only the video, the Builder Feedback Form and the ETHGlobal submission remain.

## Detailed work completed

**The rejection.** [`0x7e8dc19f…e91e`](https://sepolia.etherscan.io/tx/0x7e8dc19f7f03bf03c88971aa54847cab36816559b67154cc3dccf1b3aaeae91e), block 12277394, 110,483 gas, fee 1,714,475,194 wei.

**How it was checked.** Sam posted five fields, not the full `prove-rejection.mjs` result file. I built the input for `publish-rejection.mjs` from those fields, the live record (request, account, executor, broadcaster), the receipt selector and the block hash read from chain. The script then trusted none of it:

- the receipt is `reverted`, in block 12277394, with a fee equal to the posted one;
- the transaction is from the broadcaster to the governed account, with zero value;
- replaying the same calldata at that block reverts with `TargetNotWhitelisted` for the operator address as target.

Because the block hash came from chain, its check is not independent here. The others are. 18 blocks had passed, so the public RPC could still replay it.

**`docs/deployments/onleash-policy-rejection.json`.** Now `mined_rejection`, written by the script.

**`apps/web/test/chain-evidence.test.ts`.** The "no rejection yet" test now expects the published record.

**Docs.**

- `FEEDBACK.md`: the rejected action, a gas row, and the item removed from "Not covered yet".
- `PARTNER_REQUIREMENTS.md`: G2 ticked with both transactions; the video item no longer waits on the rejection.
- `README.md`: the sponsor-demo row and the integration paragraph link the rejection.
- `docs/submission.md`: the rejected-action link filled in.
- `docs/demo-video-script.md`: the rejection has run.
- `djay.md`: the rejection row removed from "Still open"; the feedback row now says only the form is left.

## Validation

- `publish-rejection.mjs` against Sepolia: passed and wrote the record.
- Web evidence tests (8), `publish-rejection.test.mjs` (3), `pnpm lint`, Prettier and `next build`: pass.
- Browser, local `/evidence`: the rejected card shows "Rejected · mined", the transaction link, block 12277394, `TargetNotWhitelisted` and the operator target. There were no console errors from this load.

Not checked yet: the hosted page, which updates after merge and deploy.

## Remaining

The 2–4 minute video, the Builder Feedback Form, then the ETHGlobal submission.
