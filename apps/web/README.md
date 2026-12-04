# @leash/web

Owner: djay. Participant setup flow (row 1 of [djay.md](../../djay.md)); the organizer dashboard is not built yet.

For the proposed publication and policy approval screens, read the [identity and governed-account plan](../../docs/identity-and-accounts/README.md).

## Participant setup flow

`/participant/{setupToken}` is the page behind the setup link an organizer gets from `POST /v1/agent-requests`. It shows the request, the exact consent statement and what's left, and walks the participant through:

1. **Connect a wallet.** A browser wallet (EIP-1193, such as MetaMask) identifies the operator. No WalletConnect project or other account is used.
2. **Agree to the request.** The participant signs the API's `consent_statement` (EIP-191) and the page sends it to `POST /participant/{setupToken}/consent`. Declining sends nothing.
3. **Read access to the repository.** Installing the Leash GitHub App, shown only when `github_access` was requested. In real mode this step says the GitHub App isn't set up yet (see limitations).
4. **Control of the agent's wallet.** Shown only when `agent_wallet_control` was requested: `wallet-challenge`, sign the returned message, then `wallet-verify` with role `agent_wallet`.

When nothing is left, the API starts processing and the page says so. Existing-agent proof (`agent_control`) is shown as not available yet.

The browser never calls the API. Server components and server actions in `src/app/participant/[token]` call it through `src/lib/participant/client.ts`, because the API has no CORS and setup links are capabilities. Responses are validated with the schemas in `src/lib/participant/schema.ts`, which use the shared types from `@leash/shared`. Participant pages send `no-store`, `no-referrer` and `noindex` headers.

## Commands

From the repository root, after `pnpm install --frozen-lockfile`:

| Command | Purpose |
| --- | --- |
| `pnpm --filter @leash/web dev` | Dev server on http://127.0.0.1:3000 |
| `pnpm --filter @leash/web build` | Production build |
| `pnpm --filter @leash/web typecheck` | TypeScript |
| `pnpm vitest run apps/web` | Tests for the mock participant API and response schemas |

## Configuration

Copy `.env.example` to `.env.local` in this app to change the defaults. No secrets are needed.

| Variable | Default | Meaning |
| --- | --- | --- |
| `LEASH_API_URL` | `http://127.0.0.1:3002` | Where the web server reaches `apps/api`. Server-side only. |
| `LEASH_API_MOCK` | `0` | `1` uses the in-memory mock instead of the API. Refused when `NODE_ENV=production`. |

## Mock mode (local development only)

The real API needs PostgreSQL and real adapters. To work on the UI without them, start the dev server with `LEASH_API_MOCK=1` and open:

http://127.0.0.1:3000/participant/mock-setup-link-for-local-ui-development-01

The page shows a "Mock API" banner. The mock (`src/lib/participant/mock.ts`) follows [docs/api-contract.md](../../docs/api-contract.md) and the API's participant routes: it checks consent and wallet signatures for real, consumes wallet challenges once, closes the link when every step is verified, and marks every outcome `detail.mock = true`. The GitHub step offers three labeled simulations: an install with the requested repository, one without it (the "repository not granted" failure), and GitHub not answering (an `unavailable` outcome, shown as "try again later" rather than as a mistake). A "Mock test wallet" with a random in-memory key replaces the browser wallet. Mock state lives in the dev server's memory; restart the server to reset it. The mock proves nothing about Leash and must not be used for demos or acceptance.

## Limitations

- **Setup link origin:** the API's `setup_url` points at the API's JSON route by design; the organizer server is meant to map the token to this page. That mapping comes with the dashboard; until then, swap the origin by hand.
- **GitHub install state:** `POST /participant/{setupToken}/github-installed` needs an install `state` that Part 1 issues and validates. The real GitHub step, its callback route and that state are follow-up work with the GitHub App (row 4).
- **Consent verification:** in real mode the API answers `503 adapter_unavailable` until the operator adapter (`verifyConsent`, row 4) is wired in. The page reports that and records nothing.
- **Logs:** the Next.js dev server logs request paths, which include setup tokens. Don't share dev logs; a deployment needs sanitized access logs.
- No browser end-to-end test yet; the flow was checked by hand in mock mode.
