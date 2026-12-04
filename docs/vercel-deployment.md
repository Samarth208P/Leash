# Vercel deployment

Date: 2026-12-04 (Asia/Calcutta). Owner: sam. Vercel CLI 68.6.0, scope `samarth208ps-projects`, verified Hobby plan; no upgrade or paid add-on.

**Please take note — significant change:** the current web and organizer starter frontends are publicly deployed. **Impact:** visitors can reach these pages; the API and background workers are not hosted by these projects. **Action required:** djay must integrate the participant UI and real backend before presenting this as the working product demo.

| Project | Root | Production URL | Build command |
| --- | --- | --- | --- |
| `onleash` | `apps/web` | [Web](https://onleash-pearl.vercel.app) | `pnpm --filter @leash/web... -r build` |
| `onleash-portal` | `apps/sample-portal` | [Portal](https://onleash-portal.vercel.app) | `pnpm --filter @leash/sample-portal... -r build` |

Both projects use Next.js, Node 22.x, `pnpm install --frozen-lockfile`, source files outside the root directory enabled for workspace dependencies, and the default Hobby build machine. Run the CLI from the repository root. Existing unrelated Vercel projects were not modified. Git auto-deployment is not connected; these are explicit CLI deployments of the `sam` checkout, whose product code is at `85a960b` plus the deployment upload exclusions.

```powershell
vercel deploy --project onleash --scope samarth208ps-projects --dry --json
vercel deploy --project onleash --scope samarth208ps-projects --prod --yes --logs
vercel deploy --project onleash-portal --scope samarth208ps-projects --prod --yes --logs
```

`.vercelignore` excludes environment files, private keys, credential caches and generated artifacts from deployment uploads, independently of Git ignores. Inspect the dry-run file list before redeploying. Neither frontend needs Supabase SQL/admin, GitHub private-key, Gemini or ENS wallet credentials; none were configured in these projects. Local `.vercel/` metadata remains ignored. Public production checks must use an unauthenticated request to the production alias; an authenticated CLI request alone does not prove public access.

The frontend code on this checkout is explicitly labeled as starter pages. Participant PR #5 and backend setup PR #7 remain unmerged. There is no deployed API URL, worker, GitHub callback, bounded model runtime or agent endpoint here. Do not publish these frontend URLs as agent endpoints in ENS. The Windows signing-key path and combined Fastify/polling entrypoint need a reviewed cloud deployment layout and backend secret loader before API deployment.

Hobby is free and stops affected features at usage limits rather than providing a paid fallback. See [Hobby limits](https://vercel.com/docs/plans/hobby), [monorepo deployment](https://vercel.com/docs/monorepos), [CLI deployment](https://vercel.com/docs/cli/deploy) and [Daemons](https://vercel.com/docs/daemons). Daemons are available within Hobby quotas but require their own container/worker configuration; no daemon was created here. Keep preview protection enabled. Roll back a frontend by redeploying its reviewed previous commit; do not reset the database or rotate keys as a frontend rollback.

## Verification evidence

Both builds reached `READY`, and unauthenticated HTTP requests to both production aliases returned 200 with their expected starter headings. Web deployment: `dpl_14ELmW5Hc4LijPrYwCqHh8J2nPoT`; portal deployment: `dpl_GTtDYahMvooq52s2RLSve6Vd8vCj`. The CLI dry-run upload list was inspected: 140 actual files, with no env/private-key/credential-cache contents. Both cloud builds compiled the shared workspace and their Next.js app successfully. Markdown formatting and Git whitespace checks passed. No new product tests are needed for upload exclusions and documentation; these checks do not claim functional onboarding.
