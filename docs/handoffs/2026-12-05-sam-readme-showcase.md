# Judge-facing README showcase

Date: 2026-12-05 IST. Owner: sam. Branch: `sam`. Status: ready_for_review.

## Summary and scope

Replaced the contributor-first README with a product showcase for judges and visitors: the problem, owner/organization benefits, hosted walkthrough, integrations and inspectable evidence. Added original SVG cover and connection diagram, plus a Mermaid qualification graph. Scope is README and documentation artwork only; no runtime, product contract, deployment, dependency or migration changes.

Synced clean sam with origin/sam and fast-forwarded origin/main to a90af28 before editing. Read current plans and relevant platform, sponsor, deployment, receiver and metrics handoffs. PR #13 is merged with no unresolved inline review threads; its earlier prose is historical.

## Decisions and completed work

- Keep the existing blue ribbon/pastel visual direction in lightweight repository-owned SVGs with accessible titles and descriptions.
- Lead with the product and demo; link contributor procedures and detailed setup instead of repeating assistant/workflow instructions.
- Separate recorded hosted connection evidence, real Sepolia parent registration, local-fork rehearsal and pending public sponsor qualification. No invented metrics, agent addresses, video or completion claims.
- Retain reproducible entry commands, versions, source links, expiry/quota limitations and resource enforcement boundaries.

## Validation

- Node filesystem check: all 36 README relative links and image paths exist.
- Both SVGs parsed and rendered in headless Edge through Playwright; screenshots visually inspected. Reduced flow heading size after inspection for more padding.
- `git diff --check`: passed.
- README diff and claims checked against source docs, dependency manifest and deployment manifest.
- Runtime suites not rerun for documentation-only changes. Mermaid source reviewed; GitHub rendering not independently exercised locally. Existing hosted walkthrough evidence is linked, not claimed as a new test.

## Handoff

No setup changes or teammate migration. Rollback by reverting this documentation commit. Djay reviews presentation and factual scope; sam handles follow-up edits. Public chain evidence and recording remain separate future work. Draft PR to main; do not merge automatically.

PR: https://github.com/Samarth208P/Leash/pull/25 (draft, unmerged).
