# Bloxchain integration feedback

Date: 2026-12-04. Leash uses SDK 2.0.2 and contracts 2.0.0. Feedback is from local source integration and Foundry execution only. No Leash live-network account exists yet; the Builder Feedback Form has **not** been submitted.

We built a research receipt policy with operator administration, restricted agent signing, a separate broadcaster and recovery. Tests instantiate the actual factory/account and verify permitted receipt execution plus rejected target and administration attempts.

The official manifest and SDK network/gas helpers were useful: Sepolia's factory gas overlay differs substantially from a generic transaction limit. Keeping them together avoids using another network's assumptions.

Combining executor/broadcaster permission in one role reverted with `ConflictingMetaTxPermissions`. Separate roles resolved it. A minimal end-to-end example showing this restriction alongside EIP-712 signing, broadcasting and exact function/action assignments would ease initial configuration.

Outer receipt success does not establish inner operation success. We use `assertInnerSuccess` and scope decoded outcomes to the account. Examples should show both failure layers and the event/status that establishes successful configuration.

Further feedback requires the real Sepolia flow: faucet/gas requirements, deployment UX, discovery, recovery and mined rejection. Local simulation cannot substitute for those observations. See `packages/identity/src/governed.ts`, `contracts/test/BloxchainPolicy.t.sol`, and [integration notes](docs/chain-integration.md).
