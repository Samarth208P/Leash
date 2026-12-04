# Contributing to Leash

These rules apply equally to djay, sam, Claude and Codex. Both people own the product; assistants support their work. Keep Leash focused on the shared onboarding flow and the ENS/ParticleCS requirements. Routine work within the agreed plan can proceed; surface changes to that plan rather than silently inventing a different product.

## 1. Read context before editing

At a fresh session, after pulling another person's work, or after an AI context reset:

1. Read `README.md`, this file, `IDEA.md`, `PARTNER_REQUIREMENTS.md`, and the relevant `djay.md` / `sam.md` plan. Read both plans when changing shared behavior.
2. Inspect the current branch, working-tree changes, recent commits and affected code. Preserve existing uncommitted work; do not reset, overwrite or stash someone else's changes without coordination.
3. Read relevant handoffs in `docs/handoffs/`, then the linked PR description and unresolved review discussions. Fetch remote state when available. If remote context is unavailable, say so and do not claim the checkout is current.
4. State the current objective, scope, owner, dependencies and intended validation in a short task update. Check for overlapping work before editing shared files.

`IDEA.md` owns product intent; `PARTNER_REQUIREMENTS.md` owns sponsor acceptance; work plans own the division of tasks; code and test evidence show actual implementation. Chat history is not a shared source of truth. If these disagree, identify the discrepancy and resolve it in the affected docs/PR; do not quietly choose the most convenient interpretation.

`AGENTS.md` and `CLAUDE.md` only direct assistants here. Do not maintain separate Codex-only and Claude-only product rules. Never copy secrets, private prompts or entire chat transcripts into repository context.

## 2. Branches and the daily loop

| Branch | Purpose | Writer |
| --- | --- | --- |
| `main` | Default branch; reviewed integration state and demo baseline | PR merges |
| `djay` | djay's active implementation | djay with Claude |
| `sam` | sam's active implementation | sam with Codex |

- Work on your named branch. Do not push to the other person's branch or directly to `main`. Do not silently switch branches in a shared working directory while another process is editing it.
- **Required order: local changes → review/check and commit locally → push to your own remote branch → open or update the PR to `main`.** djay pushes to `origin/djay`; sam pushes to `origin/sam`. Confirm the push succeeded before opening the PR or reporting its changes as available for review. Follow-up fixes are committed and pushed to the same personal branch, updating the existing PR; local-only edits are not part of that PR.
- Keep one focused active PR per named branch. Extra commits on that branch also enter its open PR, so finish the current scope before adding unrelated work. Use a separate checkout when simultaneous local tasks would interfere.
- Before a task, fetch and inspect `origin/main` and your remote branch. With a clean or intentionally committed worktree, fast-forward to your remote branch where possible, then merge `origin/main` into your branch. Resolve divergence deliberately; do not force-push or discard commits.
- Open a draft PR early for overlapping or substantial work, base `main`, head `djay` or `sam`. Record the intended file areas and dependencies. Bring proposals into the repository even if first discussed in chat.
- Review your own diff, run relevant checks, update docs/handoff, then request review from the other human. Their AI can assist; an AI-generated approval is not the other person's approval.
- Use a **merge commit** for these persistent branches. Avoid squash/rebase merges that leave old branch commits to reappear in future PR comparisons. After merge, sync `origin/main` back into both personal branches before the next task. Do not automatically delete `djay` or `sam`.
- If two PRs touch the same contract, agree the order. Merge the prerequisite first, sync the second branch, and rerun affected checks. Do not base permanent integration on unmerged peer code without documenting that dependency.

Repository settings to configure/verify: default branch `main`, one other-person approval, resolved conversations, stale-review dismissal for new changes, and passing relevant CI once it exists. Disallow force pushes/deletion on `main`. Keep merge commits enabled and persistent branches intact. This file is policy, not proof that GitHub settings or CI are configured. Do not require two approvals in a two-person team: the author cannot supply the second one.

## 3. Coordinate ownership and shared changes

**Technology budget: zero real-money spend.** Both contributors and assistants must choose free/open-source tools on existing hardware or verified free tiers. Do not purchase infrastructure, API credits, domains, mainnet transactions or test tokens. No automatic paid fallback, billable overages or trials that convert to paid plans. Before adopting a hosted service or model provider, verify its current limits, deployment compatibility and no-charge behavior; record that evidence and a free fallback in the PR. At quota exhaustion, stop that operation or switch to an agreed free option. Existing developer assistants do not imply a paid model API is available to the application. Use faucet-funded testnets; the ENS mainnet bonus does not override this budget. The preserved partner checklist describes external requirements, not permission to spend.

Use a small task list (issue, draft PR or work-plan entry): owner, goal, acceptance check, affected paths, dependency and status (`planned`, `in_progress`, `blocked`, `ready_for_review`, `merged`). One person owns a task at a time, but both may review and change any part of the project.

Before modifying shared types, API fields, signing formats, database schema, deployment configuration or another person's active files, post the proposed change in the task/PR and coordinate its implementation order. Routine isolated fixes do not need a separate design ceremony. Never overwrite a conflicting change with blanket “ours” or “theirs”; inspect both intentions, resolve, and verify the integrated behavior.

The shared-contract sections in `djay.md` and `sam.md` are deliberately identical for now. Update both in the same change, along with `packages/shared` and its consumers when implemented. If we later centralize that specification, update every reference in the same PR. Do not let a mock API become an accidental new contract.

## 4. Naming and repository hygiene

- Contributor names are **djay** and **sam**. Branches are exactly `djay`, `sam`, `main`; work plans are `djay.md`, `sam.md`. Do not reintroduce numbered idea files or alternate contributor names.
- Keep root document names exactly as linked: `README.md`, `IDEA.md`, `PARTNER_REQUIREMENTS.md`, `contributing.md`, `AGENTS.md`, `CLAUDE.md`. Match case for Linux CI. New general docs use descriptive `kebab-case.md` names.
- Use concise commit/PR titles: `type(scope): concrete change`, for example `feat(identity): resolve agent names` or `docs(workflow): add shared handoff rules`. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`. Scope describes the component, not the author or assistant. Avoid `update`, `final`, `misc fixes` or numbered versions as entire titles.
- TypeScript functions/variables use `camelCase`; types/components use `PascalCase`; Solidity contracts use `PascalCase`; environment variables use `UPPER_SNAKE_CASE`. Preserve agreed wire-format names such as `request_id`; do not rename API fields to match internal variable style.
- Match existing code/file conventions before introducing a new one. Commit migrations with ordered descriptive names using the chosen tool. Do not independently select competing package managers or formatters; record the first choice and commit its lockfile.
- Keep secrets and private keys out of code, docs, logs, screenshots and prompts. Commit only placeholder environment examples; ignore real `.env` files and generated/private artifacts when scaffolding begins.
- Update links when renaming files. Avoid unrelated reformatting, generated noise and duplicate sources of truth.

## 5. Every PR is a human and AI handoff

Use `.github/pull_request_template.md`. Write for a reviewer who has not seen the chat. Update the description when the final change differs from the initial plan.

**Summary:** 2–5 bullets stating the problem, resulting behavior, scope and important impact. This must tell the next reader what this merge will introduce.

**Detailed work completed:** list meaningful modules/files, behavior before/after, relevant interfaces, decisions and reasons. Explicitly distinguish implemented, mocked, planned and deferred work. Explain ENS/ParticleCS effects when relevant. Avoid a chronological transcript of every command or failed idea.

Also include exact validation commands and results, missing checks and reasons, setup/env/migration effects, risks and rollback, dependencies, and next actions with owners. Link evidence and a repository handoff note. Keep tokens/credentials out of all evidence. A failing or unrun check is not a pass.

Add one note per logical PR at `docs/handoffs/YYYY-MM-DD-<author>-<topic>.md`; use IST dates and add a suffix if needed for uniqueness. Include a short summary **and** detailed completed work, decisions, affected interfaces, validation, limitations and next steps. Keep the note current through review. It must be readable from the checkout without GitHub access.

Before merge, put the PR number/URL in the note once known; never invent one. Mark it `proposed` or `ready_for_review`, not `merged`. After merge, the merger adds a PR comment with the final merge SHA, shipped summary, significant-change warning if applicable and required teammate actions. The PR is the authoritative merge-status record; the checked-in note describes the changeset and may retain its pre-merge status to avoid an endless bookkeeping PR. Use Git history/PR state to determine whether it landed.

At the end of an AI work session, report: changed behavior/files, checks and results, what remains, next owner/action, branch, and commit/PR status. Say explicitly when work is local, uncommitted, unpushed or unmerged. Do not claim a merge based on a draft PR or a successful local test.

## 6. Significant or critical changes must be obvious

A small diff can be critical. Flag changes to product scope, shared API/types, database migrations, signatures, consent, key custody, account permissions, chain/contract addresses, deployment, dependency architecture, branch policy or established workflows. Large renames and changes requiring the teammate to reinstall, migrate or rewrite code also qualify.

Use this visible opening in the PR, handoff and user-facing completion message:

> **Please take note — significant change:** [what changed]. **Impact:** [who/what is affected]. **Action required:** [specific action or “none”].

Use **critical change** when security, irreversible data effects or breaking compatibility are involved. Explain compatibility, migration and rollback; include old/new examples for changed contracts. Put the notice in the summary, not only at the bottom. Do not use urgency for ordinary cosmetic edits.

For a proposed critical change outside the agreed task, present the concrete impact and obtain both contributors' agreement before merging it. The author may prepare a reversible implementation for review; silence is not approval. Routine in-scope work should continue without repeated permission requests. After material changes to reviewed code, ask for a new review of the final head.

## 7. Validation and definition of done

- Verify the behavior changed and the integration boundary affected. UI work needs a browser check; identity/account work needs real-network evidence as well as focused automated checks where appropriate. Documentation-only work needs link, consistency and diff checks rather than invented runtime tests.
- A mock is acceptable during development if labeled. It cannot satisfy a real-integration acceptance criterion or sponsor demo.
- Update the root README when install/run/deployment steps change. Add a module README with purpose, ownership, exact commands, configuration names, API use, limitations and validation when creating an executable module.
- The other person reviews scope, correctness, interface compatibility, evidence, secrets and handoff quality. Resolve blocking findings before merge. Record nonblocking follow-ups with an owner instead of hiding them.
- “Done” means acceptance checks met, docs and context updated, relevant checks passed (or an explicit limitation accepted by the reviewer), and the PR merged. Otherwise say “implemented locally”, “ready for review” or “blocked”.

## 8. Inspiration and deliberate adaptations

These are patterns adapted to our two-person team, not a claim that every referenced project has exactly two maintainers:

- [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow): review through PRs. We retain the user-chosen persistent personal branches and use merge commits to keep their ancestry aligned.
- [GitHub's review guidance](https://docs.github.com/en/pull-requests/concepts/helping-others-review-your-changes): small changes and clear context. We add a compact summary plus detailed handoff for assistants.
- [OpenSSF's contributor guide](https://github.com/ossf/best-practices-badge/blob/main/CONTRIBUTING.md): independent review and visible issue/PR discussions. We require the other contributor's review.
- [twoperson](https://github.com/ahm3dwasim/twoperson): review tied to a specific commit and explicit evidence. We adopt the principle without installing its tooling or replacing human approval.
- [Helm's contributor guide](https://github.com/helm/helm/blob/main/CONTRIBUTING.md): significance depends on impact, not only line count. We use explicit significant/critical-change notices.
