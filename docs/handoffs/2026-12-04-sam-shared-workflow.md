# Shared product and collaboration workflow

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: sam / `sam`, assisted by Codex
Status: ready_for_review; check Git history and remote state for commit/push status; not merged
PR: https://github.com/Samarth208P/Leash/pull/2

## Significant change notice

**Please take note — significant change:** the work plans have new names and both assistants now share explicit collaboration rules. **Impact:** old file references and private-chat-only handoffs are no longer sufficient. **Action required:** djay/Claude and sam/Codex should read `contributing.md`, the common `IDEA.md`, and their renamed plan before the next implementation task. No application migration is required.

## Summary

- Consolidated the shared onboarding product and ENS/ParticleCS demo into `IDEA.md`.
- Renamed the work plans to `djay.md` and `sam.md`; repaired links and contributor naming.
- Added a root README, contribution rules, assistant entry points, PR template and this handoff system.
- Preserved `PARTNER_REQUIREMENTS.md` byte-for-byte from the earlier planning work.

## Detailed work completed

The common idea now describes the governed research-receipt flow directly instead of adding partner behavior only as a note above the earlier idea. It explains ENS discovery, operator/executor separation, successful receipt submission, on-chain rejection and signed admission evidence. It distinguishes the initial demo from deferred existing-agent and second-requester work, and labels the repository as planning-stage.

Both work plans retain their detailed implementation tables and matching shared-contract sections. Their names, reciprocal links and contributor labels now use djay/sam. Provisioning retry wording was corrected: retrying provisioning reuses resources, while refreshing checks must produce fresh observations. New account-policy and ENS-resolution schemas remain proposals to finalize during implementation, not implemented interfaces.

`contributing.md` defines persistent branches (`main`, `djay`, `sam`), focused PRs, one other-person review, merge commits, branch synchronization, naming, shared-file coordination, validation and documentation. It requires a short summary plus detailed completed-work explanation in PRs and repository handoffs. Critical/significant changes must show their impact and required teammate action prominently.

`AGENTS.md` and `CLAUDE.md` point to the same contribution guide. They do not introduce separate product rules. The PR template and handoff outline make those requirements repeatable. The handoff's pre-merge status is intentional: actual merge status and SHA belong in the final PR comment and Git history.

Follow-up clarification: local changes must be reviewed/checked and committed, then successfully pushed to the contributor's own remote branch before opening or updating the PR to `main`. Review fixes use that same branch and PR. Local-only edits must not be reported as available in the PR.

## Contracts and setup

No runtime code, package installation, API implementation, migrations or on-chain deployments were introduced. No GitHub default-branch/protection settings were changed. This documents `main` as the default policy and named working branches. The user authorized the push and subsequently requested merging this changeset into `main`; PR #2 records that merge. No independent reviewer approval is claimed. Consult the PR for final merge status.

## Validation

Validation for this changeset uses `git diff --check` and a Python documentation check: local Markdown links resolve with matching path case, renamed files exist and old ones do not, shared-contract sections match, and the partner document's SHA256 remains `D82179FB0A21E2E9BF8A90F88AF326918670FD3D23A7119BDA7AEF4889BCE38A`. The preserved partner checklist retains its historical contributor label; the README explicitly maps that label to sam. Runtime tests are not applicable to this documentation-only changeset.

## Limitations and next actions

- sam: complete the requested PR #2 merge and record the final merge SHA and teammate actions in the PR.
- djay: review scope and collaboration rules; after merge, sync `main` into `djay` and read the renamed plan in Claude.
- both: verify repository settings, coordinate the dependency spike, then finalize shared schema additions before implementation.
- Keep partner requirements unchanged unless explicitly refreshing them against current sponsor requirements. Do not infer integration completion from this planning PR.
