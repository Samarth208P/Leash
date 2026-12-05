# Basic ENS and Bloxchain rehearsal

Owner: sam; UI/runtime review: djay. Public transactions, video recording and form submission are intentionally deferred until the demonstration. This checklist separates a working local rehearsal from completed sponsor qualification.

## Run the basic workflow locally

Use Node 22, pnpm 11.9.0, Docker PostgreSQL and Foundry v1.10.1 on PATH. From the repository root, run each command only after the previous command succeeds:

```sh
pnpm install --frozen-lockfile
pnpm db:up
pnpm build:packages
pnpm --filter @leash/api build
forge test --root contracts
node packages/identity/test/governance-fork.mjs --with-identity --with-db
pnpm demo:local
```

The fork uses current public Sepolia state but confines writes to a disposable local EVM. Local funding and signer grants are test fixtures. The SQL rehearsal uses a new schema on loopback PostgreSQL, exercises signed consent and policy approval, account creation/configuration, permitted receipt execution, idempotent retry, withdrawal and revocation, then removes that test schema. Publication tests check ENSv2 issuance, ERC-8004 binding and resolution. The full local demo includes the restricted executor's forbidden-target rejection. Never point these test scripts at hosted Supabase.

Success means those commands exit zero, the allowed action completes inside Bloxchain, the forbidden target is rejected by Bloxchain, and the signed result is verified. A successful outer transaction alone is insufficient. Tests must not be shown as public explorer evidence.

## Before the later live walkthrough

Follow [identity and governance operations](identity-governance-operations.md) for exact environment names, participant approvals and chain-command order. The hosted connection platform already exists; the qualification path additionally needs:

- Hosted managed research runtime, persistent independent signing seed and matching worker/runtime secret.
- GitHub App OAuth configuration, callback URLs and a real participant granting the selected public repository.
- Dedicated Sepolia issuer/writer permissions, a deployed ResearchReceipt, separate executor/broadcaster/recovery addresses and faucet funds.
- Manual participant consent plus separate publication/policy approvals. The operator CLI currently uses a loopback wallet RPC supporting typed-data and raw-transaction signing; an ordinary browser wallet connection alone does not supply that RPC. Review and arrange that signer bridge before rehearsal. Do not export a personal key into the application to work around it.

Publish the agent only after verifying the account policy. Resolve its actual child name through the portal, run the repository task and submit that current result's receipt. Run the negative test with `packages/identity/scripts/prove-rejection.mjs`: `--prepare` builds the unsigned forbidden-target transaction for review, and `--broadcast` signs and sends it through the loopback wallet RPC. Do this before recording. Preserve its mined receipt and distinguish a simulation error from a mined rejection.

## Record and submit later

Suggested three-minute recording:

1. 0:00–0:35: show the live app, agent ENS name and how another platform discovers its real endpoint and ERC-8004 identity.
2. 0:35–1:15: show consent, the research task and the governed Account's separate roles and permitted receipt target.
3. 1:15–2:15: execute the allowed action and show both its mined transaction and successful inner execution; then show the forbidden action's mined rejection and Bloxchain reason.
4. 2:15–3:00: show the verified result, explorer links, public repository and revocation controls.

Use actual values from the run. Add the live agent name, Account/receipt addresses, registration/configuration/allowed/rejected transaction links and video URL to README. Update root [FEEDBACK.md](../FEEDBACK.md) with observed integration experience, submit the [Builder Feedback Form](https://forms.gle/DKkTisEkeEeh7nay7) with the public repo and file URLs, and record its actual acknowledgement in the submission. Until then, leave completion unchecked.
