# M7D protected Vercel preview

**Current status: protected Preview READY; public release NOT READY.** One authenticated Preview deployment of the approved application source is available for private review. It has not been promoted, assigned a production domain, or made public.

M7E hardening is source-only. It did not redeploy, promote, add a domain, or change the READY deployment below.

## Source and Vercel project

- Approved application source: bf5a197172324d836368d0a71676aaccc20772af, branch feat/m7c-final-verification.
- Deployment source worktree: C:\RAKSHAK\MY CODE\portfolio-m7d-r1; detached at the approved SHA with a clean tracked worktree.
- Vercel CLI 65.12.1; authenticated team: 31rakshak-1370 (team_bshlk83MUpxCCdXcELx6QhqS).
- Existing project: rakshak-portfolio-preview (prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L), Astro, configured Node 24.x, no Git integration.
- Interactive project linking read back the expected project and team IDs in local ignored .vercel/project.json. Linking did not connect Git or configure automatic deployments.
- The deployment was created from that worktree with the CLI explicit --environment preview target. CLI inspection reports Preview and READY. Vercel API read-back identifies the same project and deployment, source cli, no production URL, and no aliases. No production alias was assigned.
- Vercel reports no gitSource or commit metadata for this CLI upload. Source provenance is the recorded clean worktree SHA and exact deployment command, rather than a Vercel Git commit association.
- Deployment ID: dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5. The earlier failed Production-classified deployment dpl_9kyy8yEhYrepYa2qGi4f8Kf5pWfD was not changed or deleted.
- Protected Preview URL: https://rakshak-portfolio-preview-r8euec586-31rakshak-1370.vercel.app/. The project remains live false; its default Vercel project domain is not an alias on this deployment.

## Protection and unauthenticated access

Final Vercel project read-back showed SSO protection enabled for all deployments; password protection and Trusted IP protection are disabled. The Preview remains protected by Vercel Authentication.

Unauthenticated requests without cookies or credentials returned HTTP 302 to Vercel SSO for both the homepage and /fonts/bricolage-grotesque-latin.woff2; neither response exposed application content. Playwright checks used the CLI-managed short-lived OIDC value only in a request header scoped to the exact deployment hostname. The value was never printed or committed.

During an earlier approved vercel curl check, the CLI reported that it had added a project-level “Protection Bypass for Automation” secret. No secret value was printed, saved to the repository, or used by the hosted browser checks. It is separate from a shareable bypass URL; it persists on the project until revoked and should be reviewed and revoked if it is no longer needed. The All Deployments authentication setting remains enabled.

## Build and local preflight

Environment: Windows, Node 24.14.0, npm 11.12.1, Playwright 1.64.1.

- npm ci passed; 278 packages installed.
- npm run check passed; 20 Astro files, zero errors, warnings, or hints.
- npm run build passed; generated exactly /, /work/rag-pdf, /work/sentinel, and /work/seo-sensei.
- The first default six-worker local Playwright run reported 37 passed and three timeouts. The affected tests were “SEO-Sensei case study is direct-loadable, source-linked, and readable at review widths” (GitHub-link rel assertion), “project data is unique, evidence-backed, and matched to each selected poster” (selection state), and “homepage controls work with keyboard and touch without dragging” (context cleanup). Port 4321 was not occupied before the run; CI=1 disabled server reuse for controlled reruns.
- Each affected test passed twice with one worker, zero retries, and trace collection enabled. The complete suite passed 40/40 with two workers and zero retries in 57.7 seconds. The host had 12 logical CPUs and about 1.65 GiB available of 16 GiB before the two-worker run.
- Classification: LOCAL_ENVIRONMENT_CONTENTION, moderate confidence. The observed pass pattern is consistent with contention under the six-worker run; it does not prove timeouts can never recur. No application or test source changed.
- Vercel build completed and the deployment became READY. Project configuration reports Node 24.x; the deployment build log reported Node 26.x, recorded here as an environment difference.

## Hosted verification

Authenticated Chromium, Firefox, and WebKit browser checks passed against the exact Preview URL.

- All four production routes returned 200, loaded directly, refreshed, and retained noindex, nofollow, noarchive.
- Homepage identity-to-Work transition, poster selection, case-study navigation, selected-project Work return, browser back/forward, keyboard selection, and Escape/focus restoration passed.
- About and Contact hash navigation, touch selection without dragging, reduced-motion interaction, and no-JavaScript case-study reading and Work links passed.
- Bricolage Grotesque loaded. Its font asset returned 200, font/woff2, 76,888 bytes. HTML and font responses returned Cache-Control: public, max-age=0, must-revalidate.
- The five former /lab/ paths and an unknown path returned 404.
- Settled SEO-Sensei document-width checks passed in six fresh Chromium contexts: three each at 390×844 and 320×844, after stylesheet, fonts, and layout frames were ready. An earlier immediate measurement during initial page setup reported 544px; settled runs were consistently equal to viewport width.
- No browser page exceptions or failed requests were observed in the successful hosted checks. HTTPS requests succeeded; plain HTTP returned 308 to HTTPS. HTML included HSTS (max-age=63072000; includeSubDomains; preload) and X-Robots-Tag: noindex. No CSP was added.
- Browser versions: Chromium (Playwright 1.64.1), Firefox 157.0, and WebKit 27.2. Physical screen-reader traversal and browser-native zoom were not performed.

Sanitized browser captures are stored under evidence/m7d/. They show the homepage, selected Work return, SEO-Sensei, mobile layouts, and reduced-motion Work scene.

## Release decision

This Preview is for authenticated review only. The repository remains private and the four routes remain non-indexable. Do not promote this deployment or treat its URL as a public launch.

Release recommendation remains NOT READY. Still required: personal-content publication approval; a decision on a real résumé asset and direct contact channel; production host/domain and deployment policy; hostname-specific canonical/social metadata and indexing policy; manual screen-reader and native-zoom review; and final public-host security, routing, accessibility, and performance verification. No field performance data exists.

## M7E — runtime and upload hardening

- **Unchanged Preview:** `dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5` remains READY in `prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`, sourced from approved application SHA `bf5a197172324d836368d0a71676aaccc20772af`. M7E made no deployment or alias changes. Vercel API and dashboard read-back still show Vercel Authentication enabled for **All Deployments**.
- **Automation bypass:** the dashboard displayed one masked Protection Bypass for Automation entry selected as `VERCEL_AUTOMATION_BYPASS_SECRET`. The portfolio GitHub repository has no configured Actions secrets, its workflow has no bypass reference, and the project environment-variable API returned no project variables. The entry was not revoked: safe removal requires the dashboard's **Remove** action and immediate user confirmation before revoking a cloud credential. User action: in this project's **Settings → Deployment Protection → Protection Bypass for Automation**, open the entry menu, choose **Remove**, and confirm; do not regenerate a secret. Its value is intentionally not recorded here.
- **Runtime:** the app manifest and lockfile now require Node `24.x`; CI already uses Node 24, local validation used Node `24.14.0`, and npm is locked at `11.12.1`. Vercel's project setting remains `24.x`. The existing Preview was built before this source change and its recorded Node 26 build is unchanged. Vercel documents that `engines.node` takes precedence over project settings; its Node 26 default explains why the former open range selected Node 26 despite the project setting ([Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Node 26 announcement](https://vercel.com/changelog/node-js-26-lts-is-now-generally-available-on-vercel)).
- **Upload manifest:** Vercel CLI `65.12.1` dry-run (`npx --yes vercel@65.12.1 deploy --dry --format=json --target=preview`) detected Astro and reported 33 included files (564,994 bytes) and 28 ignored paths. `docs`, `tests`, Playwright configuration/results, `.vercel`, `dist`, `.astro`, `.github`, and the README were excluded. The included manifest retained all 16 `src` files, package/lock/config files, and six public font/license files. This was a dry-run only; it uploaded no project files and created no deployment. `.vercelignore` controls source upload only; local `dist` remains the four-route static build ([CLI dry-run](https://vercel.com/changelog/dry-run-deployments-with-vercel-cli), [ignore rules](https://vercel.com/docs/deployments/vercel-ignore)).
- **Static output check:** local build output contained 17 files, including exactly four HTML routes: `/`, `/work/rag-pdf`, `/work/sentinel`, and `/work/seo-sensei`. No `/lab/` references, local environment files, or scanned credential-pattern matches were present in `dist`.
- **Accessibility and validation:** `npm ci`, `npm run check` (20 Astro files, zero diagnostics), `npm run build` (four routes), and `npm run test:e2e -- --workers=2 --retries=0` (40 passed) succeeded on Windows with Node `24.14.0` and npm `11.12.1`. GitHub Actions [run 42244315520](https://github.com/Rakshak-D/portfolio/actions/runs/42244315520) passed on source/config SHA `4e1659dc003258a4c16422776da5d506fb7b02fd`, including all 40 Chromium tests. A Chrome-native zoom traversal was not completed because the computer-use session was stopped before opening the site; M7C-R1's 200% root-font tests remain distinct and do not substitute for browser zoom. No screen-reader traversal was performed. These remain manual gates; no WCAG-conformance claim is made.
