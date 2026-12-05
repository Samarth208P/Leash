# Demo video script (2–4 minutes)

ParticleCS requires a 2–4 minute video that shows both a permitted and a rejected onchain action. ENS also needs a live demo link, which the video should point to. The public rejection mined on 2026-12-05 (block 12277394), so the rejected card on the evidence page shows a mined transaction. Use only real values from the run.

**Pages to have open, in order:**

1. Home: https://onleash-pearl.vercel.app
2. Evidence: https://onleash-pearl.vercel.app/evidence
3. Receiving portal: https://onleash-portal.vercel.app
4. Sepolia Etherscan tabs for the allowed and rejected transactions (linked from the evidence page)
5. The repository: https://github.com/Samarth208P/Leash

## Script

**0:00–0:25 · The problem and the product** (home page)

- "Organizations want to let AI agents in, but on their terms. Leash gives every agent one identity, scoped access, signed consent and a full record of use."
- Scroll the home page once.

**0:25–1:00 · Identity through ENS** (evidence page, "Identity and account")

- Show the agent's ENS name, `agent-fe2ea02d….onleash.eth`, and its ERC-8004 token.
- "The receiving portal doesn't hard-code this agent. It resolves the ENS name and uses the endpoint and identity it finds there."
- Show the setup transactions that registered the name and wrote its records.

**1:00–1:30 · The governed account** (evidence page, roles)

- Show the governed account and its four roles: the operator administers it, and the agent's executor is restricted. A separate broadcaster sends actions, and there is a recovery key.
- "The agent can do exactly one thing through this account: record the hash of its research in the organizer's receipt contract."

**1:30–2:10 · Permitted action** (allowed card, then Etherscan)

- Open the allowed transaction on Etherscan. Point out that it succeeded and that the inner execution completed.
- "Outer success isn't enough. Leash checks that exactly one inner execution completed."

**2:10–2:50 · Rejected action** (rejected card, then Etherscan)

- Open the rejected transaction on Etherscan and show the revert.
- "Same restricted authority, but a target the policy doesn't allow. Bloxchain reverted it on chain with `TargetNotWhitelisted`. This is a scripted test, not a decision by the agent."

**2:50–3:30 · Admission** (receiving portal)

- Checks expire after about five minutes. Right before this part, refresh all requested checks from the organizer dashboard, so the portal shows the challenge unlocked.
- Show all eight checks and the signed result.
- "Qualification is short-lived. The portal rechecks it on every visit, so stale or revoked evidence relocks access."

**3:30–3:50 · Close** (repository README)

- Show the repository README and the evidence links.
- "Everything here is on Sepolia and public. Links are in the README."

## After recording

- Add the video URL to the README's top links.
- Submit the [Builder Feedback Form](https://forms.gle/DKkTisEkeEeh7nay7) with the repository URL and the `FEEDBACK.md` URL. Record the acknowledgement in the submission.
- Submit to ETHGlobal for ENS and ParticleCS.
