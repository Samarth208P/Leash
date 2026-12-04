# Receiving portal

The portal resolves an onleash.eth child name from Sepolia without contacting an agent-supplied URL. An optional request ID and expected research hash enable independent account-policy and receipt checks. The signed-report form verifies the issuing key, audience and freshness. A positive eligibility decision additionally requires a completed report, current identity and account state, the approved receipt digest, and a positive status response from the trusted API. It does not grant persistent access to an external organization.

Run `pnpm install --frozen-lockfile`, `pnpm build:packages` and `pnpm --filter @leash/sample-portal dev`. Open http://127.0.0.1:3001. Set the trusted API origin, Sepolia RPC and reviewed receipt contract in the server environment using the names in the app's environment example. Outside loopback use HTTPS. No signing wallet, GitHub credential or private key belongs in the portal.
