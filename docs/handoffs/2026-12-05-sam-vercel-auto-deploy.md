# Vercel automatic website deployment

Owner: sam. Branch: sam. Status: ready_for_review. Date: 2026-12-05 IST.

**Please take note — significant change:** changes merged to main automatically deploy the website and receiving portal to production. **Impact:** merges publish these two frontend projects without a manual CLI deployment. **Action required:** review main before merging. No new secret, dependency or migration.

User explicitly requested automatic Vercel deployment after main changes. Connected existing projects onleash (apps/web) and onleash-portal (apps/sample-portal) to Samarth208P/Leash, verified productionBranch main, enabled GitHub deployment/status reporting and disabled branch previews. Existing protected previews, production-only secrets, build settings and Hobby plan remain. API/worker still requires the documented staged deployment helper: its nonstandard config and daemon packaging are not changed by frontend Git integration.

Read back both project links and settings using Vercel CLI/API. Started production Git-source deployments from main to validate existing root/build configuration. No empty commit, direct main push or paid upgrade. Main is already at merged PR #13. Documentation-only repository changes record the applied remote settings; rollback by disconnecting the Git link for each frontend, retaining the current production deployment and using documented manual CLI commands.


## Deployment evidence

Both production Git-source builds of main caee234 completed READY: website dpl_8WcvCKrujraRPbPFRfAD7ALapKG9 and portal dpl_BdBafdF9ovQuxLdQkFTHhbJ1bbqw. The public website returned HTTP 200 with the new ONLEASH wordmark and local ribbon asset; portal /connect and unchanged API /ready returned 200. Readback confirmed both current production targets and main links. Documentation tracking: [PR #17](https://github.com/Samarth208P/Leash/pull/17), draft and unmerged. Automatic publishing settings are already active. Future main push webhook delivery has not been separately exercised with an artificial commit.
