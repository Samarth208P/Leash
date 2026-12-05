# djay.md: status after PR #25

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/32
Base: `main` at `18848c1` (PR #31 merged)

## Significant change notice

None. Documentation only.

## Summary

The Part 1 status table in `djay.md` now reflects sam's PR #25:

- **Row 1:** wallet reconnection and the separate approvals are added. The live run signed through a local signing process, so a run with a browser wallet is still to confirm.
- **Row 3:** a real signed delivery reached the hosted portal and unlocked the challenge.
- **Row 4:** the roster is built and `team_membership` works.
- **Row 5:** the receipt tool is built, and its signer is chosen explicitly.

The "Still open" table drops the roster, the receipt tool, the hosted delivery and M2, which ran live on Sepolia. Three items remain:

- a browser-wallet run;
- a public rejected action on Sepolia;
- the demo and the sponsor submission.

No code is left in Part 1.

The shared-contract section and sam's "Organization launch task" section are unchanged.

## Validation

Prettier: pass. Each claim was checked against sam's handoffs and the code: the roster in `packages/operator` and the dashboard, `LEASH_RECEIPT_SIGNER` in `apps/api`, and both deployment evidence files.
