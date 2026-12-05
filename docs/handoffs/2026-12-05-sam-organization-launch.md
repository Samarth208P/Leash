# Organization launch and integration blockers

Owner: sam. Branch: `sam`. Status: in_progress. PR: https://github.com/Samarth208P/Leash/pull/25

**Please take note — significant change:** guided organization integration, request-bound team rosters and hosted portal configuration. **Impact:** shared request validation, organization setup and deployment. **Action required:** djay reviews the final contract and deployment evidence before merge.

The user requests easier organization setup, a hosted demo, and completion of the remaining items in djay's status list. Work is based on main c0a508e, merged into sam without conflicts. No other local changes were present. This extends the active README PR; its review must be renewed for the final scope.

## Implementation order and acceptance

1. Resolve review decisions and README comments. Retain organization sessions in `platform_sessions` with disjoint subjects and disabled-organization checks. Keep `/connect-sessions`, exchange, authorization and token revocation API-key-only: these are backend integrations, not dashboard authority.
2. Implement the immutable request roster, adapter and dashboard field, with schema, consent binding, privacy and refresh tests. Use 1–500 addresses, reject duplicates, retain the existing body limit. Omit a new response count field; refresh rechecks current consent against the same immutable roster.
3. Add a guided organization setup page and exact per-event integration configuration. Preserve the provisioned organization-key boundary; never expose the demo organization's credential. Validate desktop/mobile and organization sign-in/out.
4. Configure the hosted portal's isolated database role and organization ID, deploy, and prove a real signed outbox delivery. Verify existing admin connectivity before deciding that password rotation remains outstanding.
5. Resolve receipt custody and implement per-request runtime signing with exact payload validation and tests before any public transaction. Keep the journaled broadcaster and existing account compatibility. A runtime refusal alone is not on-chain rejection evidence.
6. Prepare real wallet and Sepolia checks. User is available to sign in their wallet. Preserve separate publication and policy approvals, zero spending, and human review before integration merge.

Dependencies: existing free Vercel/Supabase services, dedicated funded testnet authorities, real wallet signatures, GitHub OAuth and runtime configuration. Report unavailable dependencies truthfully. No paid fallback or automatic merge.

Validation and final evidence will be appended as each step completes. Current state is not a completion claim.
