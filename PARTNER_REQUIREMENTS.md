# Leash — ENS and ParticleCS acceptance plan

Target partners: **ENS and ParticleCS**. Both are required for this hackathon build. Checked against the [official Agentic Markets prize page](https://ethglobal.com/events/agenticmarkets/prizes) on 2026-12-04. This is a build and submission checklist, not a claim of completed integration or prize eligibility. A box is ticked only when linked evidence exists (status 2026-12-05).

## ENS requirements

The ENSv2 agent-integration prize requires meaningful identity/discovery use, registered names resolving on Sepolia or Mainnet, functional behavior without hard-coded results, and a working live-demo link; video alone is insufficient. Mainnet is a bonus.

- [x] Real ENSv2 integration with registration and resolution evidence. The subname registration and record transactions, and verified `ens_binding` and `ens_resolution` checks: [evidence](docs/deployments/onleash-qualified-agent.json).
- [x] Registered agent name on an accepted network: `agent-fe2ea02d43364531b0b95b1cab09c8e7.onleash.eth` on Sepolia.
- [x] Receiving portal discovers and uses the agent through resolution: `apps/sample-portal/src/app/discover.ts`, and admission requires both ENS checks. The live portal unlocked on 2026-12-05.
- [x] Public working demo URL, with live chain reads and no fabricated check results: https://onleash-pearl.vercel.app, https://onleash-portal.vercel.app, and the [evidence page](https://onleash-pearl.vercel.app/evidence).

## ParticleCS requirements

Use current public `@bloxchain/contracts` and `@bloxchain/sdk`, official deployment addresses, and at least one governed Account on a supported network. Provide a public repository with setup, architecture and explorer/transaction links; a 2–4-minute video demonstrating permitted and rejected on-chain actions; root-level `FEEDBACK.md`; and the completed Builder Feedback Form linking the repository and feedback file. Note form completion in the submission.

- [x] Required packages, official addresses, supported network, and deployed governed Account: SDK 2.0.2, contracts 2.0.0, Sepolia, and account `0x2aB9A61374476420A5Af7b86FB0aFa5bF2CC6a81` ([evidence](docs/deployments/onleash-qualified-agent.json)).
- [x] Public repository and reproducible setup with on-chain evidence: this repository, [local setup](docs/local-setup.md) and the [deployment records](docs/deployments).
- [ ] Video showing both execution outcomes. Both are mined and on the [evidence page](https://onleash-pearl.vercel.app/evidence); the [script](docs/demo-video-script.md) is ready.
- [ ] Root-level feedback file, submitted form, and submission acknowledgement. [FEEDBACK.md](FEEDBACK.md) is written; the form and submission are not done.

Source for both checklists: [partner prize requirements](https://ethglobal.com/events/agenticmarkets/prizes). Recheck before submission for changes.

## Product behavior we will build

Leash creates or connects an agent, verifies its setup, assigns a discoverable identity, and configures a governed account for its approved work. The organizer receives separate evidence for identity, readiness, and account permissions. A name is not proof of competence; account permissions do not guarantee safe off-chain behavior.

The demo remains a GitHub research-agent onboarding flow. Its on-chain task is to record a hash of its completed research result in an organizer's receipt contract. No private repository content, report text, tokens, or prompts go on-chain. Use a public demonstration repository and keep the report available through the authorized portal.

1. Organizer requests an agent with repository access and the receipt-submission permission.
2. Participant consents; Leash creates/connects the agent and runs the qualification task.
3. An operator-controlled Bloxchain Account is configured with a restricted agent executor. The operator retains administration; the agent cannot grant itself rights. Ownership, recovery, revocation, and execution keys must be documented before provisioning.
4. Leash registers an ENSv2 agent name and publishes approved endpoint and identity/account references. The portal resolves the name using the supported resolver, validates the references, and contacts the resolved endpoint. It must not substitute a hard-coded agent endpoint.
5. The agent submits its research-result hash through its governed Account to the approved receipt-contract function. The transaction succeeds.
6. Using the same restricted authority, a scripted negative test attempts a prohibited permission change or disallowed target/function. The governed Account rejects it on-chain. Clearly label this as a test, not a spontaneous model decision.
7. The dashboard shows the name, resolved identity, readiness results, account policy, and evidence for both transactions. The organizer verifies the signed result and admits the agent.

The receipt contract must authorize the governed Account, rather than accept the agent's unrestricted external key as an equivalent caller. The rejection must come from Bloxchain enforcement, not a disabled button, server-side filter, or unrelated receipt-contract error. Capture a mined failed transaction and its revert evidence where the network/tooling permits; simulation alone does not demonstrate on-chain rejection. Never report a prevented or unsent transaction as mined.

The exact restricted-call configuration is an implementation spike: verify it against the current SDK before wiring the UI. If the SDK cannot enforce the proposed target/function restriction, resolve that design gap before claiming the demo passes.

## Implementation responsibilities

| Owner | Required additions | Acceptance evidence |
| --- | --- | --- |
| Part 1 — djay | Consent and policy presentation; show ENS discovery and account roles; agent receipt-submission tool; allowed/rejected outcome view; deployed participant and organizer flows. | Fresh browser walkthrough of the actual hosted flow; real resolved endpoint; report and transaction links. |
| Part 2 — sampy | ENSv2 registration/resolution and approved records; Bloxchain account provisioning/configuration; minimal receipt contract; policy readback; result signing and evidence persistence. | Network/address/version manifest; registration and account transactions; successful receipt; Bloxchain rejection evidence. |
| Together | Shared types, integration run, README, feedback, recording and submission. | Reproducible public repository; live demo; 2–4-minute recording; actual form-completion acknowledgement. |

Add proposed `ens_resolution` and `account_policy` checks to the shared contract during implementation. Keep these separate from `ens_binding` and `agent_wallet_control`. Include governed account chain/address, operator/executor roles, observed policy, observation time, and evidence references. A smart account is not an EOA: choose a supported verification method rather than assuming an EIP-191 signature proves account control.

Provisioning retries reuse the same identity and account. Refresh runs re-read current records and permissions with new observation times. An old verified policy must not remain presented as current after revocation.

## Integration gates

- [x] **G0 — Validate dependencies:** choose a controlled ENS parent; prove ENSv2 registration/resolution; verify current Bloxchain packages, official network addresses, factory deployment and permission configuration. Record versions and chain IDs. Sepolia is the preferred common network, subject to a successful deployment spike and funding/gas check.
- [x] **G1 — Complete the product flow:** onboarding, research agent, qualification, identity resolution, governed account configuration, signed result and portal admission.
- [x] **G2 — Prove permissions:** successful receipt submission and an on-chain policy rejection using the restricted executor; independently inspect policy and receipts. The [receipt](https://sepolia.etherscan.io/tx/0x5d2929229026b8fd236e8959310955a380b0655de4114155d7de4c94beffd253) and the [rejection](https://sepolia.etherscan.io/tx/0x7e8dc19f7f03bf03c88971aa54847cab36816559b67154cc3dccf1b3aaeae91e) are mined; the rejection was rechecked on chain and replayed at its block ([record](docs/deployments/onleash-policy-rejection.json)).
- [ ] **G3 — Publish and rehearse:** working hosted demo, public repo and setup instructions, evidence links, limitations, root feedback file, video, and completed sponsor form. Check the live demo from a fresh browser without developer credentials. Done: the hosted demo, the public repository and the evidence links. Pending: the video and the form.

Complete G0–G3 before secondary requester types, fleet management, payments, trading, or additional sponsors. Existing-agent support remains a product goal; prioritize one real provisioning path for the first complete demo.

## Technical sources and submission evidence

- [ENSv2 documentation](https://docs.ens.domains/ensv2/overview): use current official deployments and resolver APIs; do not assume an ENSv1-only implementation covers the brief.
- [Agent records](https://docs.ens.domains/ensip/26), [name-owned accounts](https://docs.ens.domains/ensip/28), and [payment preferences](https://docs.ens.domains/ensip/31) are linked by the prize page. Implement records relevant to this flow; payment support is not part of this MVP.
- [Bloxchain developer docs](https://docs.bloxchain.app/developers) and [official address manifest](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json). Resolve addresses from the current manifest and account for network-specific gas settings. Do not treat the shared implementation/template address as our deployed account.
- [Bloxchain Builder Feedback Form](https://forms.gle/DKkTisEkeEeh7nay7): submit real integration feedback after implementation. A draft feedback document does not mean the form has been submitted.

Before submission, the README must identify the live URL, demo video, exact ENSv2 features used, package versions, chain IDs, our agent name, ERC-8004 record, governed Account address, relevant integration files, and transaction evidence. Use actual observed values only. Keep feedback notes during implementation; create root-level `FEEDBACK.md` from those notes rather than inventing experience in advance.
