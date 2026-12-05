# Web: allowed and rejected onchain outcomes, and a public evidence page

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/33
Base: `main` at `c97556c` (PR #32 merged)

## Significant change notice

None. Web app only. No API, contract, env, dependency or database change. The web app now reads `docs/deployments/onleash-qualified-agent.json` at build time. Sam: if you rename or restructure that file, the web build will fail.

## Summary

[PARTNER_REQUIREMENTS.md](../../PARTNER_REQUIREMENTS.md) asks Part 1 for an allowed and rejected outcome view with transaction links, so the demo can show both governed-account outcomes. The dashboard only printed each check's evidence as text.

The receipt transaction is not in the API. It is recorded only in sam's published deployment file. The view reads that file, so every value shown was observed on Sepolia. The rejection has not run publicly yet, so its card says "not run yet" and shows no transaction.

## Detailed work completed

**`apps/web/src/lib/chain-evidence.ts`** (new):

- Reads the deployment record.
- Takes the allowed outcome from the mined `receipt:submit` transaction: hash, block, inner execution, receipt contract, result hash and fee. The build fails if that transaction is missing or did not succeed.
- Gives the other nine transactions readable step names.
- `rejected` is `null`. Its type matches what `prove-rejection.mjs` writes, so the public result can be wired in when it exists.
- `evidenceLink(kind, ref)` turns Sepolia transaction hashes, `eip155:11155111:<block>` references and addresses into Etherscan links. Anything else stays plain text.

**`/evidence`** (new public page, linked in the navigation):

- The agent's ENS name, ERC-8004 token, governed account and its four roles.
- The research task: repository and commit.
- The two outcomes.
- The nine setup transactions.

The page needs no sign-in, so judges can open it from a fresh browser.

**Outcomes component** (`evidence/outcomes.tsx` and `.css`):

- **Allowed:** mint card, "mined".
- **Rejected:** a dashed "not run yet" card until a mined rejection is recorded. After that it shows the transaction, the decoded error (`TargetNotWhitelisted`), the forbidden target and the fee.
- The rejected card says the call is a scripted test, not an agent decision, as the requirements ask.

**Dashboard** (`dashboard/workspace.tsx`):

- Check evidence references now link to Etherscan where possible.
- The request page shows the outcomes for the qualified request `fe2ea02d…`.

## Validation

- New `apps/web/test/chain-evidence.test.ts` (5 tests): the allowed outcome, no rejection, the setup steps, the link rules and the fee format. All web tests pass (43).
- Web `tsc`, ESLint and Prettier: pass.
- `next build`: pass, and `/evidence` is pre-rendered as a static page.
- Browser at 1440×900 and 375×812:
  - **`/evidence`:** no horizontal overflow; the cards stack on mobile; all ten explorer links are present.
  - **Dashboard request page for `fe2ea02d…`:** renders both outcomes.
  - **Console:** no errors.

Not checked: the dashboard with a live organization session, since that needs the hosted API key.

## Local setup note

Since PR #25, `pnpm --filter @leash/web dev` refuses to start while `apps/web/.env.local` exists, and asks for one root `.env`. For this check, `next dev` was started directly. Moving local env values into the root `.env` is left to each of us.

## Limitations and next actions

- After the public negative test runs, set `rejected` in `chain-evidence.ts` from its published record.
- The view covers the one published request. A per-request view for any request would need the API to store chain transactions, which is Part 2 work.
