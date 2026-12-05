# Scout frontend restyle: flat sticker style

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/14
Base: `main` at `362746e` (PR #12 merged)

## Significant change notice

**Please take note — significant change (sam's area):** this restyles sam's Scout frontend in `apps/web`. It changes the look only; routes, markup structure, server actions and API calls are unchanged.

- **Impact:** every page in `apps/web` uses the new palette, type and outlines. The old violet/mint tokens (`--violet`, `--mint`, `--blue`) are gone, replaced by the tokens listed below. Any new CSS that used the old names must use the new ones.
- **Action required:** run `pnpm install` for the two new font packages. Review the pages on desktop and mobile.

## Summary

- The design is the Refero "Slush" style the team chose for the web apps. It is a flat sticker style: black text, outlines and filled actions on white, sky and gray section washes, and bright sticker colors used only as decoration. Only the style is used, not Slush's name, logo or artwork.
- Headings use Bowlby One (crushed, uppercase display type); the interface uses Inter. Both are self-hosted with `@fontsource`, so nothing loads from Google Fonts.
- There are no shadows, gradients or noise textures. Cards and buttons have 1px black outlines.

## Detailed work completed

- `apps/web/src/app/scout.css`:
  - **Tokens:** `--ink`/`--line` `#000`, `--paper` `#fff`.
  - **Washes:** `--sky` `#dceeff`, `--mist` `#e9e9e9`, `--concrete` `#cccccc`.
  - **Stickers:** `--sticker-blue`, `-mint`, `-lavender`, `-ember`, `-sun`, `-violet`, for decoration only and never for text, links or actions.
  - **Fonts:** `--display` and `--ui`.
- **Components:**
  - Pills and buttons are black-outlined, with black-filled actions. The current navigation pill is black.
  - Chips and statuses are uppercase labels. A colored dot shows the status: sun for waiting, mint for ready, ember for not ready.
  - Cards, tiles and inputs use black outlines with 16–40px radii. Pop-up lists, tooltips, toasts and the error bubble lose their shadows.
- **Decoration:** the noise texture on the hero and bands is replaced by flat sticker dots. Landing tiles get a sticker dot each. The spark image is a bordered sticker. Tiles lift slightly on hover, which is turned off under reduced motion.
- **Mobile:** navigation pills drop letter-spacing so they fit on one row at 375px. Status chips no longer wrap.
- `apps/web/src/app/layout.tsx` imports the Latin subsets: Bowlby One 400 and Inter 500/600/700.
- `apps/web/src/app/participant/[token]/flow.tsx`: the remaining Tailwind gray cards, buttons and badges now use the shared `card`, `btn`, `status`, `muted` and `error` classes, so the participant steps match the rest of the app.

## Contracts and setup

- New dependencies (exact pins): `@fontsource/bowlby-one` 5.3.0 and `@fontsource/inter` 5.3.0, both under the SIL Open Font License.
- No API, schema, environment or route changes.

## Validation

- `pnpm typecheck`, `pnpm lint` and `prettier --check --end-of-line auto .` pass. `pnpm test` gives 103 passed and 25 skipped (database tests skipped locally). `pnpm --filter @leash/web build` passes.
- Browser checks on the dev server:
  - Home, dashboard, setup and guide at 1280px and at 375px mobile.
  - The participant page against the real API on djay's private dev schema.
  - No horizontal overflow on mobile. The display font loads from the local package.

## Limitations and next actions

- `apps/sample-portal` is not restyled yet.
- RainbowKit/WalletConnect wallet UI is still to do. It should use the same tokens.
- Sam: please review the look and say if any token should change before more UI lands on it.
