# Frontend polish after the final end-to-end check

Date: 2026-12-06 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/38
Base: `main` at `b4f9ced` (PR #37 merged)

## Significant change notice

None. Web app only: no API, contract, env, dependency or database change.

## Summary

The final end-to-end check (below) passed. It turned up three small web issues, which this PR fixes.

## End-to-end check (2026-12-05/06)

- **Code:** all node suites and all 390 vitest tests pass, with real-database tests run against the private `leash_djay` schema. Typecheck, lint and every package and app build also pass.
  - Over the remote database link, 12 `api.test.ts` tests needed more than the default 5 s. With a 60 s limit, all 30 in that file pass.
- **Sepolia:** a read-only script re-read the chain:
  - all 19 recorded transactions (8 setup, 10 qualification and the rejection) match their recorded status and block;
  - the agent's ENS name resolves to ERC-8004 token 11779, the governed account and the endpoint;
  - the account policy and the research receipt read back as verified.
- **Hosted:** the web pages, portal pages and API `/health`, `/ready` and keys endpoint all return 200.
  - In a browser, the live portal's lookup of the agent's ENS name, with receipt check, reported identity, policy and receipt as verified.
  - `/evidence` and the dashboard show both mined outcomes, with no console errors.
- **Not covered:** the wallet-signed flows (organization creation, consent, GitHub App install, a new request). The fork rehearsal needs Foundry, and the two Playwright scripts need a local Postgres; neither is installed here.

## Detailed work completed

**Not-connected state** (`lib/organizer.ts`, `dashboard/workspace.tsx`).

- Before: without a workspace connection, the request page showed "—" in every field and "Metrics are unavailable right now".
- Now: the API helper returns `locked` when there is no session, or the API answers 401. With no session, it no longer calls the API at all.
- The dashboard and request pages then:
  - open the connection panel;
  - say what connecting will show;
  - show no error toast.
- The public onchain outcomes still show on the request page.

**Page titles.** The root layout has a title template. Every page now has its own title (Dashboard, Request details, Evidence report, Guide, Agent platform and so on). `/setup` is a client component, so its title comes from a new segment layout.

**Fees.** Under 0.0001 ETH, `testEth` now shows gwei: the receipt fee is "466 gwei of test ETH" and the rejection "1.71 gwei of test ETH". Before, they were long decimals.

**`apps/web/test/platform-browser.mjs`.** The dashboard step now waits for the connect prompt instead of clicking the panel open, since the panel opens itself. This script was not run; it needs local Postgres.

**Not changed: the nav.** I first reported it as covering content at mid widths. That came from a test that jumped down the page. On real scrolling the nav folds away, and at the top it sits beside the headline without covering text.

## Validation

- Web vitest (46), web typecheck, `pnpm lint`, Prettier and `next build`: pass.
- Browser, local, with no workspace connected:
  - `/dashboard` and the request page show the connect prompt with the panel open, and no toast;
  - the fees show in gwei;
  - all ten page titles were checked;
  - no console errors.

Not exercised: connecting a real organization key, and `platform-browser.mjs`.
