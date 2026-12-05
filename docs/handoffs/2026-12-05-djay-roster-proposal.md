# Proposal: organizer roster for team membership

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: proposed
PR: https://github.com/Samarth208P/Leash/pull/22 (shared with the receipt tool proposal)
Base: `main` at `b027b65` (PR #22 still open)

## Significant change notice

None. This PR is documentation only and proposes a contract. Nothing changes until sam agrees.

## Summary

- `docs/roster-proposal.md` proposes an optional `roster.members` field (1–500 addresses) on create-request.
  - It's required exactly when `team_membership` is requested.
  - It's stored in the immutable request input, so it's covered by `input_hash` and the signed scope digest.
  - The check runs `checkRoster` against the operator from the current consent record.
  - Evidence adds a `roster_sha256` digest; the list itself never leaves.
  - No migration.
- Option B, named organization rosters, is described for larger events later.
- The `djay.md` row 4 status links the proposal.

## Detailed work completed

- Confirmed the participant routes and `requestView` (the organizer view and signed result) pick fields explicitly, so a roster in `input` doesn't leak.
- Confirmed the check adapter receives the full `input` through `OperationContext`.
- Sized the cap: 500 addresses is about 23 KB, under the API's 32 KB `bodyLimit`.

## Contracts and setup

None yet. If accepted: an optional `roster` field on `createRequestSchema` and a new evidence kind, `roster_sha256`.

## Validation

Prettier only; there is no code.

## Limitations and next actions

- **sam:** answer the four open questions: roster in `input`, the cap, `roster_size`, and refresh.
- **djay:** after agreement, build the adapter, dashboard field and tests listed under "Changes by owner".
