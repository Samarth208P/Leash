# Djay: run Leash and onleash.eth on your own PC

Owner: djay for local setup/Part 1; sam for chain configuration. Updated 2026-12-04. The code change is proposed until its PR merges; use GitHub's actual PR state. You do not need sam's wallet, Gemini key, database or signing secret.

## 1. Sync reviewed code without losing your work

Use PowerShell in your Leash checkout. Install Node 22.16+ within Node 22, pnpm 11.9.0 and free-eligible Docker Desktop/Compose (or PostgreSQL 17). Start Docker Desktop. Inspect `git status` before switching or merging; commit your current task deliberately and keep your participant PR intact. Do not stash/reset working changes to follow these commands.

When the onleash integration PR has merged and your worktree is clean:

```powershell
git fetch origin
git switch djay
git merge --ff-only origin/djay
git merge origin/main
pnpm install --frozen-lockfile
pnpm db:up
pnpm build
pnpm chain:check
```

If fast-forward fails, stop and inspect divergence rather than force-resetting. For review before merge, read the integration PR/`origin/sam` diff; do not assume it is in `main`. The chain command must report `verified` with a real Sepolia block. It checks the existing parent, not an agent identity. Public RPC needs no account/key. Do not run registration scripts or recreate `onleash.eth` on your machine.

## 2. Generate your own local API secrets

Generate a separate report-signing key and setup secret. These have no Ethereum funds and do not control ENS. Keep them persistent on your PC:

```powershell
$privateDir = Join-Path $env:USERPROFILE '.leash\services\leash'
New-Item -ItemType Directory -Path $privateDir -Force | Out-Null
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls $privateDir /inheritance:r /grant:r "${identity}:(OI)(CI)F"
$signingFile = Join-Path $privateDir 'signing.pem'
node apps/api/dist/cli.js keygen $signingFile
Copy-Item apps/api/.env.example apps/api/.env
```

Run `keygen` only once: it refuses to overwrite. Store the setup secret it prints in your local `apps/api/.env` and retain it privately. Never send it to sam, put it in a PR or paste it in chat. Preserve an existing `.env` instead of copying over it. Fill these values in your editor:

```dotenv
DATABASE_URL=postgres://leash:leash_local_only@127.0.0.1:5432/leash
LEASH_SIGNING_KEY_FILE=<absolute path to your signing.pem; forward slashes work on Windows>
LEASH_SETUP_SECRET=<your generated secret>
PUBLIC_API_URL=http://127.0.0.1:3002
HOST=127.0.0.1
PORT=3002
LEASH_SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

`.env` and private-key extensions are ignored. Verify `git check-ignore apps/api/.env` and restrict that file's permissions if other accounts use your PC. `onleash.eth` addresses are committed public configuration, so you do not need to set them again in `.env`.

## 3. Migrate and start your own API

```powershell
node --env-file=apps/api/.env apps/api/dist/cli.js migrate
node --env-file=apps/api/.env apps/api/dist/cli.js organization 'Djay local demo'
node --env-file=apps/api/.env apps/api/dist/index.js
```

Save the organization API key printed once in a private server-side configuration. Do not put it in `NEXT_PUBLIC_*`, browser storage or a client bundle. The organization command creates a new organization each time; it is not a key lookup. In another terminal, `Invoke-RestMethod http://127.0.0.1:3002/ready` should report database readiness and still indicate missing adapters. That is expected: most of the product flow is not wired yet.

Your participant PR uses server-only `LEASH_API_URL=http://127.0.0.1:3002` in `apps/web/.env.local`. Use the environment example belonging to your actual branch; the main/sam shell currently has an older unused `NEXT_PUBLIC_API_URL` reservation. Keep `LEASH_API_MOCK=0` for any real/public flow. Review your participant PR before claiming the frontend has landed. Use `pnpm dev:web` / `pnpm dev:portal` in separate terminals.

## 4. Credentials for your remaining modules

Sam's model key has been saved locally and is ignored; it is not committed or sent to your machine. If you implement the model runtime locally, create your own Gemini Free-tier project/key with billing disabled, store `GEMINI_API_KEY` in `packages/agent/.env`, and follow [configuration/cost constraints](required-configuration.md). The module does not consume it yet. Agree the runtime env loader, bounds, stop-on-quota behavior and chosen model before making model calls. Free-tier use is limited to the approved public demo repository.

There is no GitHub App yet. Either contributor can register the shared read-only App (coordinate ownership once); sam needs its public App ID/slug and the actual key file location, not a PAT. Each PC should have its own securely provisioned App private key outside the repo; do not transfer keys via Git, PRs or chat. Minimum repository permissions are Contents/Metadata read-only. Actual installation callbacks/webhooks must be implemented before setting those URLs. [Required configuration](required-configuration.md) gives the official registration link and distinguishes proposed names from consumed variables.

ENS/Bloxchain have no API credentials. Sam remains owner of parent-signing operations and transaction journal. Your PC can do all public chain reads without the deployer key. The Windows-encrypted wallet cannot simply be copied to your user profile. Do not create an executor, broadcaster or recovery authority without the separately approved custody/policy setup.

## 5. Public preview and checks

A free Quick Tunnel can expose a validated local HTTP service; see [the public-preview instructions and limits](required-configuration.md#public-urls). Each PC gets its own temporary URL. Set `PUBLIC_API_URL` before creating public setup links; point server-side web requests at the real API. A tunnel process/laptop stopping makes the URL unavailable. This does not replace the missing runtime/GitHub/consent/provisioning integrations or count as a complete hosted demo. Never expose your database, private files or development mocks.

```powershell
$env:TEST_DATABASE_URL = 'postgres://leash:leash_local_only@127.0.0.1:5432/leash'
pnpm check
pnpm test
pnpm build
pnpm test:smoke
pnpm chain:check
```

Foundry v1.10.1 remains required for `pnpm --filter @leash/contracts test`; local contract tests are not live policy evidence. After replacing/combining `createAdapters` in `apps/api/src/integrations.ts`, preserve the read-only ENS discovery adapter and unavailable behavior for missing services. Run the browser flow when your real participant UI/adapters exist. Follow the [integration guide](djay-integration-guide.md) for exact wire behavior, ownership and approvals. Both contributors review shared API/permission changes before integration.
