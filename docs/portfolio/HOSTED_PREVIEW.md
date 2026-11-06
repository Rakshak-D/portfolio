# M7D hosted preview status

**Status: BLOCKED — no successful Preview deployment.** The M7D-R2 authenticated retry verified the existing project, All Deployments protection, and the CLI's explicit Preview selector. The required local Playwright suite then failed three tests, so the project was not linked and no deployment was attempted. The portfolio remains private, non-indexable and not approved for release.

## Source and account

- Source revision: `bf5a197172324d836368d0a71676aaccc20772af` on `feat/m7c-final-verification`.
- Vercel team: `31rakshak-1370` (`team_bshlk83MUpxCCdXcELx6QhqS`), Hobby plan.
- Project: `rakshak-portfolio-preview` (`prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`). It has no Git connection or custom domain. Project Node version is `24.x`.
- No production-source, dependency, or route changes were made for this milestone.

## Protection gate

Before uploading the generated files, project read-back reported Vercel Authentication enabled with `deploymentType: all`; password protection and Trusted IPs were disabled. This was available on the current Hobby plan according to Vercel's [September 9, 2026 announcement](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan). No bypass link or credential was created or exposed.

## Local source verification

Environment: Windows, Node `v24.14.0`, npm `11.12.1`.

- `npm ci` — passed; 278 packages installed, zero vulnerabilities reported.
- `npm run check` — passed; zero errors, warnings or hints.
- `npm run build` — passed; exactly `/`, `/work/rag-pdf`, `/work/sentinel` and `/work/seo-sensei` emitted.
- `npm run test:e2e` — passed; 40 Chromium tests.
- Uploaded output: 17 files, 603,739 bytes, generated locally from the exact source revision above.

## Deployment attempt and access check

- Deployment ID: `dpl_9kyy8yEhYrepYa2qGi4f8Kf5pWfD`.
- Attempt URL: `https://rakshak-portfolio-preview-oax02wc55-31rakshak-1370.vercel.app/`.
- The Vercel MCP instructions say omitting `requestBody.target` creates a Preview, so the request omitted it. Vercel nevertheless returned `target: production` and an auto-generated project alias. No explicit production target or `--prod` command was sent.
- The project selected the Astro builder and ran `astro build` against the already-built `dist/` files. The attempt ended in `ERROR` (`ENOENT`, command exit 127) before serving the application. Project read-back reports `live: false`; no application deployment is ready.
- Unauthenticated GET requests to the failed deployment URL's root and a font asset returned HTTP `302` to Vercel SSO. The generated project alias returned `404`. These results confirm the SSO gate on those requests, but do not verify app content. There was no successful app to test with an authenticated browser.
- A cancellation request arrived after the build had already moved to `ERROR` and returned `deployment_not_canceled`. No retry was made because the returned environment contradicted the required Preview target. No hosted screenshots or performance results are available.

## Outcome and next gate

The protection requirement passed, but the hosted-preview objective did not. The unexpected Production classification and Astro build selection must be resolved before another deployment attempt. Until a Preview-only workflow is confirmed, do not treat the generated deployment URL as a hosted preview. GitHub Actions [run 42209942200](https://github.com/Rakshak-D/portfolio/actions/runs/42209942200) passed on documentation commit `4d12389052ac38e17d103b58993fb3c8fbc4f3e9`; it validates the repository checks, not a hosted application.

The site remains `noindex, nofollow, noarchive`. Publication approval, a successful protected Preview, host behavior and headers, authenticated route testing, browser-native zoom, screen-reader traversal, résumé/contact decisions, and a hostname-specific release plan remain unresolved. Release recommendation: **NOT READY**.

## M7D-R1 — authenticated CLI gate

- **Source checkout:** a detached Git worktree at `C:\RAKSHAK\MY CODE\portfolio-m7d-r1` was created at approved source SHA `bf5a197172324d836368d0a71676aaccc20772af`. It contains 96 tracked files, including Astro config, `package.json`, `package-lock.json`, `src/`, `public/fonts/` and licenses, Playwright config and tests. No `.vercel` link, `dist/`, or `node_modules/` existed at creation; no credential-named tracked files were found.
- **CLI:** `vercel` is not installed on PATH. `npx --yes vercel@latest --version` resolved Vercel CLI `65.12.1`; `vercel deploy --help` explicitly lists `--environment` values `production`, `preview`, and custom environments. The required preview option is therefore available as `--environment preview`.
- **Authentication/link gate:** `npx --yes vercel@latest whoami --format json` returned `loggedIn: false` and `linkedProject: null`. The directory has no `.vercel/project.json`; without CLI authentication, it was not linked, and neither project identity nor absence of Git auto-deployment could be verified through the CLI. No credentials were requested, read or exposed.
- **Vercel read-back:** the existing project remains `rakshak-portfolio-preview` (`prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`) in team `31rakshak-1370`, framework `astro`, Node `24.x`, no Git connection, with Vercel Authentication `deploymentType: all`. The previous failed deployment remains unchanged; no new deployment was created.
- **Source validation:** in the isolated worktree, `npm ci` passed (278 packages; zero vulnerabilities reported), `npm run check` passed (20 files; zero diagnostics), `npm run build` emitted exactly the four production routes, and `npm run test:e2e` passed all 40 Chromium tests. The source checkout remains detached at the approved SHA; only generated ignored build/test files and `node_modules/` were added by validation.
- **Stop:** no CLI link or deployment was attempted after `whoami` reported unauthenticated. The Preview target is supported, but the mandatory authenticated project-link check failed. Do not use the API deployment path or proceed until authenticated Vercel CLI access is available and the linked `.vercel/project.json` can be checked against the expected team/project IDs.

## M7D-R2 — authentication recheck

- Ran `npx --yes vercel@65.12.1 whoami --format json` from `C:\RAKSHAK\MY CODE\portfolio-m7d-r1` in the current Windows account. It exited 1 and returned `{"loggedIn":false,"cliVersion":"65.12.1","linkedProject":null}`.
- The source worktree remains detached and clean at `bf5a197172324d836368d0a71676aaccc20772af`; `.vercel` is absent. Since CLI authentication is unavailable, team/project access could not be verified through the CLI, the existing project was not linked, and no deployment command was run. No deployment record was created or changed by M7D-R2.
- No tokens were requested, printed, exported or persisted. The prior M7D failed Production-target deployment remains the only deployment record; the hosted-preview objective remains blocked.

## M7D-R2 — authenticated preflight retry

- On 2026-11-06, `npx --yes vercel@65.12.1 whoami --format json` succeeded in the approved source worktree. It identified account/team slug `31rakshak-1370` and team ID `team_bshlk83MUpxCCdXcELx6QhqS` (Hobby plan); no credentials were exposed.
- `vercel project inspect prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L --json --scope 31rakshak-1370` returned the expected `rakshak-portfolio-preview` project ID, owner/team, Astro framework and Node `24.x`. Vercel project read-back confirmed `ssoProtection.enabled: true` and `deploymentType: all`; password protection is disabled. The existing failed Production deployment remains `dpl_9kyy8yEhYrepYa2qGi4f8Kf5pWfD` in `ERROR` state.
- CLI 65.12.1 `deploy --help` explicitly supports `--environment preview`; no environment-variable selector was used as a deployment-target substitute.
- Source SHA `bf5a197172324d836368d0a71676aaccc20772af`: `npm ci` passed (278 packages), `npm run check` passed (20 files, no diagnostics), and `npm run build` emitted exactly the four production routes. `npm run test:e2e` failed with 37 passed and 3 failed: the SEO-Sensei source-link check timed out checking `rel`; the homepage keyboard/touch test timed out during context close; and the project-data test timed out waiting for the selected scene state. No retry or diagnosis was performed.
- **Stop:** no `vercel link` or deployment command was run after the browser suite failed. `.vercel` remains absent; the source worktree is detached at the approved SHA with no tracked modifications. No new deployment ID or URL exists, and hosted application checks were not performed.
- GitHub Actions [run 42215365510](https://github.com/Rakshak-D/portfolio/actions/runs/42215365510) passed on documentation commit `5e4e5832e7376af7b0d8928761a951115d0e520a`; it validates the documentation branch, not a hosted application.
