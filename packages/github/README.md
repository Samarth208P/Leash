# @leash/github

Owner: djay for the request-bound adapter; sam prepared and verified App setup. The runtime integration is not implemented. The setup diagnostic is real and can authenticate the App, obtain a short-lived token scoped to the demonstration repository and read its README.

From root: `pnpm --filter @leash/github typecheck` and `pnpm --filter @leash/github build`. No standalone server. Source exports target Next.js/tsx consumers; compiled production packaging remains to be agreed when real modules exist.

The shared App is `onleash-agents`, ID `6059958`, owned by `Samarth208P`, with Contents/Metadata read-only permissions. Installation `189051315` was verified on `Samarth208P/Leash`. No OAuth callback or webhook handler is configured yet. App registration alone does not implement the request-bound consent/installation/state verification.

Copy `.env.example` to ignored `.env`, fill the absolute private-key path, then run `pnpm github:check` from root. This setup-only command consumes `GITHUB_APP_ID`, `GITHUB_APP_SLUG`, `GITHUB_APP_PRIVATE_KEY_FILE`, and `GITHUB_DEMO_REPOSITORY`. Its JWT is RS256, valid for five minutes with clock-skew allowance. It verifies identity/permissions/selected-repository installation, then requests a one-repository read-only installation token. Keys/JWTs/tokens/README content are never printed or written; output contains public identifiers and the observed token expiry. The short-lived diagnostic token expires normally; no long-lived token is cached. Do not add the `.pem` to Git or a frontend bundle.

Sam's private key is outside the repository under his protected user profile. Djay needs his own securely provisioned App key/path; never transfer it through chat, Git or PRs. Real runtime provisioning, user/installation callback validation, revocation checks and scoped token injection remain djay's next work. No setup diagnostic may be substituted for a participant's request-specific GitHub access check. Read [configuration](../../docs/required-configuration.md) and [djay setup](../../docs/djay-local-setup.md).
