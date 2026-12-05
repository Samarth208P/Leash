# SLUSH frontend composition

Owner: sam. Branch: `sam`. Status: ready_for_review in [PR #13](https://github.com/Samarth208P/Leash/pull/13). Date: 2026-12-05 (IST).

**Please take note — significant change:** the shared web presentation and homepage composition have been restyled to the user-selected SLUSH reference. **Impact:** all `apps/web` routes receive the new header, pill navigation and shared visual styling; the homepage and platform surfaces change substantially. **Action required:** djay reviews the desktop/mobile presentation before merge. No reinstall or migration is needed.

## Scope and decisions

The user requested removal of the Stickers/Motion controls, then a close match to [Refero's SLUSH reference](https://styles.refero.design/style/8b6b547f-a357-4f1b-9842-4579c62dd42b). The reference was inspected in the browser. Its defining composition replaces the previous split text/balloon-dog hero: a huge condensed wordmark, blue ribbon artwork behind the letters, outlined illustrated stickers, centered copy/actions, pastel section rhythm and individual pill navigation.

- `page.tsx`, `slush.css`: rebuilt landing composition, real navigation destinations, explanatory sections and request workflow.
- `slush-art.tsx`, `public/leash-ribbon.svg`: original local decorative assets; no external asset/font requests. The SVG illustration uses shading and texture within the ribbon; UI surfaces remain flat.
- `chrome.tsx`, `scout.css`: removed sticker tray/pin and motion toggle/state/dead styles. Preserved OS reduced-motion matching, notifications and skip navigation. Added the slim identity strip and shared pill header. Fixed the legacy band decoration's mobile overflow.
- `platform/platform.css`: pastel canvas, larger display headings, 1px outlines and rounded panels/fields. Actions, signatures, access checks and data flow are unchanged.
- `live-frontend.mjs`: removed the two interactions with deleted sticker controls; remaining integration assertions are unchanged.
- Existing Bowlby One and Inter remain the reference's recommended local fallbacks. This is a Leash adaptation, not a pixel-identical copy using SLUSH's proprietary typefaces or brand assets. No dependency, route, API, consent, schema or configuration change. Receiving portal is outside this web-app change.

## Validation

- `pnpm --filter @leash/web build`: passed, all routes built.
- `pnpm --filter @leash/web typecheck`: passed.
- Targeted ESLint on changed TSX and the updated browser scenario: passed.
- Targeted Prettier and `git diff --check`: passed.
- Browser: desktop homepage/qualification inspection; mobile homepage, platform owner/organization tabs, setup and guide navigation. Checked actual 388 CSS-pixel viewport and wider sizes. Homepage/platform had no horizontal overflow; setup overflow from the existing band pseudo-element was fixed and rechecked. Removed header controls remain absent. Reduced-motion media handling remains in place.
- Local API was not started: owner/organization/dashboard screens show their real unavailable/unsigned-in states. This run does not claim signed-in, wallet, database or chain integration evidence. The full database-backed browser scenario was not rerun for this presentation-only change.

## Handoff

Sam implemented and validated the presentation. Djay reviews it in PR #13. Not merged or deployed by this task; the existing hosted site remains on its prior deployment. Local preview: `pnpm dev:web`, http://127.0.0.1:3000. Rollback: revert this frontend commit; no data or configuration rollback is needed. Preserve removal of the user-rejected header controls in subsequent design changes.
