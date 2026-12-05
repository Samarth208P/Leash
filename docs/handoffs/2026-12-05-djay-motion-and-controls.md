# Web: motion and custom controls (Slush polish, part 1)

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/28
Base: `main` at `1e776de` (PR #27 merged)

## Significant change notice

None. Styling and one shell markup change in `apps/web` only. No API, contract, env or dependency change.

## Summary

First step toward making the web app feel as polished as the Slush style it follows. An audit against Refero's Slush style write-up found the home page close, but the working pages felt static and used default browser controls. This PR fixes both across every page through one new stylesheet. Page layouts, empty states and the sample portal come next.

## Detailed work completed

- `apps/web/src/app/motion.css`, loaded last:
  - Easing and duration tokens.
  - Buttons, nav pills and tabs lift on hover and press in on click. Request rows slide slightly on hover.
  - The top marquee scrolls continuously and pauses on hover.
  - The error toast moved from over the navigation to the bottom, and slides up.
  - Disclosures (`details`/`summary`) get a round outlined chevron that turns, and open smoothly where the browser supports `::details-content`.
  - Checkboxes are outlined rounded squares that fill black with a white tick.
  - The select picker fades in where `appearance: base-select` is supported.
  - Cards settle in as they scroll into view where scroll timelines are supported.
  - Inter's `ss01`/`cv11` alternates, as Slush sets them, and tabular figures for numbers.
  - Everything is switched off under `prefers-reduced-motion`.
- `apps/web/src/app/chrome.tsx`: eight marquee copies (seven `aria-hidden`), so the loop has no gap at 1440px. Each page fades in after navigation, using the GSAP setup that was already there.
- `apps/web/src/app/layout.tsx`: imports `motion.css`.

Note for anyone editing it: the production CSS minifier merges `transform` and `translate` declared in the same rule into one `transform`. The toast therefore animates `transform` only; a separate `translate` animation stacked on top and pushed it off-screen.

## Validation

- Prettier, ESLint, `tsc` and `pnpm --filter @leash/web build`: pass.
- Browser checks at about 440px wide and at 1440×900, no console errors:
  - The marquee animation runs, and its copies (2273px) cover the strip (1398px) plus one copy at 1440px.
  - The workspace panel opens over the transition (65 → 153 → 240px).
  - Cards end at full opacity, and the page ends at full opacity after its fade-in.
  - The toast is centred at the bottom and slides in.
  - A hovered tab lifts 2px and turns mist.
  - The new-request checkboxes render as designed, including the disabled required one.
- Not checked: Firefox and Safari, which skip the smooth disclosure opening and scroll reveal by design. Reduced motion was checked only in the CSS, not with the OS setting.
