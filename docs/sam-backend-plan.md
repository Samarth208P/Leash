# Sam backend implementation

Owner: sam. Branch: `sam`. Status: `ready_for_review`. Base: `main` at `2a5108e`. Changes proposed in [PR #4](https://github.com/Samarth208P/Leash/pull/4); consult GitHub for merge/CI state.

**Please take note — significant change:** this task introduces the backend persistence, authentication and signing contracts. **Impact:** djay's consumers must use the documented versioned API and shared schemas. **Action required:** review these contracts before integration; do not merge until the other contributor has reviewed the final head.

## Scope and order

1. Strict shared schemas and organization-scoped API; hashed credentials, expiring participant capabilities, bounded inputs and request idempotency.
2. PostgreSQL migrations and durable jobs/steps; transactional state transitions and an outbox; interruption/retry tests against PostgreSQL.
3. Dependency-injected Part 1 adapters and explicit unavailable outcomes when not configured; refresh creates new observations without repeating provisioning.
4. Ed25519 signed envelopes/public keys; durable webhook retries with stable delivery IDs and restricted egress.
5. Persisted, one-use, audience/request-bound wallet and agent challenges; preserve distinct wallet roles.
6. Research-backed ENSv2/ERC-8004/Bloxchain interfaces, readback and receipt contract, with local tests. Record remaining live-network gates honestly.

Affected paths: `apps/api`, `packages/shared`, `packages/identity`, `contracts`, setup and handoff docs. Both plan shared-contract sections will be updated together. No frontend implementation or edits to djay's runtime/GitHub/operator packages are intended. No open PRs or unresolved starter review threads were found at task start; `origin/djay` has no implementation beyond the earlier plans.

## Proposed integration contract

Add `ens_resolution` and `account_policy` checks and role-labeled governed-account evidence. API uses snake_case fields, bearer organization API keys, required `Idempotency-Key` on creation and refresh, opaque short-lived participant tokens, and strict Zod schemas. A result is a versioned signed envelope with the exact payload bytes encoded as base64url; receivers verify Ed25519 before interpreting it. Refresh accepts only originally requested checks; it never expands consent. Integration adapters receive a stable operation ID and must reconcile side effects before retrying. No adapter may return fabricated success when a dependency is missing.

These are reversible implementation proposals for review, not an assertion of both contributors' approval. No merge or real-money spend is authorized by this document.

## Dependencies and evidence

The user confirmed no ENS parent or funded deployer is configured and requested local build/testing. Live registration, governed-account transactions, hosted demo and sponsor acceptance remain external gates. Part 1 functions are currently empty. Test doubles will be confined to tests; the running API reports missing adapters explicitly.

Acceptance: cross-tenant 404s, setup expiry, invalid/replayed signatures, concurrent idempotency, durable restart and step reuse, refresh freshness, truthful partial failures, signature tampering rejection, outbox retry/deduplication, restrictive webhook egress, and governed receipt authorization. Run relevant unit/integration/contract tests, `pnpm check`, `pnpm build`, compiled-server smoke and diff/doc consistency checks. No assertion of enterprise readiness without deployment/load/security review.

Implementation and validation evidence are in the [backend handoff](handoffs/2026-12-04-sam-backend.md). The scope proposal is implemented for review; network acceptance remains blocked on the listed prerequisites. CI is restricted to public `Samarth208P/Leash` under the user's explicit account constraint.
