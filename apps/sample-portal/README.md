# onleash receiving portal

Owner: djay. The receiving portal verifies exported research-agent envelopes against trusted Ed25519 keys, the receiving organization's expected organization/request IDs, freshness and the research qualification checks. A successful verification concerns the signed observation. It does not register an agent, look up a later run, grant repository access or persist admission.

From the root run `pnpm install --frozen-lockfile`, `pnpm build:packages` and `pnpm --filter @leash/sample-portal dev`. Open http://127.0.0.1:3001. Set `LEASH_API_URL` to the trusted API origin. In production use HTTPS. The verifier fetches `/.well-known/leash-keys` from that origin and refuses redirects. Users may upload a JSON file or paste its contents. Never paste private keys.

Run `pnpm --filter @leash/sample-portal typecheck` and `pnpm --filter @leash/sample-portal build`. The app uses the existing verification implementation in `@leash/identity`. ENS discovery and governed-account execution remain separate integration boundaries.
