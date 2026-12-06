# Leash 60-second pitch

Owner: sam. Editable Remotion source for a 1920×1080, 60 fps enterprise product pitch. Six chapters cover the trust gap, Leash identity, scoped consent, ENS/Bloxchain evidence, qualification/revocation, and the public links. Narration is synthesized locally with Kokoro `af_sarah`; music and effects are original procedural synthesis. Faster-Whisper supplies caption timing, followed by checked editorial corrections. FFmpeg burns captions and normalizes the stereo mix to −14 LUFS.

## Reproduce

Requires the repository's Node 22 / pnpm 11.9.0 environment, Python 3.13, FFmpeg/ffprobe on PATH and the root web dependencies (`pnpm install` at repository root supplies Anton/Inter). No credentials or paid APIs are used. First use downloads local models and Remotion's Chrome Headless Shell.

```powershell
cd media/leash-pitch
pnpm install --frozen-lockfile
pnpm prepare:assets
powershell -File scripts/setup-audio.ps1
pnpm audio
pnpm captions:edit
pnpm lint
pnpm stills
pnpm render
pnpm finish
pnpm dev
```

The nested pnpm workspace intentionally isolates video tooling from application packages. The Babel parser override preserves the scaffold's installed 7.24.1 parser because registry metadata requested an unavailable 7.29.17 version. No root dependency or application API changes are required.

`LeashPitch` previews captions and audio. `LeashClean` renders visuals for FFmpeg finishing. Each authored chapter is a separate component under `src/scenes`. `script.json` owns spoken copy and timing; `scripts/audio.py` synthesizes six time-fitted segments plus the original score. Rebuild narration after deleting only the corresponding cached `out/vo-N.wav` when changing spoken copy. `scripts/captions.py` contains editorial caption timings for this exact narration; rerun ASR and review those corrections when narration changes.

## Outputs

- `out/leash-pitch-1080p60.mp4`: final H.264/AAC, burned captions, 60 seconds.
- `out/leash-pitch.srt`: separate clean captions.
- `out/leash-clean.mp4`: silent clean picture master for alternate localization.
- `public/voiceover.wav`: isolated 60-second narration, 48 kHz mono PCM.
- `public/mix-master.wav`: normalized stereo mix, 48 kHz.
- `out/music-sfx.wav`: isolated original score/effects.
- `out/whisper-raw.json`: original ASR words and timestamps.
- `out/ffprobe.json`, `out/final-loudness.json`: measured delivery metadata.

Large generated media, models and prepared asset duplicates are ignored by Git. The three small fixture screenshots are copied from the requested `artifacts/platform` captures so a fresh checkout can reproduce the montage. They are recorded UI, not evidence of current hosted state. Brand art, fonts, logo and public chain data are prepared directly from the repository. The generated `src/evidence.json` is not another maintained source of truth.

## Evidence and boundaries

The video uses the actual strap-loop path from `chrome.tsx`, Anton/Inter, repo palette and Blender art. Chain IDs, ENS name, ERC-8004 token, governed account, transaction hashes and block numbers come from `docs/deployments/onleash-qualified-agent.json` and `onleash-policy-rejection.json`.

Qualification is a dated 5 December 2026 observation and expires. Rejection is explicitly a scripted forbidden-target test, not an agent decision. Consent and revocation are labeled reenactments: the receiving app must enforce authorization before each protected action; revocation affects that connection. The cost shown is the rounded fee for ten recorded qualification transactions, excluding bootstrap and the later rejection. No OAuth/OIDC compliance or production availability claim is made. This 60-second pitch does not fulfill the sponsor's separate 2–4 minute demo requirement.

Kokoro and Faster-Whisper run locally after model download. See [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx), [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper), and [Remotion](https://www.remotion.dev/docs). The narration is synthetic; it does not imitate a named person. Remotion licensing still applies to use outside the eligible free tier.
