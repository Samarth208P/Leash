# README in the site's design

Date: 2026-12-06 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/40
Base: `main` at `6309be8` (PR #39 merged)

## Significant change notice

None. Documentation only: `README.md`, plus images and the files that generate them under `docs/readme/`.

## Summary

The README now looks like the site. GitHub strips CSS from READMEs, so the visual parts are images rendered from the site's own fonts (Anton, Inter), sticker colours and 3D art. All text, links and section anchors stay as Markdown.

## Detailed work completed

**`docs/readme/source.html`** holds the images as HTML and CSS. It copies the site's look:

- **Hero:** the home page's "Let agents in, on your terms" headline with the four art pieces in its gaps, on the sky-blue panel.
- **Buttons:** the black and outlined pills (Open platform, Try the live demo, Onchain evidence).
- **Step flow:** a lavender panel with concentric rings, holding the four steps as numbered white cards.
- **Qualification flow:** a mint panel showing the ENS + ParticleCS path.
- **Footer tiles:** the site footer's sun, mint, lavender and white tiles.

**`docs/readme/render.mjs`** screenshots each `[data-shot]` element to a PNG with transparent rounded corners. It runs `@playwright/test` against the installed Chrome, so no browser download is needed. Edit the HTML, then run `node docs/readme/render.mjs`.

**`README.md`.**

- **Top:** the hero links to the site. The three buttons link to the platform, the portal demo and the evidence page.
- **Diagrams:** the two Mermaid diagrams are now the rendered flows. Each has alt text that gives the full steps.
- **Bottom:** the footer tiles link to the platform, qualification, setup and guide pages.
- **Unchanged:** every heading, table, link and the "Built by" line. The `#built-for-ens--particlecs` anchor still works.

**Dark theme.** Each pill sits in a white ring, so the black pill stays visible on GitHub's dark background. The tiles have black borders, so the white tile stays visible on the light background.

## Contracts and setup

None.

## Validation

- **Viewed on GitHub** (`blob/djay/README.md`) in both the dark and light themes: the hero, buttons, step flow, qualification flow and tiles render, and the integrations anchor resolves.
- **Checks:** Prettier passes on the README and `docs/readme`, and ESLint passes on `render.mjs`.
- **Images:** total about 0.7 MB. The largest is the hero, at about 290 KB.

## Limitations and next actions

If the site's headline, colours or art change, the images do not follow on their own: edit `source.html` and render again.
