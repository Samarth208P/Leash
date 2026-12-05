# Proposal: the runtime receipt tool

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: proposed
PR: https://github.com/Samarth208P/Leash/pull/22
Base: `main` at `b027b65` (PR #21 merged)

## Significant change notice

None. This PR is documentation only and proposes a design. Nothing changes until sam agrees.

## Summary

- `docs/identity-and-accounts/receipt-tool-proposal.md` proposes how the agent itself signs its research receipt:
  - The runtime derives an executor key for each request.
  - It publishes the executor address in its agent card.
  - It signs only the exact `submitReceipt` meta-transaction for a result it produced.
  - The existing journaled broadcaster still pays gas.
- It replaces today's single global `LEASH_EXECUTOR_ADDRESS`, signed by hand through a loopback wallet.
- The plan's README links to the proposal.

## Detailed work completed

- Read `submitGovernedReceipt`, `chain-command.ts`, `services/chain-plan.ts`, `services/runtime.ts`, `packages/agent` and `docs/chain-integration.md` to describe the current state accurately.
- Checked that `loadChainPlan` takes the executor from the stored agent record, so the participant's policy preview needs no change.
- Checked that only `config.ts` and the provisioning code in `runtime.ts` read `LEASH_EXECUTOR_ADDRESS`.

## Contracts and setup

None yet. If accepted:
- one new agent-card field, `leash_executor_address`;
- one new A2A operation, `sign-receipt`;
- one new runtime secret, `LEASH_RUNTIME_EXECUTOR_SEED`.

## Validation

Prettier only; there is no code.

## Limitations and next actions

- **sam:** answer the open questions in the proposal: other uses of the global executor, who runs the broadcaster, and the key derivation scheme. Also confirm fork testing and the faucet budget.
- **djay:** after agreement, build the runtime and API parts described under "Changes by owner".
