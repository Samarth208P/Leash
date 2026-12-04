# Scout frontend

**Please take note — significant change:** the web app now uses real API requests in every runtime mode. **Impact:** the former mock switch no longer selects an in-memory participant flow. The organizer workspace accepts a real organization credential. **Action required:** configure the trusted API and receiving portal origins for deployment, install the updated lockfile, and review cookie and access-log settings.

Owner: sam. Status: ready for review in [PR #11](https://github.com/Samarth208P/Leash/pull/11), from `sam-scout-frontend` to `main`. This branch keeps the frontend separate from identity PR #10. Djay is the requested reviewer.

## Delivered

- Scout landing, dashboard, scope editor, invite entry, participant permissions, per-check details, signed-result export, receiver verification and help pages. The app keeps its navigation available when fetching fails. Error bubbles are dismissible. Motion follows the OS preference.
- Server actions validate organization-scoped API responses and reuse a submission key for unchanged retries. A successful credential check sets a one-hour HttpOnly cookie restricted to the dashboard. Do not log keys or capability links. The receiver trusts its configured JWKS endpoint.
- The frontend reuses the API contract. There is no migration, signer change, new public service, paid API or live transaction. GSAP runs locally in the browser.
- A real backend must supply request-bound GitHub installation state, wallet/operator verification, runtime and chain evidence. The UI cannot authorize absent providers. The receiver verifies a supplied observation and does not write admission decisions or create an on-chain receipt.

## Validation

Production builds and typechecks passed for both Next.js apps. ESLint passed for the changed app source and browser test. All 12 participant tests passed. The production browser integration test used Edge, a disposable PostgreSQL database and the compiled real API. It verified organization login, creation, list/detail, capability mapping, report pending state, mobile filtering and the top error bubble after API shutdown. Six mobile routes had no horizontal overflow. The receiver rejected invalid inputs. Positive live-network ENS, wallet signing, GitHub installation, hosted deployment and sponsor qualification were not asserted.

## Handoff

See the [web setup](../../apps/web/README.md) and [receiver setup](../../apps/sample-portal/README.md). Djay should review the desktop and mobile flows, then verify them against the intended deployment and real adapters. Reverting this frontend changeset restores the previous screens. Backend organization credentials and stored requests are unaffected.
