# Connected organization, agent and research workflows

Owner: sam. Branch: `sam`. Status: in_progress. PR: https://github.com/Samarth208P/Leash/pull/25

**Please take note — critical change:** wallet-owned organization creation, optional server-managed agent keys and durable authorized research jobs. **Impact:** additive platform APIs, custody disclosures, migration 0004 and deployment compatibility. **Action required:** djay reviews authorization, key isolation and final evidence before merge; apply migration and database hardening before deploying compatible services.

The user requested multiple agents to complete the connected user journey and strengthen the architecture for investors and ETHGlobal judges. Existing work on sam was clean and aligned with origin/sam; origin/main was already integrated. The existing draft PR has no unresolved blocking discussion, but previous README review does not cover these changes.

## Work order and ownership

| Owner | Scope | Acceptance | Status |
| --- | --- | --- | --- |
| sam / root | Platform workflow services, wallet-owned organizations, managed agent registration, durable jobs, migration, API tests and shared contract | Tenant isolation, explicit scoped execution, atomic quota/idempotency, revocation and lease recovery tested with PostgreSQL | in_progress |
| runtime agent | Managed runtime hosted adapter, bounded execution, GitHub error classification | Real handler and protocol tests; no fabricated provider results | in_progress |
| identity agent | Read-only ENS/account deployment preflight | Distinct operational roles and live chain prerequisites reported separately from agent qualification | in_progress |
| experience agent | Shared organization session, guided setup, managed agents and portal job UI | Browser walkthrough; meaningful errors and visible job outcomes | in_progress |

## Contract decisions before implementation

- Owner wallet sessions can create one organization and open its workspace. Organization API keys remain server credentials, revealed only at creation; an owner session does not authorize another tenant's integration.
- Managed agent creation is explicit and discloses service custody. External-agent registration remains supported. No personal wallet key is collected.
- A research event uses immutable `research:run` permission and `github:owner/repository` resource. Connecting authorizes access; an explicit task action submits a durable job. Queued work checks active permission again before execution and before publishing its result.
- Public repository research uses the existing bounded deterministic `repo-summary-v1` runtime, signed response and independent source verification. It is not an LLM agent, private-repository authorization or ENS/Bloxchain qualification.
- Jobs have queued/running/succeeded/failed/cancelled states, stable operation identity, bounded retries and database leases. Submission consumes one authorization unit atomically; retry does not consume another. External execution is at-least-once and read-only; no arbitrary tool or transaction dispatch is introduced.
- Existing identity publication and account-policy signatures stay separate. Read-only infrastructure preflight cannot mark a request qualified. Live account/publication work remains dependent on authorized dedicated signers and real chain evidence.
- Free-tier availability remains a limitation. No paid service, mainnet spend or unreviewed public transaction is authorized by this implementation.

Validation, final interfaces, deployment effects and remaining external prerequisites will be appended after implementation. This note records proposed work, not completion.
