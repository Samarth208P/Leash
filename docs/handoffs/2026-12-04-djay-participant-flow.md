# Participant setup flow (djay.md row 1, first pass)

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: proposed; local only until committed and pushed
PR: not created yet
Base: `main` at `e3574eb` (PR #4 merged)

## Significant change notice

**Please take note — significant change:** `tsconfig.tests.json` now excludes `apps/web/**`. **Impact:** the root test typecheck no longer covers the web app's tests; `apps/web`'s own tsconfig typechecks them instead. **Action required:** none for the API or packages, which are unchanged.

## Summary

- Adds `/participant/{setupToken}` in `apps/web`: request summary, wallet connect, consent signing, GitHub step, agent-wallet challenge and a "what's left" view.
- Talks to sam's v1 participant routes only through the web server (server components and server actions), since the API has no CORS and setup links are capabilities.
- Adds a clearly labeled in-memory mock (`LEASH_API_MOCK=1`, refused in production) so the flow can be exercised without PostgreSQL or real adapters.
- Real-API mode is built but can't complete yet: consent and GitHub verification adapters (row 4) don't exist, and the API returns `503 adapter_unavailable`, which the page reports.

## Detailed work completed

- `src/lib/participant/schema.ts`: Zod parsers for the participant responses, built on `@leash/shared` types. The `GET /participant/{setupToken}` response shape is only defined inline in `apps/api/src/app.ts`; this parser mirrors it and should move into `@leash/shared`.
- `src/lib/participant/client.ts`: server-side client. Validates the token format before any request, uses `no-store`, no redirects and a 20-second timeout, and maps API errors and unexpected responses to typed results.
- `src/lib/participant/mock.ts`: follows `docs/api-contract.md`. Checks consent and wallet signatures for real (viem), consumes wallet challenges once, closes the link when every participant check is verified, and marks every outcome `detail.mock = true`. The GitHub step offers two labeled simulated installs: with and without the requested repository.
- `src/app/participant/[token]/`: page, server actions, wagmi providers and the flow UI. Real mode uses an injected EIP-1193 wallet only (no WalletConnect account). Mock mode replaces it with an in-page wallet with a random, unstored key. Consent is an EIP-191 signature of the API's exact `consent_statement`; declining sends nothing.
- `next.config.ts`: `no-store`, `no-referrer`, `noindex` and `nosniff` headers on `/participant/*`.
- `.env.example`: replaces the unused `NEXT_PUBLIC_API_URL` with server-only `LEASH_API_URL` and `LEASH_API_MOCK`.
- `tsconfig.tests.json`: excludes `apps/web/**`. The web app's tests are typechecked by its own tsconfig (Bundler resolution) because Next.js/Turbopack can't resolve the `.js`-suffixed imports NodeNext requires.

## Notes on PR #4

- `setup_url` opens the API's JSON route; per `docs/djay-integration-guide.md` this is intended, and the organizer server maps the capability to this page. That mapping is not built yet (dashboard work).
- The GitHub install `state` is issued and validated by Part 1 (`packages/github`, row 4), per the same guide.
- Proposal: the participant view response has no schema in `@leash/shared`; adding it there would give both sides one definition.

## Contracts and setup

No API, shared-type, schema or migration changes. New web env vars: `LEASH_API_URL`, `LEASH_API_MOCK` (see `apps/web/README.md`). No new dependencies.

## Validation

Re-run after syncing `main` at `e3574eb` (PR #4 with the review fixes); the merged changes don't touch the participant routes.

- `pnpm typecheck`: passed (all workspaces plus root test config).
- `pnpm lint`: passed.
- `pnpm exec prettier --check --end-of-line auto .`: passed. Plain `pnpm format:check` fails on this Windows checkout for every file because git's `core.autocrlf=true` converts files to CRLF; CI on Linux is unaffected.
- `pnpm test`: 41 passed, 22 skipped (sam's PostgreSQL suites; no database on this machine). New: 9 tests in `apps/web/test/participant.test.ts`.
- `pnpm --filter @leash/web build`: passed.
- Browser, mock mode: connect wallet → decline consent (nothing sent) → sign consent → simulated install without the repository shows the one action left → install with the repository → wallet challenge → "Nothing left for you to do". Invalid link shows the expired/mistyped message. No console errors. After the sync, the main path (connect → sign consent → install with the repository → wallet challenge → "Nothing left for you to do") was run again.
- Browser, real mode with no API running: "Leash is unreachable" message, no mock banner.
- Not done: no run against the real API (needs PostgreSQL), no Playwright test, no real wallet extension.

## Limitations and next actions

- djay: row 4 adapters (`verifyConsent`, GitHub installation with state) and the real GitHub step and callback; then the organizer dashboard (row 2).
- sam: the participant-view schema proposal above.
- Both: decide whether participant-view schemas move to `@leash/shared`; consider a `.gitattributes` with `eol=lf` so Windows checkouts pass `pnpm format:check`.
- The Next.js dev server logs request paths, which contain setup tokens; don't share dev logs.
