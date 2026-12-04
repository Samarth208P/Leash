# RainbowKit wallet connection

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/16
Base: `main` at `f70ad07` (PR #15 merged)

## Significant change notice

**Please take note — build configuration change:** `apps/web/next.config.ts` now aliases five optional `@x402/*` modules to a stub, `apps/web/src/lib/unavailable-x402.cjs`.

- **Why:** RainbowKit pulls in the Base Account connector, which pulls in `@coinbase/cdp-sdk`. That SDK imports optional x402 payment packages that are not installed, so the participant page returned 500 until they were aliased.
- **Impact:** Leash never makes payments. Calling anything from the stub throws.
- **Action required:** if a RainbowKit or wagmi upgrade adds new `@x402/*` imports, add them to the alias list.

## Summary

- **Wallet step:** the participant's "Connect your wallet" step now opens RainbowKit's connect dialog instead of raw wagmi connector buttons.
- **Without a WalletConnect project ID:** the dialog offers browser-extension wallets only.
- **With `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`:** it also offers MetaMask, Rainbow and WalletConnect QR.
- **Styling:** the dialog follows the flat sticker style: black accent, black borders, Inter, no shadows or blur.

## Detailed work completed

- `apps/web/src/app/participant/[token]/wallet.tsx`:
  - Builds connectors with `connectorsForWallets` from `walletGroups(projectId)`.
  - Wraps the flow in `RainbowKitProvider` with a themed `lightTheme`, the compact dialog and Sepolia.
  - Without an ID, no WalletConnect wallet is created, so RainbowKit's missing-ID error can't occur.
- `flow.tsx` uses `useConnectModal`. Signing, the consent operator check and disconnect are unchanged.
- `scout.css` keeps the app's uppercase display headings out of the dialog's own headings.

## Contracts and setup

- **New optional build-time variable:** `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`, a free Reown project ID. It is public by design.
  - Add the site's origins to the project's allowlist.
  - With it set, the page contacts Reown when it loads.
  - It is documented in `apps/web/.env.example`, `apps/web/README.md` and `docs/required-configuration.md`.
- No new dependencies: `@rainbow-me/rainbowkit` 2.2.11 was already pinned. No API or route changes.

## Validation

- **Checks:** `pnpm typecheck`, `pnpm lint` and `prettier --check --end-of-line auto .` pass. `pnpm test` gives 103 passed and 25 skipped. `pnpm --filter @leash/web build` passes, so the alias also works in the production build.
- **Browser, against the real API on djay's private dev schema:**
  - **No ID:** the dialog shows "Browser Wallet". At 375px with a mobile user agent, it shows RainbowKit's bottom sheet.
  - **Placeholder ID:** it lists Browser Wallet, MetaMask, Rainbow and WalletConnect. Reown rejected the placeholder origin as expected.
  - **Not tested:** a real wallet connection and signature. The pane has no wallet extension and no real project ID was used.
- **Known limit:** a desktop browser narrower than about 360px shows the compact dialog cut off. Phones get the bottom sheet.

## Limitations and next actions

- **djay:** create a free Reown project, allowlist the local and Vercel origins, and set the ID locally and on Vercel.
- **Next check:** test a real extension and a phone wallet end to end.
