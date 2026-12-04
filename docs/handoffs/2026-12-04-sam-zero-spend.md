# Zero-spend technology constraint

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: sam / `sam`
Status: ready_for_review; included with starter; consult PR/Git for final status
PR: https://github.com/Samarth208P/Leash/pull/3

## Significant change notice

**Please take note — significant change:** the project must cost no real money. **Impact:** model, hosting, database, RPC and identity setup must fit local/free resources. **Action required:** both contributors verify service limits and no-charge behavior before integration; do not buy credits or use paid fallback.

## Summary and detailed work completed

Updated `IDEA.md`, `contributing.md` and `README.md` with the user's zero-spend constraint. Replaced the earlier pilot-budget wording. Free-tier exhaustion pauses work or uses an agreed free alternative; it never enables automatic paid upgrades. Existing coding-assistant access is not evidence of free application inference. Faucet-funded testnets take priority over the optional mainnet bonus. The partner checklist is unchanged.

## Contracts and setup

No code, dependencies, deployments or API contracts changed. Model provider and live-demo hosting remain undecided. Additional stack choices proposed in chat have not been finalized by this change.

## Validation

Documentation diff check only; runtime tests do not apply. No service pricing or quota claims are made, and no free provider has been verified in this change.

## Next actions

Both contributors: choose and verify genuinely no-charge model/runtime and public-demo arrangements during the dependency spike. Keep real sponsor integration requirements; a mock is not a substitute for a working demo.
