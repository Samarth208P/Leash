# Proposal: organizer roster for `team_membership`

Status: accepted for implementation by sam under the user-requested organization launch. See the launch handoff for validation. Canonical storage uses sorted lowercase addresses (not checksum casing). No roster_size field is added. The 500 cap, immutable input, private list and current-consent refresh are accepted.
Date: 2026-12-05 (Asia/Calcutta)

## Goal

Row 4 of `djay.md` asks Leash to check team membership "against an organizer-uploaded roster". `checkRoster` exists in `packages/operator`: it compares the consenting operator's address with a list of addresses. Nothing gives it a roster, though. `integrations.ts` always returns `unavailable: roster_not_configured`, and the dashboard leaves the check unticked by default.

## Recommended design: a roster on the request (no migration)

1. **Contract.** `createRequestSchema` gains an optional field:

   ```json
   "roster": { "members": ["0xAbC…", "0x123…"] }
   ```

   - **Contents:** 1 to 500 Ethereum addresses, normalized to checksum form, with duplicates rejected.
   - **When it applies:** required when `checks` includes `team_membership`, and rejected otherwise.
   - **Size limit:** 500 addresses is about 23 KB, under the API's 32 KB body limit. A bigger roster needs option B below.
2. **Storage.** The roster lives in `agent_requests.input` like the rest of the request. That means:
   - it's covered by `input_hash`, so the same idempotency key with a different roster is a 409;
   - it's covered by the scope digest the participant signs;
   - it can't change after creation. A changed roster means a new request, which matches how scope works today.
3. **Check.** The `team_membership` adapter calls `checkRoster(input.roster.members, consent.operator)`. The operator is the one from the current request-bound consent record, never a value the participant supplies. Results:
   - on the list: `verified`;
   - not on the list: `failed: not_on_roster`;
   - no consent yet: `unavailable`.
4. **Evidence.** Besides the operator address, the outcome carries `{ kind: "roster_sha256", ref }`: the SHA-256 of the sorted, checksummed member list. A receiver can tell which roster was used without seeing it.
5. **Privacy (checked).** Participant routes, the organizer view (`requestView`) and the signed result all pick fields explicitly, so the member list already stays out of all three with no change. Only the digest leaves, as evidence. Tests should pin this. If the dashboard wants a count, add `roster_size` to the organizer view.
6. **Dashboard.** The new-request form gets a "Team roster" textarea (one address per line), shown when "Team membership" is ticked. It's checked in the browser and sent with the request.

## Option B, for later: named organization rosters

`PUT /v1/rosters/{name}` and `GET /v1/rosters`, with requests referring to `roster: { name }`. The request would snapshot the digest at creation. This allows large rosters and reuse across requests, but needs a migration and its own access rules. Worth it only once events exceed 500 participants or reuse rosters often.

## Changes by owner

- **djay:**
  - The `team_membership` adapter in `integrations.ts`, plus the digest evidence in `packages/operator`.
  - The dashboard form field.
  - Tests: on, off and no-consent cases; the digest; and no roster in participant responses, results or webhooks.
- **sam:**
  - The optional `roster` field and its rule in `createRequestSchema` (shared contract).
  - Optionally, `roster_size` in the organizer view.
  - The `docs/api-contract.md` entry.
- **Both:** agree the 500 cap and the evidence kind name.

## Open questions for sam

1. Is the roster in `input` acceptable, or should it never sit in the same JSON as the scope? It's hashed into `input_hash` either way.
2. Is 500 the right cap, or should `bodyLimit` grow for this route?
3. Should the organizer view show `roster_size`, or nothing about the roster?
4. Should refreshing `team_membership` stay allowed? With an immutable roster it only rechecks against current consent, which is still useful after consent changes.

## Acceptance

- A request with `team_membership` and a roster gives `verified` for a listed operator and `failed: not_on_roster` otherwise. The outcome carries the operator and the roster digest.
- `team_membership` without a roster, or a roster without that check, is a 400.
- The member list never appears in participant responses, signed results or webhook payloads.
