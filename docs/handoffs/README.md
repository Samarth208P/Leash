# Shared handoffs

One note per logical PR, named `YYYY-MM-DD-<author>-<topic>.md` using IST dates. Read relevant notes after syncing, then verify actual code, Git history and PR state. Notes capture changes, not an independent declaration that work has merged.

Use this outline:

```markdown
# Short change title
Date: YYYY-MM-DD (Asia/Calcutta)
Author / branch: djay or sam
Status: proposed / ready_for_review
PR: not created yet, or real URL

## Significant change notice
What changed, impact, action required; or none.

## Summary
What this changeset introduces, in a few bullets.

## Detailed work completed
Behavior, meaningful paths, before/after and decisions with reasons.

## Contracts and setup
API/types/schema/env/dependency/deployment changes; or none.

## Validation
Exact commands/manual steps, observed results, missing checks and why.

## Limitations and next actions
Incomplete work and next owner; what the next assistant must preserve.
```

Set the real PR link before merge when available. The PR's final merger comment records the merge SHA and shipped status; do not create a recursive documentation-only PR just to mark a note merged. Do not include private chat transcripts or secrets.

Current notes:

- [2026-12-06 — djay — new logo: the strap-loop mark](2026-12-06-djay-logo.md)

- [2026-12-06 — djay — README in the site's design](2026-12-06-djay-readme-design.md)

- [2026-12-06 — djay — agent platform UI: wallet status, dialogs, buttons, selects](2026-12-06-djay-platform-ui.md)

- [2026-12-06 — djay — final end-to-end check and frontend polish](2026-12-06-djay-frontend-polish.md)

- [2026-12-05 — djay — public policy rejection published](2026-12-05-djay-rejection-published.md)

- [2026-12-05 — djay — rejection publishing, checklist and submission draft](2026-12-05-djay-rejection-publishing.md)

- [2026-12-05 — djay — submission prep: feedback, video script, rejection check](2026-12-05-djay-submission-prep.md)

- [2026-12-05 — djay — djay.md trimmed to what is needed](2026-12-05-djay-trim-plan.md)

- [2026-12-05 — djay — allowed and rejected onchain outcomes](2026-12-05-djay-onchain-outcomes.md)

- [2026-12-05 — djay — djay.md status after PR #25](2026-12-05-djay-status-after-pr25.md)

- [2026-12-05 — djay — bootstrap test checks reviewed bytes](2026-12-05-djay-bootstrap-test-ci.md)

- [2026-12-05 — djay — djay.md status update](2026-12-05-djay-status-update.md)

- [2026-12-05 — djay — portal webhook fixes (#23, #24)](2026-12-05-djay-portal-webhook-fixes.md)

- [2026-12-05 — djay — Slush-style redesign with our own 3D art](2026-12-05-djay-slush-redesign.md)

- [2026-12-05 — djay — web motion and custom controls](2026-12-05-djay-motion-and-controls.md)

- [2026-12-05 — djay — dashboard organization session](2026-12-05-djay-dashboard-session.md)

- [2026-12-05 — djay — platform sessions and token revoke](2026-12-05-djay-platform-sessions.md)

- [2026-12-05 — djay — roster proposal](2026-12-05-djay-roster-proposal.md)

- [2026-12-05 — djay — receipt tool proposal](2026-12-05-djay-receipt-tool-proposal.md)

- [2026-12-05 — djay — M4 runtime metrics](2026-12-05-djay-runtime-metrics.md)

- [2026-12-05 — djay — portal webhook and challenge unlock](2026-12-05-djay-portal-webhook.md)

- [2026-12-05 — djay — platform decision limit and cleanup](2026-12-05-djay-platform-limits.md)

- [2026-12-05 — djay — rows 5–6 runtime acceptance](2026-12-05-djay-runtime-unreachable.md)

- [2026-12-05 — sam — reusable agent connections](2026-12-05-sam-agent-platform.md)

- [Identity and governed receipts](2026-12-04-sam-identity-governance.md)
- [2026-12-04 — djay — RainbowKit wallet connection](2026-12-04-djay-rainbowkit.md)

- [2026-12-04 — djay — sample portal restyle](2026-12-04-djay-portal-restyle.md)

- [2026-12-04 — djay — Scout frontend restyle](2026-12-04-djay-slush-restyle.md)

- [2026-12-04 — djay — consent and GitHub verification](2026-12-04-djay-consent-github.md)

- [Local identity and governed-account MVP](2026-12-04-sam-local-identity-mvp.md)

- [2026-12-04 — sam — backend migration readiness](2026-12-04-sam-migration-readiness.md)

- [2026-12-04 — sam — onleash integration](2026-12-04-sam-onleash-integration.md)

- [2026-12-04 — sam — worker isolation](2026-12-04-sam-worker-isolation.md)

- [2026-12-04 — sam — backend and identity](2026-12-04-sam-backend.md)

- [2026-12-04 — djay — participant setup flow](2026-12-04-djay-participant-flow.md)

- [2026-12-04 — sam — workspace starter](2026-12-04-sam-starter.md)

- [2026-12-04 — sam — zero-spend constraint](2026-12-04-sam-zero-spend.md)

- [2026-12-04 — sam — shared workflow](2026-12-04-sam-shared-workflow.md)
