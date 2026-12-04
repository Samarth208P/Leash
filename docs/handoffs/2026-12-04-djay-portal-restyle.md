# Sample portal restyle: flat sticker style

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/15
Base: `main` at `31c1c25` (PR #14 merged)

## Significant change notice

None. This changes how the receiving portal looks, not what it does.

## Summary

- `apps/sample-portal` now uses the same flat sticker style as the Scout frontend from PR #14. See [the Scout restyle note](2026-12-04-djay-slush-restyle.md).
- **Style:** black text, outlines and filled actions on white. The intro uses the sky wash and the verified result uses the gray wash. Sticker dots are decoration only.
- **Type:** Bowlby One for uppercase headings and Inter for the interface, self-hosted with `@fontsource`.

## Detailed work completed

- `apps/sample-portal/src/app/globals.css` is rewritten with the same tokens as `apps/web/src/app/scout.css`. The two apps don't share a stylesheet yet.
- **Form:** inputs, the file picker button and the submit button have black outlines.
- **Error bubble:** black, pill-shaped, with an outlined dismiss button.
- **Focus outline:** black.
- **Removed:** the violet and mint colors and all shadows.
- `apps/sample-portal/src/app/layout.tsx` imports Bowlby One 400 and Inter 500/700 (Latin subsets).
- `page.tsx` and `verify.ts` are unchanged.

## Contracts and setup

- New dependencies (exact pins): `@fontsource/bowlby-one` 5.3.0 and `@fontsource/inter` 5.3.0, under the SIL Open Font License. Run `pnpm install`.
- No API, environment or route changes.

## Validation

- `pnpm typecheck`, `pnpm lint` and `prettier --check --end-of-line auto .` pass. `pnpm test` gives 103 passed and 25 skipped. `pnpm --filter @leash/sample-portal build` passes.
- In the browser, I checked the dev server at 1280px and at the narrow pane width. I also submitted an invalid envelope, and the error bubble showed.

## Limitations and next actions

- The tokens are copied into both apps. Move them into a shared stylesheet if a third app needs them.
- RainbowKit/WalletConnect wallet UI is still to do.
