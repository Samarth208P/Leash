# onleash web

Owner of frontend integration: djay. Scout provides the public landing page, guide, organizer workspace and participant wallet flow. Run `pnpm install --frozen-lockfile` and `pnpm build:packages` from the root, then `pnpm --filter @leash/web dev`. Open http://127.0.0.1:3000. For a production build use `pnpm --filter @leash/web build` followed by `pnpm --filter @leash/web start`.

## Using the app

- Open the dashboard, expand Workspace connection and enter your organization key. Obtain keys using the [local setup instructions](../../docs/local-setup.md). A successful API read establishes a one-hour HttpOnly, SameSite=Strict cookie scoped to the dashboard. Production sets Secure. Serve over HTTPS outside loopback. Disconnect clears the cookie. Never use an organization key in a URL.
- Create a request with a deadline within 30 days. Copy the private participant invitation before leaving the confirmation page. Each unchanged submission retries with its original idempotency key while the form remains open. The API does not reissue the private URL on a list/detail read.
- Participants open their invitation, review the exact consent statement, then use their own injected browser wallet. The page supports a request-bound GitHub installation callback, wallet challenges and external-agent signature challenges. A request-bound GitHub installation state must come from a trusted integration. The frontend does not manufacture it or provision operator/runtime adapters.
- Inspect requested checks, timestamps, evidence and report downloads from a request. Refresh queues the selected existing check. Open the receiving portal for independent verification. A completed run alone does not grant admission.
- Production renders all workspace routes without a connection. Server actions validate API responses and display failures in a dismissible top notification. Unknown counts remain blank. No sample records or simulated wallets enter the product.

## Configuration and checks

Copy `.env.example` to `.env.local`. Set `LEASH_API_URL` on the server and `NEXT_PUBLIC_RECEIVER_URL` at build time when using a remote receiving portal. Keep setup tokens out of HTTP logs and analytics. The old `LEASH_API_MOCK` switch has no effect. Mock fixtures remain restricted to tests.

Run `pnpm --filter @leash/web typecheck`, `pnpm vitest run apps/web` and `pnpm --filter @leash/web build`. To exercise the production browser flow, build the API and web app, set `TEST_DATABASE_URL` to a **local** PostgreSQL instance where the test user may create a temporary database, then run `node apps/web/test/live-frontend.mjs`. Set `BROWSER_CHANNEL=msedge` to use installed Edge. The test creates and removes its own database, key and processes on ports 3190 and 3192.

Configure the four GitHub variables in the web environment example and register the matching HTTPS callback at `/github/callback`. The participant’s token stays in an HttpOnly cookie and never goes to GitHub. After consent, review and sign separate Sepolia publication and policy approvals. Each preview expires after at most five minutes.
