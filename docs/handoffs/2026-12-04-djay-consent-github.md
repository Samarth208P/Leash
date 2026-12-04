# Request-bound consent and GitHub verification (djay.md row 4)

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/12
Base: `main` at `2b58e07` (PR #8 merged)

## Significant change notice

**Please take note — significant change (sam's area):** this adds API migration `0002_participant_services.sql` and changes `apps/api/src/database.ts` from one bundled migration to an ordered list.

- **Impact on readiness:** `migrate()` applies missing migrations in order under the existing advisory lock and checksum rules, and refuses a ledger with more migrations than the build ships. `assertMigrationReady()` still requires the ledger to equal the bundled list exactly (PR #8's rule), so an API built from this branch reports not-ready against a database that only has `0001`, until it is migrated.
- **Impact on the smoke test:** `apps/api/test/smoke.mjs` now uses ledger version `3` as its "future migration" row.
- **Action required (Supabase):** run `pnpm --filter @leash/api db:migrate` against the hosted database with the admin login, then re-run `supabase/harden.sql` so the three new tables get `leash_app` grants and row-level security. Please review the migration before it is applied.
- **Package exports:** `@leash/operator` and `@leash/github` now export `dist` like `@leash/identity` and `@leash/shared`. Run `pnpm build:packages` before the compiled API.

- **Consent request body (wire change):** `POST /participant/{token}/consent` now also requires `operator` (the signing wallet address). A real end-to-end run against a dev schema showed that, without it, a signature over a *different* message was accepted, because any signature recovers some address. The web flow and mock send the connected address.

## Summary

- Operator consent is verified for real: EIP-191 signer recovery, stored per request until its deadline, re-verified on every refresh.
- GitHub verification is request-bound: signed install state, OAuth during installation to confirm the returning GitHub user, one-time nonce, and a read-only, one-repository access check.
- The participant page has a real "Install the Leash GitHub App" button and a `/github/callback` route when GitHub is configured. Mock mode is unchanged.

## Detailed work completed

- `packages/operator`: `verifyConsentSignature`, `recordConsent`, `recheckConsent`, `consentOutcome`, `checkRoster` (pure; not wired) and the `ConsentStore` interface.
- `packages/github`: HMAC state tokens (`signStartState`, `signVerifiedState`, `verifyInstallState`), `confirmInstaller`, `checkGithubAccess`, `getRepoToken`, `createGithubAppApi`. Fetch-based, so it bundles in the web server without Octokit; it follows the same JWT approach as `scripts/check-app.mjs`.
- `apps/api`:
  - `participant-store.ts` (SQL storage for migration `0002`).
  - `createAdapters(config, { sql })`: keeps sam's ENS discovery check and adds `verifyConsent`, `githubInstalled`, and `check` for `operator_consent` and `github_access`. `team_membership` reports `roster_not_configured`.
  - Consent needs only the database. GitHub needs `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY_FILE` and `LEASH_GITHUB_STATE_SECRET` together; without them `/github-installed` answers 503 as before.
- `apps/web`: `startGithubInstall` server action, `src/lib/participant/github.ts` (testable callback handler), `src/app/github/callback/route.ts`, `?github=` return messages and a `no-store`/`no-referrer` header rule for `/github/*`. The setup token never goes to GitHub: it waits in an HttpOnly, SameSite=Lax cookie keyed by the state's nonce.

Decisions:

- **OAuth during installation:** without it, anyone holding a setup link could submit someone else's installation ID.
- **The web server confirms the user and the API checks access:** the OAuth client secret stays in the web app, and the App private key stays in the API.
- **Revoked user token:** the user token is revoked right after the check.
- **Nonce consumed before the access check:** a GitHub outage after that point means the participant installs again.
- **Requirements on the installation:** it must belong to the repository owner and hold no permission beyond Contents/Metadata read. `repository_selection: all` is accepted but recorded in the evidence.

## Contracts and setup

- **Wire formats:** `/consent` gains the required `operator` address; nothing else changes. `docs/api-contract.md` now describes the consent and GitHub evidence and the new storage.
- **New API environment variables (optional):** `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY_FILE`, `LEASH_GITHUB_STATE_SECRET`.
- **New web environment variables (optional):** `GITHUB_APP_SLUG`, `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, `LEASH_GITHUB_STATE_SECRET`.
- **Dependencies:** `apps/web` now depends on `@leash/github`; this adds a 3-line lockfile change.
- **Test App:** djay uses his own free test GitHub App. `onleash-agents` is unchanged. Setup steps are in `packages/github/README.md`.

## Validation

- `pnpm typecheck`, `pnpm lint`, `pnpm exec prettier --check --end-of-line auto .`, `pnpm test`, `pnpm build` and `pnpm --filter @leash/web build`. Results are in the PR.
- New tests:
  - Migration ledger compatibility. The PostgreSQL upgrade from `0001` to `0002` and future-row refusal run in CI only; there is no local Postgres.
  - Signature recovery.
  - State tampering, expiry and kind.
  - Access-check classification.
  - OAuth installer confirmation and token revocation.
  - API adapters: consent re-check and revocation, state request/installation mismatch, replay, missing installation.
  - Web callback: missing cookie, forged state, every return status.
- **Not run yet:** the real end-to-end path (sign consent → install → callback → GitHub done) needs a database and djay's test App credentials.

## Limitations and next actions

- **Consent:** there is no revoke route yet; `revoked_at` is stored but only set by hand. ERC-1271 smart-wallet signatures are not supported.
- **Team membership:** `team_membership` stays unavailable until a roster upload contract exists.
- **Installation account:** installations on an account other than the repository owner fail. Organization installs need an org admin (`setup_action=request` is shown as waiting for approval).
- **Next owner, djay:** run the real flow once the database and App exist. Row 5 uses `getRepoToken` for agent tools.
