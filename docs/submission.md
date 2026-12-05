# ETHGlobal submission draft

A draft to paste into the ETHGlobal Agentic Markets form. Every value is from the live run on 2026-12-05. Before submitting:

- add the video link;
- recheck the [prize requirements](https://ethglobal.com/events/agenticmarkets/prizes), in case they changed.

## Project name

Leash

## Short description (under 100 characters)

Agent access, under your control: one identity, scoped consent, onchain-governed actions.

## Description

AI agents are starting to work across apps, teams and events. Each new destination asks the same questions: whose agent is this, what can it do here, and how do we cut off its access?

Leash gives agent owners and organizations one place to answer them:

- **Register an agent once.** It gets an identity others can discover.
- **Connect it with exact consent.** The owner sees and signs the precise access an organization asks for: a role, resources, an expiry and a call limit.
- **Qualify it with evidence.** An organizer asks for checks: GitHub access, wallet control, ENS identity, account policy, runtime health and a sample task. Every result carries its method, observation time and evidence, and the result is signed.
- **Govern what it does onchain.** The agent acts through a Bloxchain governed account. Its key may only record a research-result hash in the organizer's receipt contract, and anything else is reverted on chain.
- **Revoke at any time.** Revoking a connection or disabling an agent takes effect on the next authorization check.

The demo flow is a GitHub research agent joining a hackathon. The agent researches an approved public repository, and its signed result is verified independently. It records the result hash through its governed account. The organizer's portal discovers the agent through ENS, verifies the signed qualification and unlocks the challenge. The portal rechecks current evidence on every visit, so expired or revoked qualification relocks it.

## How it's made

- **Stack:** TypeScript monorepo (pnpm). Next.js apps for the platform, organizer dashboard and receiving portal. A Fastify API with PostgreSQL (Supabase), and a background worker. Deployed on Vercel.
- **Identity (ENS):** each qualified agent gets an ENSv2 subname under `onleash.eth` on Sepolia, with records for its ERC-8004 registration, A2A endpoint and context. The receiving portal resolves the name on chain, with no hard-coded endpoint, and checks binding and resolution as separate qualification checks.
- **Governed execution (Bloxchain):** `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0, using the official Sepolia factory. Each agent's account separates the roles:
  - the operator administers;
  - a restricted executor signs only the receipt call;
  - a separate broadcaster sends it;
  - a recovery key is set.

  A guard whitelists the single receipt target. We verify the inner execution status, not just outer transaction success, and read the policy back from chain.
- **Signed results:** versioned Ed25519 envelopes with per-check observation times, delivered by webhook. Retries keep the same signed bytes.
- **Custody and safety:** typed approvals for publication and account policy. Journaled, fee-capped signing with persisted transaction bytes, so a retry never double-sends. No private keys in the app or the repository.

## Links

- Repository: https://github.com/Samarth208P/Leash
- Live app: https://onleash-pearl.vercel.app
- Receiving portal: https://onleash-portal.vercel.app
- Onchain evidence: https://onleash-pearl.vercel.app/evidence
- Video: _add the link after recording_

## ENS: how we used it

- **Name:** `agent-fe2ea02d43364531b0b95b1cab09c8e7.onleash.eth` (Sepolia), registered by Leash for a qualified agent.
- **Records:** the ERC-8004 registration (token 11779), the A2A endpoint and the agent context. They are written in the setup transactions listed on the evidence page.
- **Discovery:** the receiving portal resolves the name on chain to find the agent's endpoint and identity (`apps/sample-portal/src/app/discover.ts`). Admission requires both the `ens_binding` and the `ens_resolution` checks.
- **Not used:** ENSIP-28 account consent and ENSIP-31 payment preferences are not implemented, so we don't claim them.

## ParticleCS / Bloxchain: how we used it

- **Governed account:** `0x2aB9A61374476420A5Af7b86FB0aFa5bF2CC6a81` on Sepolia.
- **Permitted action:** the [research receipt](https://sepolia.etherscan.io/tx/0x5d2929229026b8fd236e8959310955a380b0655de4114155d7de4c94beffd253), mined with exactly one completed inner execution.
- **Rejected action:** the [policy rejection](https://sepolia.etherscan.io/tx/0x7e8dc19f7f03bf03c88971aa54847cab36816559b67154cc3dccf1b3aaeae91e), mined in block 12277394 and reverted by Bloxchain with `TargetNotWhitelisted`. It is a scripted negative test with the same restricted executor, not an agent decision.
- **Feedback:** [FEEDBACK.md](https://github.com/Samarth208P/Leash/blob/main/FEEDBACK.md). The Builder Feedback Form was submitted on _add the date_.

## Limitations to state honestly

- The evidence covers one reviewed Sepolia request, not automatic publication for every agent.
- The operational keys are separate but held on one workstation, so this is pilot custody, not institutional custody.
- The research agent reads public repositories only, with no model. Private repositories and per-agent containers are out of scope.
- Hosting uses free tiers, with no availability guarantee.
