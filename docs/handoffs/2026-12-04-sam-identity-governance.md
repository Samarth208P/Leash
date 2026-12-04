# Identity and governed receipts

**Please take note — critical change:** this changes participant approval, testnet signing, and how a receiver verifies a governed agent. **Impact:** wallet consent, deployment configuration and verification outcomes. **Action required:** review with djay before enabling any signer or merging. No production deployment or permission grant is part of this change.

Sam owns the identity package, receipt and policy checks, and operator execution. The participant approval interface and receiver changes touch djay's area. PR #12 independently changes consent and GitHub verification. Preserve its request-bound verification and configuration when integrating the two branches.

## Proposed scope

- Derive separate policy and publication previews from the stored request and consent. Persist and verify typed signatures before signing any transaction.
- Resolve an agent from its public name, verify its identity and read its governed receipt. Keep the portal read-only.
- Exercise the flow locally, report exactly which dependencies were real, and leave custody outside the API. Do not use the parent administrator or participant private keys in a worker.
