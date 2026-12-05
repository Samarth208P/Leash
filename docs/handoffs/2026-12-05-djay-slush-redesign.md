# Web: Slush-style redesign with our own 3D art (Slush polish, part 2)

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/28 (this extends it)
Base: `main` at `1e776de` (PR #27 merged)

## Significant change notice

Dependencies change in `apps/web` and `apps/sample-portal`. All are free and bundled locally:

- Added `@fontsource/anton` (OFL), in both apps. It replaces `@fontsource/bowlby-one`, removed from both.
- Added `lenis` (MIT, smooth scrolling) in `apps/web`.

No API, contract, env or database change.

## Summary

The first pass (motion and controls) was not close enough to the live slush.app. This pass rebuilds the frontend in its style: layout, type, motion and graphics.

All art is new and ours. It is modelled and rendered locally in Blender, with no Slush name, logo, artwork or commercial font. The old home stickers (rocket, smiley coin, padlock, ribbon) sat too close to Slush's own set. They are gone, replaced by a leash motif.

## Detailed work completed

**Art.** Four Cycles renders in `apps/web/public/art/`, as WebP files of 50–95 KB each:

- `leash-hero`: a violet foam leash with a yellow snap clip.
- `agent`: the agent mascot.
- `shield`: a verified shield.
- `pass`: an event pass.

`apps/web/art-src/leash_art.py` rebuilds them; the command is in the web README.

**Shell** (`src/app/site.css`, `chrome.tsx`, `smooth.tsx`):

- A black page of edge-to-edge rounded panels.
- Anton condensed display type, with a skewed slant variant.
- Small uppercase pill buttons, with an arrow that nudges forward.
- A floating navigation. On wide screens the menu is open at the top and folds into the "+" button once you scroll; the button reopens it, and Escape closes it. Small screens start closed.
- A tile-grid footer.
- Lenis smooth scrolling, driven by the GSAP ticker so scroll-linked animation stays in sync.
- The marquee strip is removed.

**Home** (`page.tsx`, `home.css`, `home-motion.tsx`), as a scroll story:

- **Hero.** Masked word-by-word entrance, with the art popping in. Scrolling pulls the headline lines apart. The stickers float, and with a mouse they can be thrown inside the hero (GSAP Draggable with Inertia).
- **Feature rows.**
  - The cards open from a rounded inset as they enter, with parallax art.
  - Each card holds a drawn mock of a real screen: consent, qualification evidence, revocation.
  - The mocks use a fictional event, "Northside Hack Week".
- **Tile rows.** They run continuously, speed up with scroll velocity and turn with the scroll direction.
- **Audience cards.** Three cards: builders, organizers and participants.
- **Closing panel.**
- **Headings.** They rise line by line using SplitText masks.

The live end-to-end test's "Create a request" link is kept.

**App pages.**

- Every app page sits in one white sheet under the navigation.
- Each area's header is a large sky panel with its own render, chosen in CSS by a new `data-area` attribute on `#main`: platform (agent), dashboard (shield), setup and participant (pass), guide (leash).
- The platform's two `<main id="main">` duplicates of the shell's id are removed.

**Sample portal.** Same tokens:

- a white sheet on black;
- Anton display type;
- a sky header panel with the shield;
- uppercase pill buttons with press feedback.

`apps/web/src/app/slush.css`, `slush-art.tsx` and `public/leash-ribbon.svg` are deleted. `motion.css` keeps the controls, toast and reduced-motion rules.

## Validation

- Prettier, ESLint, workspace `tsc`, `vitest` (171 passed, 52 real-database tests skipped) and production builds of `@leash/web` and `@leash/sample-portal`: pass.
- Browser checks at 1440×900, 1280×800 and 375×812:
  - **Home:** all sections, including the entrance, card reveals, tile rows and footer.
  - **App pages:** platform, dashboard, setup and guide headers.
  - **Portal:** home.
  - **Console:** no new errors. The API-unreachable toast is expected locally.
- Not checked: Firefox and Safari; a real reduced-motion OS setting (the motion code and CSS gate on it, but only the code path was reviewed); dragging on a touch device (dragging is enabled only for fine pointers by design).
