# @leash/sample-portal

Owner: djay. Minimal Next.js/React/Tailwind shell only; no onboarding, wallet connection or live integration.

For the planned name-to-receipt verification flow, read the [identity and governed-account plan](../../docs/identity-and-accounts/README.md).

From root: `pnpm install --frozen-lockfile`, then `pnpm --filter @leash/sample-portal dev`. Open http://127.0.0.1:3001. Build with `pnpm --filter @leash/sample-portal build`; typecheck with `pnpm --filter @leash/sample-portal typecheck`.

Optional: copy `.env.example` to `.env.local` in this app. `NEXT_PUBLIC_API_URL` is reserved, not consumed yet. No secrets/provider accounts required. Interfaces remain in the shared plans. No product tests exist yet.
