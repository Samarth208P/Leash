# @leash/web

Owner: djay. Participant setup flow (row 1 of [djay.md](../../djay.md)); the organizer dashboard is not built yet.

For the proposed publication and policy approval screens, read the [identity and governed-account plan](../../docs/identity-and-accounts/README.md).

## Participant setup flow

`/participant/{setupToken}` is the page behind the setup link an organizer gets from `POST /v1/agent-requests`. It shows the request, the exact consent statement and what's left, and walks the participant through:

1. **Connect a wallet.** A browser wallet (EIP-1193, such as MetaMask) identifies the operator. No WalletConnect project or other account is used.
2. **Agree to the request.** The participant signs the API's `consent_statement` (EIP-191) and the page sends it to `POST /participant/{setupToken}/consent`. Declining sends nothing.
3. **Read access to the repository.** Installing the Leash GitHub App, shown only when `github_access` was requested. In real mode, when the four GitHub variables below are set, it shows an "Install the Leash GitHub App" button; otherwise it says the App isn't set up on this server.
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

Copy `.env.example` to `.env.local` in this app to change the defaults. Only the optional GitHub install step needs secrets.

| Variable | Default | Meaning |
| --- | --- | --- |
| `LEASH_API_URL` | `http://127.0.0.1:3002` | Where the web server reaches `apps/api`. Server-side only. |
| `LEASH_API_MOCK` | `0` | `1` uses the in-memory mock instead of the API. Refused when `NODE_ENV=production`. |
| `GITHUB_APP_SLUG`, `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET` | unset | Your GitHub App's slug and OAuth client credentials. Server-side only. |
| `LEASH_GITHUB_STATE_SECRET` | unset | At least 32 random bytes, identical to the API's value. Signs install states. |

## Mock mode (local development only)

The real API needs PostgreSQL and real adapters. To work on the UI without them, start the dev server with `LEASH_API_MOCK=1` and open:

http://127.0.0.1:3000/participant/mock-setup-link-for-local-ui-development-01

The page shows a "Mock API" banner. The mock (`src/lib/participant/mock.ts`) follows [docs/api-contract.md](../../docs/api-contract.md) and the API's participant routes: it checks consent and wallet signatures for real, consumes wallet challenges once, closes the link when every step is verified, and marks every outcome `detail.mock = true`. The GitHub step offers three labeled simulations: an install with the requested repository, one without it (the "repository not granted" failure), and GitHub not answering (an `unavailable` outcome, shown as "try again later" rather than as a mistake). A "Mock test wallet" with a random in-memory key replaces the browser wallet. Mock state lives in the dev server's memory; restart the server to reset it. The mock proves nothing about Leash and must not be used for demos or acceptance.

## Limitations

- **Setup link origin:** the API's `setup_url` points at the API's JSON route by design; the organizer server is meant to map the token to this page. That mapping comes with the dashboard; until then, swap the origin by hand.
- **GitHub install:** the button calls a server action that signs a 15-minute start state, keeps the setup token in an HttpOnly cookie keyed by the state's nonce (the token never goes to GitHub) and redirects to `github.com/apps/{slug}/installations/new`. GitHub returns to `/github/callback` (`src/app/github/callback/route.ts`), which checks the state and cookie, exchanges the OAuth code to confirm the returning GitHub user can see the installation, signs a 5-minute verified state and posts it to the API. The participant lands back on the setup page with a `?github=` status message. Open the page on the same host as the App's callback URL (`127.0.0.1` vs `localhost` matters for the cookie).
- **Consent verification:** in real mode the API answers `503 adapter_unavailable` until the operator adapter (`verifyConsent`, row 4) is wired in. The page reports that and records nothing.
- **Logs:** the Next.js dev server logs request paths, which include setup tokens. Don't share dev logs; a deployment needs sanitized access logs.
- No browser end-to-end test yet; the flow was checked by hand in mock mode.
