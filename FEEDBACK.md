# Bloxchain integration feedback

Updated: 2026-12-05. Leash uses `@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0 and viem 2.58.8 on Sepolia (chain ID 11155111). This file records what we observed while building and running the integration. It is based on local Foundry and fork tests and one live Sepolia run.

**Builder Feedback Form:** not submitted yet. It will be submitted with a link to this file and the repository.

## What we built

Each qualified agent gets a governed Bloxchain account:

- The participant's operator administers the account. The agent's executor can only sign one action: recording a research-result hash in the organizer's receipt contract.
- A separate broadcaster sends the signed action, and a recovery key is set.
- The receipt contract accepts a hash only from the authorized account, not from the agent's own key.

## The live Sepolia run

One real request was run end to end on 2026-12-05. Evidence: [onleash-qualified-agent.json](docs/deployments/onleash-qualified-agent.json).

- **Governed account:** [`0x2aB9A61374476420A5Af7b86FB0aFa5bF2CC6a81`](https://sepolia.etherscan.io/address/0x2aB9A61374476420A5Af7b86FB0aFa5bF2CC6a81).
- **Permitted action:** the [research receipt](https://sepolia.etherscan.io/tx/0x5d2929229026b8fd236e8959310955a380b0655de4114155d7de4c94beffd253) mined with exactly one completed inner execution.
- **Fees:** all ten operational transactions cost 0.0000497 test ETH together.
- **Rejected action:** a [scripted negative test](https://sepolia.etherscan.io/tx/0x7e8dc19f7f03bf03c88971aa54847cab36816559b67154cc3dccf1b3aaeae91e) with the same restricted executor, sent by the broadcaster, calling a target the policy does not allow (the operator address). It mined in block 12277394 and Bloxchain reverted it with `TargetNotWhitelisted`. Replaying the call at that block gives the same error. It is a test, not a decision by the agent.

Gas used by the Bloxchain transactions:

| Step | Gas used |
| --- | --- |
| Create the governed account | 76,742,667 |
| Configure the guard (allowed target) | 5,313,457 |
| Configure roles and actions | 14,284,781 |
| Submit the receipt through the account | 1,623,659 |
| Rejected call (reverted) | 110,483 |

## What worked well

- **The official address manifest and the SDK's network and gas helpers.** Account creation used 76.7M gas, close to the SDK's 100M factory gas overlay for Sepolia. A generic gas limit would have failed. Keeping addresses and gas settings together in the SDK avoided guessing.
- **Role separation is enforced on chain.** The account itself rejected assigning signing and broadcasting for the same selector to one role (`ConflictingMetaTxPermissions`). That pushed us into a cleaner design, with signing and broadcasting held by separate keys.
- **Policy readback.** We could read factory lineage, owner, recovery, timelock, roles, wallets, allowed functions and targets, and guard hooks from chain. This let us check the policy independently instead of trusting our own configuration.

## What was hard, and suggestions

1. **Outer success does not mean inner success.** A mined `requestAndApproveExecution` transaction can succeed while the inner operation fails or is cancelled. We decode inner outcomes for the account and require exactly one completed execution. **Suggestion:** examples that show both failure layers, and the event or status that proves success.
2. **Configuration is hard to get right the first time.** Executor and broadcaster permissions, exact function and action assignments, and EIP-712 meta-transaction signing all have to line up. **Suggestion:** a minimal end-to-end example that configures one restricted executor, signs, broadcasts and then reads the policy back.
3. **Reads across blocks.** Policy reads take several calls. If the chain advances between them, the combined view can mix two blocks. We detect a block change and report the check as unavailable, then retry. During the live run, one policy read came back unavailable and passed on retry. **Suggestion:** a way to run all policy reads at one block (a block tag or a batched read).
4. **Gas is high on Sepolia.** Creating and configuring the account used about 96M gas. That was fine with faucet funds, but worth stating up front in the docs, with expected figures per network.

## Not covered yet

- Key rotation, automatic fee replacement and deeper reorg monitoring: these are not implemented on our side.

Integration code: [`packages/identity/src/governed.ts`](packages/identity/src/governed.ts), [`contracts/src/ResearchReceipt.sol`](contracts/src/ResearchReceipt.sol), [`contracts/test/BloxchainPolicy.t.sol`](contracts/test/BloxchainPolicy.t.sol) and the [chain integration notes](docs/chain-integration.md).
