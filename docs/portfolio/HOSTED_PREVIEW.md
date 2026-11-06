# M7D hosted preview status

**Status: BLOCKED — no successful Preview deployment.** The only deployment attempt failed before serving the application. The portfolio remains private, non-indexable and not approved for release.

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
