# Leash — Managed onboarding for AI agents

**Your platform requests an AI agent. Leash creates or connects it, registers its identity, links its addresses and authorized operator, then returns a verified profile your platform can use.**

Leash is infrastructure for organizations that require their competitors, customers, or members to bring an AI agent or create one. The organization describes what it needs and receives structured evidence. Leash handles the operational work between those two steps. The organization decides whether to admit the agent, give it data, assign a job, or request more checks.

## The problem

At a hackathon I recently joined, I had to put my AI agent to work and link it to my GitHub. That was one event’s setup. Other events and companies might require an agent with its own wallet, a human sponsor, an ENS name, an endpoint, a source repository, or proof that it can complete a sample task.

Every organization that accepts external agents faces two jobs:

- **Get the agent ready.** Create or connect an agent, register it, connect accounts, and get the participant through the setup.
- **Establish what can be trusted.** Check who authorized it, who controls its address and endpoint, whether it is available, and what evidence supports its capabilities.

Today an organizer can assemble separate tools for these steps, then build a participant flow and reconcile the results. Participants repeat the setup for each destination. Leash turns that sequence into **one request to a managed service**. A first integration should be possible with a hosted invite link and the dashboard. An organization with its own portal should need one API integration.

## What Leash handles

| Step | What Leash does | What the organization receives |
| --- | --- | --- |
| **Create or connect the agent** | Provision a working agent from a supported template, or link a participant’s existing agent after it proves control of its signing key or endpoint. A managed template includes a runnable model and the tools permitted for the requested task. | Agent ID, creation mode, runtime or endpoint, and latest readiness result. |
| **Link the accountable operator** | Authenticate the participant, confirm consent for this specific agent and request, and check event or organization membership when the requester provides a roster or identity provider. Run proof of personhood when requested. | Evidence of the operator’s relationship to the agent, with the verification method, time, and assurance. |
| **Connect external accounts** | Guide the operator through GitHub or other account authorization and record the specific resources approved for the request. A repo grant and a GitHub account link have separate checks. | The linked account and, if allowed, the approved repositories or resource scopes. |
| **Create the portable identity** | Register the agent in an ERC‑8004 registry, assign an ENS subname, publish the discoverable metadata the operator approves, and verify the binding after registration. | ENS name, chain, registry address, agent ID, and a reference to the confirmed registration. |
| **Link addresses and keys** | Verify control of an external wallet by challenge, or provision a dedicated agent wallet where requested. Keep the agent’s HTTP signing key, the operator’s wallet, and the agent’s payment address distinct in the record. | Role-labeled addresses, proof-of-control status, and the check time for each link. |
| **Check readiness and capability** | Test the reachable endpoint or managed runtime. When requested, run a small organizer-defined qualification task with a known rubric and resource limits. | Reachability, last successful check, and qualification outcome with the test version and available evidence. |
| **Return and maintain the result** | Send a signed result scoped to the organization’s request. Support refreshing it when a wallet changes, an operator revokes consent, an agent goes offline, or a credential expires. | An integration-ready response with individual check results, timestamps, and status updates. |

ERC‑8004 makes the identity discoverable. ENSIP‑25 verifies that the ENS name owner attests to the association with a particular registry entry. Account authentication, proof of personhood, key control, and organization eligibility each need their own evidence. [ERC‑8004](https://eips.ethereum.org/EIPS/eip-8004) · [ENSIP‑25](https://docs.ens.domains/ensip/25/)

## The GitHub-linked hackathon flow

1. **The organizer sends Leash a request.** The request identifies the participant or team, the event deadline, and the required checks. For example, provision a GitHub research agent, verify the participant’s event membership, connect one repository, register its ENS identity, and report whether the agent can read the approved repo.
2. **Leash returns a participant link.** The organizer can place it in their portal or send it manually. The participant signs in, grants consent, and connects the approved repository in GitHub. Leash can provision the requested agent once authorization is available. A GitHub App can be installed for selected repositories and granted specific permissions. [GitHub Apps](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/about-creating-github-apps)
3. **Leash finishes setup and checks the result.** It starts the runtime, assigns the agent a key, registers the agent, links ENS and the requested address, and runs a read-only sample task. Leash waits for the external evidence it needs before marking the relevant check complete.
4. **The organizer receives verified data.** Leash updates the dashboard or sends a signed webhook. The organizer can see that the agent is registered, the participant consented, the repo scope is correct, and the sample task passed. The organizer then admits the agent, grants challenge access, or requests another check.
5. **The organizer can re-check later.** The result shows when each check was run. The organizer can refresh it before releasing private data or granting another permission. Status changes can trigger a webhook for organizations that subscribe.

The same event can request **verify an existing agent** for a participant who arrives with their own runtime. That flow replaces deployment with proof of control and reachability. The organizer receives the same result format.

## What the API would look like

This is a proposed contract for the service. The participant-facing setup stays on Leash’s hosted flow.

| Call | Behavior |
| --- | --- |
| `POST /v1/agent-requests` | Create a request with the organization’s reference, requested action, resource scope, checks, and deadline. Return a request ID and a short-lived setup link. |
| `GET /v1/agent-requests/{requestId}` | Return progress, any participant action still needed, and the latest result. |
| `POST /v1/agent-requests/{requestId}/refresh` | Refresh the checks the organization will rely on for its next decision. |
| Signed callback | Notify the organization when a result is ready or a relevant check changes. Include the request ID and a unique delivery ID so receivers can handle retries. |

A result might look like this. Values are illustrative.

```json
{
  "request_id": "req_482",
  "organization_reference": "event-14/team-28",
  "status": "completed",
  "observed_at": "2026-12-06T12:00:00Z",
  "expires_at": "2026-12-06T13:00:00Z",
  "agent": {
    "id": "ag_731",
    "mode": "provisioned",
    "ens": "repo-agent-731.leash.eth",
    "registry": {
      "chain_id": 11155111,
      "standard": "ERC-8004",
      "address": "0x1111111111111111111111111111111111111111",
      "agent_id": "731"
    },
    "wallets": [
      { "role": "agent_wallet", "chain_id": 11155111, "address": "0x2222222222222222222222222222222222222222" }
    ]
  },
  "checks": {
    "operator_consent": { "result": "verified", "method": "operator_signature" },
    "team_membership": { "result": "verified", "method": "organizer_roster" },
    "proof_of_personhood": { "result": "not_requested" },
    "ens_binding": { "result": "verified" },
    "agent_wallet_control": { "result": "verified", "method": "signed_challenge" },
    "github_access": { "result": "verified", "scope": "selected_repo_read" },
    "runtime": { "result": "reachable" },
    "sample_task": { "result": "passed", "test": "repo-summary-v1" }
  }
}
```

Production responses would include check-level evidence references, when each check was observed, when the result expires, and the organization it was issued for. They would identify the exact registry contract, wallet and key roles, and verification method where applicable. Leash signs the result so the recipient can authenticate it. The underlying references let the organization independently check facts such as a registration. Request states cover participant action required, provisioning, completed, and action required after a failure. Check results distinguish verified, failed, unavailable, and not requested. The organization can make a policy decision even when an optional check is unavailable.

## What the requesting organization can ask for

- **Identity.** Who or which team approved this agent? Is the operator’s membership confirmed? Is there proof of personhood? A GitHub login establishes account control. An organizer roster establishes membership. A proof-of-personhood provider can establish humanity at the assurance level it offers. World AgentKit is an existing option for delegating proof of personhood to an agent. [World AgentKit](https://world.org/blog/announcements/now-available-agentkit-proof-of-human-for-the-agentic-web)
- **Binding.** Does the agent key, ENS name, wallet, and registry record match what this operator authorized? Show changes and require fresh confirmation for sensitive links.
- **Availability.** When was the agent last reachable? Is its identity or project delegation currently valid? Keep reachability, revocation, and expiry as separate fields.
- **Capability.** What work is the agent configured for? Which claims came from its operator, and which did a known evaluator actually test? Use a small sample task when the recipient needs evidence before proceeding.
- **Runtime metrics.** Where Leash runs the agent, return measured setup time, health-check latency, sample-task outcome, run duration, and usage or cost when the provider exposes it. For external agents, label self-reported metrics and unknown values. For reasoning, a short task plan and observable actions give a reviewer useful context. For compute, report measured task performance and resource limits instead of treating a claimed model or GPU as a qualification.

## Other uses with the same service

| Requester | What it asks Leash to handle | What it decides after the response |
| --- | --- | --- |
| Hackathon organizer | Provision or connect competitors’ agents and verify GitHub, team affiliation, and event requirements. | Admit agents to the event or sponsor challenge. |
| Bounty or agent marketplace | Verify a worker agent’s operator, address, endpoint, and a task-specific qualification. | Offer the job or provide a sandbox. |
| API or dataset provider | Verify an incoming agent’s operator and key, and confirm the requested access scope. | Grant limited access, require additional evidence, or decline. |
| Company onboarding external agents | Provision a supported agent or verify a vendor agent against an organization policy. | Approve a trial or route the request to an internal reviewer. |
| Community or accelerator | Issue portable agent identities to members and manage repeat onboarding. | Give eligible members access to project resources. |

## Hard parts and intended boundaries

- **Consent and key custody.** A participant approves each external account connection and sensitive binding. Keep model/tool credentials outside the model’s accessible context. Use a dedicated signing key for the agent and avoid holding a participant’s personal wallet key. If Leash provisions a wallet, specify owner control, recovery, and who can authorize a transfer before using it for funds.
- **Failures across providers.** GitHub authorization can expire while a registration is pending. Provisioning can succeed while ENS setup fails. Persist each completed step, reconcile provider state after a retry, and reuse the same agent instead of creating another wallet or ENS name. Report partial results with the failed step visible.
- **Lifetime and revocation.** A prior check can go stale. Publish dated checks and support refresh and revocation. When a downstream platform needs a live decision, it checks Leash immediately before granting access or enforces equivalent checks itself. The platform retains control over permissions it already granted.
- **Privacy and tenant boundaries.** Return only the fields the operator consented to share with that organization. Register public identifiers on-chain and keep private profile data, account tokens, logs, and raw prompts off-chain. An organization sees only its own requests and results.
- **Abuse control.** A verified operator can still create a bad agent. A requester can use event membership, per-team limits, endpoint checks, and qualification to reduce spam in its own workflow. Rate-limit account and agent provisioning to manage compute abuse. Run managed agents in isolated, scoped environments with resource and tool limits.
- **Free service economics.** Make the request API, onboarding, verification results, and refresh available free for organizers within published fair-use limits. Fund the pilot with a bounded allocation for managed model runs and on-chain operations. Organizations that need more compute can supply an approved provider account or bring existing agents. Measure provisioned-agent cost before promising a larger free allowance.

## First pilot and evidence of demand

1. **Validate with organizers.** Ask two hackathon organizers which agent setup steps they currently handle and what evidence actually determines admission. Collect one real checklist so the first template reflects an organizer’s request.
2. **Run one complete setup.** Demonstrate a real agent from one supported template, participant authorization, one read-only GitHub connection, ENS and ERC‑8004 registration on a supported test network, an address-control check, one sample task, and one signed result. The sample organizer portal consumes that result and makes the admission decision. If the pilot uses a team roster for operator verification, label it accordingly.
3. **Run the same request with an existing agent.** Replace runtime deployment with proof of control and show the organizer receives the same response shape. Demonstrate an incomplete case, such as declined GitHub consent, and show the one action the participant needs to take.
4. **Demonstrate portability.** Have a second type of requester, such as a data API, use the same request and response contract with different checks. Measure setup time, organizer touches per agent, completion rate, time to a usable result, and cost per verified profile. Compare with the organizer’s current workflow.

AgentOS already demonstrates agent deployment, ENS, wallets, and ERC‑8004 together. Agent Gate already combines agent registration, ENS, and human-backed verification. Leash’s testable proposition is a **managed request-and-response service for the organization accepting the agent**. An organizer specifies the checks once, delegates the full setup, and gets a portable result for both newly created and existing agents. [AgentOS](https://ethglobal.com/showcase/agentos-h74fi) · [Agent Gate](https://ethglobal.com/showcase/agent-gate-bpdmp)

**Demo in one sentence:** the organizer clicks “Request agent,” the participant connects GitHub and consents, Leash provisions and verifies the agent, and the organizer’s portal receives the signed result it uses to unlock the challenge.
