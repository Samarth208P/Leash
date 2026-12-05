# Djay: run Leash and onleash.eth on your own PC

Owner: djay for local setup/Part 1; sam for chain/hosted database configuration. Updated 2026-12-04. The code change is proposed until its PR merges; use GitHub's actual PR state. You do not need sam's wallet, Gemini key or administrator database password. Independent APIs need isolated database schemas/projects and separate signing/setup identities; one shared deployment needs coordinated secrets.

## 1. Sync reviewed code without losing your work

Use PowerShell in your Leash checkout. Install Node 22.16+ within Node 22 and pnpm 11.9.0. Docker/PostgreSQL is optional for isolated tests, not the application database. Inspect `git status` before switching/merging; commit your current task deliberately and keep your participant PR intact. Do not stash/reset working changes to follow these commands.

When the onleash integration PR has merged and your worktree is clean:

```powershell
git fetch origin
git switch djay
git merge --ff-only origin/djay
git merge origin/main
pnpm install --frozen-lockfile
pnpm build
pnpm chain:check
```

If fast-forward fails, stop and inspect divergence rather than force-resetting. For review before merge, read the integration PR/`origin/sam` diff; do not assume it is in `main`. The chain command must report `verified` with a real Sepolia block. It checks the existing parent, not an agent identity. Public RPC needs no account/key. Do not run registration scripts or recreate `onleash.eth` on your machine.

## 2. Generate your own local API secrets

First choose the deployment boundary: for an independent full local API, ask sam to provision a separate private schema/login (for example `leash_djay`) or create your own Free Supabase development project with the pinned CLI. Follow [Supabase setup](supabase-setup.md), using your actual project/link/host. Do not independently serve the shared `leash` schema with fresh signing/setup keys. Alternatively, run only your frontend against the canonical API once its actual public URL is deployed.

For an independent API/schema, generate your own report-signing key and setup secret. These have no Ethereum funds and do not control ENS. Keep them persistent on your PC:

```powershell
$privateDir = Join-Path $env:USERPROFILE '.leash\services\leash'
New-Item -ItemType Directory -Path $privateDir -Force | Out-Null
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls $privateDir /inheritance:r /grant:r "${identity}:(OI)(CI)F"
$signingFile = Join-Path $privateDir 'signing.pem'
pnpm --filter @leash/api keygen $signingFile
if (!(Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
```

Run `keygen` only once: it refuses to overwrite. Store the setup secret it prints in the single root `.env` and retain it privately. Never send it to sam, put it in a PR or paste it in chat. Preserve an existing `.env` instead of copying over it. Fill these values in your editor:

```dotenv
DATABASE_URL=<your privately provisioned Supabase session-pooler DSN on port 5432>
DATABASE_SCHEMA=<your isolated schema, or leash in your separate development project>
LEASH_SIGNING_KEY_FILE=<absolute path to your signing.pem; forward slashes work on Windows>
LEASH_SETUP_SECRET=<your generated secret>
PUBLIC_API_URL=http://127.0.0.1:3002
HOST=127.0.0.1
PORT=3002
LEASH_SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
```

`.env` and private-key extensions are ignored. Verify `git check-ignore .env` and restrict that file's permissions if other accounts use your PC. `onleash.eth` addresses are committed public configuration, so you do not need to set them again in `.env`.

## 3. Migrate and start your own API

```powershell
pnpm --filter @leash/api organization:create 'Djay local demo'
pnpm --filter @leash/api start
```

An administrator first applies the existing application migration and backend-only grants/RLS in your isolated schema, using separate administrator credentials as described in [Supabase setup](supabase-setup.md). The normal runtime login has no schema CREATE or migration-ledger write permission. Save the organization API key printed once in a private server-side configuration. Do not put it in `NEXT_PUBLIC_*`, browser storage or a client bundle. The organization command creates a new organization each time; it is not a key lookup. In another terminal, `Invoke-RestMethod http://127.0.0.1:3002/ready` checks database readiness and reports configuration. Configured services still need the actual participant flow and qualification evidence.

Set server-only `LEASH_API_URL=http://127.0.0.1:3002` in root `.env` for your independent local API. The web/portal package scripts select their own variables; do not create app `.env.local` files. Follow [current local setup](local-setup.md) for precedence and explicitly scoped migration credentials. Use `pnpm dev:web` / `pnpm dev:portal` in separate terminals.

## 4. Credentials for your remaining modules

The deterministic managed research runtime needs no model API key. Unused model credentials are not passed by the scoped launcher. Follow [configuration/cost constraints](required-configuration.md) and coordinate any future model integration before adding new credentials or API calls.

The shared App now exists: `onleash-agents`, ID `6059958`, installed on `Samarth208P/Leash`, with Contents/Metadata read-only permissions. Sam verified a repository-scoped token/README read. Ask the App owner to issue a separate App key for your environment and provision it through an approved private channel; never through Git, PRs or chat. Save it outside the repo and put only its absolute path in the single ignored root `.env`, alongside the public App settings from root `.env.example`. `pnpm github:check` validates setup without printing credentials. Do not create a duplicate production App or request a broad PAT. The participant installation callback and request-bound verifier are implemented; configure the real `/github/callback`, then validate the participant journey. No GitHub webhook is required.

ENS/Bloxchain have no API credentials. Sam remains owner of parent-signing operations and transaction journal. Your PC can do all public chain reads without the deployer key. The Windows-encrypted wallet cannot simply be copied to your user profile. Do not create an executor, broadcaster or recovery authority without the separately approved custody/policy setup.

## 5. Public preview and checks

A free Quick Tunnel can expose a validated local HTTP service; see [the public-preview instructions and limits](required-configuration.md#public-urls). Each PC gets its own temporary URL. Set `PUBLIC_API_URL` before creating public setup links; point server-side web requests at the real API. A tunnel process/laptop stopping makes the URL unavailable. A tunnel alone does not prove the participant, runtime or qualified-admission flow. Never expose your database, private files or development mocks.

```powershell
$env:TEST_DATABASE_URL = 'postgres://leash:leash_local_only@127.0.0.1:5432/leash'
pnpm db:up
pnpm check
pnpm test
pnpm build
pnpm test:smoke
pnpm chain:check
```

Foundry v1.10.1 remains required for `pnpm --filter @leash/contracts test`; local contract tests are not live policy evidence. After replacing/combining `createAdapters` in `apps/api/src/integrations.ts`, preserve the read-only ENS discovery adapter and unavailable behavior for missing services. Run the browser flow when your real participant UI/adapters exist. Follow the [integration guide](djay-integration-guide.md) for exact wire behavior, ownership and approvals. Both contributors review shared API/permission changes before integration.
