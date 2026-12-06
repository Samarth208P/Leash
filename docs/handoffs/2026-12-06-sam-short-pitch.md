# 2026-12-06 — sam — Leash short pitch

Status: ready_for_review; branch `sam`; owner sam; next review owner djay. Draft PR: https://github.com/Samarth208P/Leash/pull/42 (unmerged).

**Please take note — significant change:** Added an optional isolated video toolchain in `media/leash-pitch`. **Impact:** contributors re-rendering the video need its Node/Python dependencies and local model downloads. **Action required:** follow the module README when editing the video; application setup is unchanged.

## Summary and completed work

The new Remotion project renders a six-chapter 60-second pitch at 1920×1080 and 60 fps. Each chapter is a separate component with deterministic frame-based motion. It uses the repo's exact strap-loop path, Anton/Inter, brand palette, Blender art and three recorded UI screenshots. The preview composition includes captions/audio; the clean composition feeds FFmpeg finishing.

Local Kokoro narration fits the 9/9/10/14/10/8-second chapter allocation. The original procedural score and effects are mixed with the synthetic voice. Faster-Whisper supplies timestamps; checked caption edits fix technical terms, sentence breaks and a trailing ASR hallucination. FFmpeg burns captions and produces H.264/AAC with a measured -14.00 LUFS mix.

`prepare.mjs` reads the current repo assets and deployment JSON evidence. Generated asset/evidence copies and large media are ignored. Three small screenshot fixtures make the montage reproducible. A nested pnpm workspace and lockfile isolate video dependencies from the application. A Babel parser override retains the scaffold's working 7.24.1 version because registry metadata requested an unavailable 7.29.17 version.

## Scope and decisions

No shared API, identity, consent, contract, database or deployment behavior changes. Consent and revocation UI are labeled reenactments. Qualification is a dated 5 December 2026 observation and expires. The rejection is a scripted forbidden-target test. The receiving app enforces authorization before each protected action; revocation affects that connection. The test ETH total covers ten qualification transactions, excluding bootstrap and later rejection.

This short pitch does not fulfill the sponsor's separate 2–4 minute demo requirement, feedback form, or final teammate review. No real-money spend or paid speech API was used. Narration uses Kokoro `af_sarah`, not a clone of a named person.

## Validation and evidence

- `pnpm install --frozen-lockfile --ignore-scripts`: passed; `pnpm lint`: ESLint and TypeScript passed after pnpm migration.
- Fourteen representative Remotion frames inspected; full 3,600-frame render passed. A still rendered again with the pinned pnpm install. Remotion Studio opened the final `LeashPitch` composition successfully.
- Twelve frames extracted from the final MP4 inspected for caption wrapping, proof cards and end URLs. Full FFmpeg decode completed without errors.
- ffprobe: H.264, 1920×1080, 60/1 fps, 3,600 frames, 60.000 seconds, yuv420p/BT.709; AAC stereo, 48 kHz.
- Final integrated loudness: -14.00 LUFS; true peak: -1.22 dBTP. Reports: ignored `out/ffprobe.json` and `out/final-loudness.json`.
- Python compilation passed for all production scripts. `git diff --check` passed. Product tests not rerun because runtime files/interfaces did not change.
- Final MP4 SHA-256: `fc38623b11051fa5986fef07efb7683fc727f92fb1e54ef9ec1a5b55856411e9`.

## Handoff and rollback

See `media/leash-pitch/README.md` for reproduction commands, source provenance and output paths. Deliverables are local/ignored: MP4, SRT, isolated voiceover, clean picture master, music/effects and mix master. New spoken copy requires rerunning ASR and reviewing the editorial timing in `scripts/captions.py`. No API keys or migrations are needed. Revert the module and README link to remove this tooling without affecting the application.

Next: djay reviews presentation, claims and source; sam handles feedback. Human review and merge remain outstanding. Do not describe this branch as merged.
