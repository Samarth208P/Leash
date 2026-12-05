# Organization launch and integration blockers

Owner: sam. Branch: `sam`. Status: in_progress. PR: https://github.com/Samarth208P/Leash/pull/25

**Please take note — significant change:** guided organization integration, request-bound team rosters and hosted portal configuration. **Impact:** shared request validation, organization setup and deployment. **Action required:** djay reviews the final contract and deployment evidence before merge.

The user requests easier organization setup, a hosted demo, and completion of the remaining items in djay's status list. Work is based on main c0a508e, merged into sam without conflicts. No other local changes were present. This extends the active README PR; its review must be renewed for the final scope.

## Implementation order and acceptance

1. Resolve review decisions and README comments. Retain organization sessions in `platform_sessions` with disjoint subjects and disabled-organization checks. Keep `/connect-sessions`, exchange, authorization and token revocation API-key-only: these are backend integrations, not dashboard authority.
2. Implement the immutable request roster, adapter and dashboard field, with schema, consent binding, privacy and refresh tests. Use 1–500 addresses, reject duplicates, retain the existing body limit. Omit a new response count field; refresh rechecks current consent against the same immutable roster.
3. Add a guided organization setup page and exact per-event integration configuration. Preserve the provisioned organization-key boundary; never expose the demo organization's credential. Validate desktop/mobile and organization sign-in/out.
4. Configure the hosted portal's isolated database role and organization ID, deploy, and prove a real signed outbox delivery. Verify existing admin connectivity before deciding that password rotation remains outstanding.
5. Resolve receipt custody and implement per-request runtime signing with exact payload validation and tests before any public transaction. Keep the journaled broadcaster and existing account compatibility. A runtime refusal alone is not on-chain rejection evidence.
6. Prepare real wallet and Sepolia checks. User is available to sign in their wallet. Preserve separate publication and policy approvals, zero spending, and human review before integration merge.

Dependencies: existing free Vercel/Supabase services, dedicated funded testnet authorities, real wallet signatures, GitHub OAuth and runtime configuration. Report unavailable dependencies truthfully. No paid fallback or automatic merge.

Validation and final evidence will be appended as each step completes. Current state is not a completion claim.

## Implemented and checked

- Guided `/platform/organizations`, read-only research preset and per-event integration configuration; backend enforcement and exact callback remain required. No public signup or shared demo credential exposure.
- Request roster schema, dashboard field, current-consent adapter and digest evidence. The old roster assertion was updated for the additional evidence field.
- Optional request-derived receipt signer, separate runtime executor seed, signed research-proof validation, bounded receipt-only payload and journaled CLI transport. Existing operator-wallet signing remains available when the runtime signer is not configured. New cards prefer their per-request executor; legacy cards retain the configured executor fallback.
- **Please take note — critical change:** optional runtime custody of restricted executor keys. **Impact:** only configured runtimes can sign their recent research receipt, without ETH or operator authority. **Action required:** provision a separate secret only in the runtime, pin the receipt and fee cap, and validate fork execution before enabling public signing. Never put the executor seed in the API or frontend.
- Shared organization-session decisions recorded on the PR 26 handoff. README credits Codex/Claude and states agent disablement is permanent.
- Supabase admin connection verified as postgres in leash; no password reset needed. Provisioned a dedicated portal role with no leash schema usage and no CREATE privilege. `supabase/portal.sql` enables RLS and grants only receiver operations; production no longer creates schemas at request time.
- Portal production settings now include its organization ID and restricted DSN. Web deployment `dpl_B9BCMkHhWQP8nREGF29wHJCezb5C` and portal `dpl_ChSgs7zsKbNGzTxKd2agxgeyfzDi` are READY. The API deployment will follow the pushed implementation.
- `pnpm test` with isolated loopback PostgreSQL: 251 passed in 30 files. `pnpm typecheck`: passed. Web and portal production builds: passed.
- Hosted browser smoke passed actual wallet/agent signatures using disposable test keys, popup consent, PKCE exchange, protected access, usage, revocation, disable cleanup and mobile layout. This is not a real installed-wallet test.

## Deployment and integration evidence

- API and worker deployment `dpl_DQyUaJMzK1mGyp5kLYxiBDxLYbx9` is READY from pushed commit `da00f15`; production `/health` returns 200.
- Real worker/outbox delivery `4d530515-f572-475c-9ec6-62ab66a9f73a` for request `032c5edb-c18d-434f-bca3-8af337fe8629` reached the portal once with HTTP 200 at 2026-12-05T13:44:54Z. The challenge remains Locked as expected: this verifies signed delivery and denial, not qualified admission.
- Disposable Sepolia fork passed request-derived runtime signing, mined allowed receipt, a forbidden target reverted on chain, journal retry and revoked readback. This is local-fork evidence, not a public Sepolia transaction or proof of a particular revert reason.
- User supplied the Reown project ID; configured `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` in the existing web project's production environment. A fresh web deployment is required because this public configuration is compiled into the bundle. Never include private signing material in this variable.
- Fixed runtime API-origin rendering on organization/platform pages and the hosted demo link. Quickstart links point to the pushed `sam` document until integration merge.
- `pnpm lint`, web production build and diff checks passed. Browser coverage includes organization cookie sessions, configuration, logout revocation and dashboard connection, in addition to the existing owner flow.

Remaining: installed-wallet user confirmation, public Sepolia qualification and separate operational authorities, GitHub/runtime production configuration, and djay review/merge. No public receipt signature or chain transaction has been sent. Admin access was verified; no new database password rotation was performed.

### WalletConnect deployment follow-up

Production web deployment `dpl_3ie2ra62us1BoWbuTEqeGS6zrHdi` from pushed `53fff46` includes the supplied project ID. Browser verification showed all wallet options, then exposed a QR rendering crash: `cuer@0.0.3` passed `border: 0` to `qr@0.7.2`, which requires a positive border. A reproducible pnpm patch requests one border module and removes that padding ring before Cuer draws its existing symbol. No wallet/session protocol or signing authority changes. Keep the patch until an upstream Cuer version supports this QR API; removing it prematurely breaks mobile-wallet connections. The installed-renderer regression test passes. Organization and dashboard browser tests passed with actual logout invalidation; production QR verification follows the corrective deployment.

Corrective production deployment `dpl_FeHixV7yU1kiGFA4Q9bEm8qK27cx` from pushed `78bd929` is READY. Live browser verification opened WalletConnect and displayed “Scan with your phone” with its QR Code successfully. User domain allowlist guidance: `onleash-pearl.vercel.app`, without a page path; no native app ID needed. Wallet connection and owner sign-in still require the user's wallet participation.
