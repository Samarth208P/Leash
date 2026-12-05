# Judge-facing README showcase

Date: 2026-12-05 IST. Owner: sam. Branch: `sam`. Status: ready_for_review.

## Summary and scope

Replaced the contributor-first README with a product showcase for judges and visitors: the problem, owner/organization benefits, hosted walkthrough, integrations and inspectable evidence. Added a restrained SVG masthead and authorization sequence diagram, plus a Mermaid qualification graph. Scope is README and documentation artwork only; no runtime, product contract, deployment, dependency or migration changes.

Synced clean sam with origin/sam and fast-forwarded origin/main to a90af28 before editing. Read current plans and relevant platform, sponsor, deployment, receiver and metrics handoffs. PR #13 is merged with no unresolved inline review threads; its earlier prose is historical.

## Decisions and completed work

- Use a white/slate palette with a single blue accent, compact wordmark and explicit authorization sequence in repository-owned SVGs with accessible titles and descriptions.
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

## Visual revision after user review

The user rejected the initial artwork as generic. Replaced the decorative ribbon, sticker and button with a compact typographic masthead and simple blue mark. Replaced three colored cards with a sequence diagram: owner consent, receiving-app authorization request, Leash decision and app enforcement. Read frontend-design skill for the revision. No product behavior changes.

Rendered the final pair together at 900px README width using Playwright/headless Edge and visually inspected the screenshot. All 36 relative links/assets still resolve; git diff --check passed. Runtime tests not applicable to this SVG/documentation revision.

## Final simplification after visual feedback

User rejected the revised masthead/sequence artwork too. Removed both SVG assets and the image banner. README now opens with a native Markdown title, one-line description and ordinary links. Replaced the large sequence image with a compact four-step Mermaid flow; the authorization/revocation detail is readable text below it. No custom logo, decorative graphics or image-based text remains.

Validation: all 34 local README links resolve, no SVG references remain, and git diff --check passes. Mermaid source reviewed; GitHub rendering not independently verified. This supersedes the earlier artwork descriptions and screenshot checks. Scope remains documentation only.
