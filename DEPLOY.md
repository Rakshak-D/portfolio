# Paper Trail deployment preparation

Local qualification only. No live Vercel project, DNS record, registry change, submission or ownership is implied. The development checkout contains sensitive ancestry. Never publish it, its tags, a bundle, or a mirror. Use only the separately audited root snapshot or its reviewed static output.

## Build contract

Use Node 24 and the committed npm lockfile. Run `npm.cmd ci` then `npm.cmd run build`. Serve only `dist/` at the origin root. The Astro build is static and includes a standalone noindex 404. Set no environment secrets. A preview must have **no SITE_URL**.

| Environment | HTML metadata | Crawl files |
| --- | --- | --- |
| Local or preview | noindex,nofollow and no canonical | robots disallows all, no sitemap |
| Production with verified HTTPS origin | index,follow, canonical, absolute Open Graph and structured URLs | robots allows crawling and identifies the sitemap |

[Astro site configuration](https://docs.astro.build/en/reference/configuration-reference/#site) uses the public origin. The project rejects paths, credentials, local hostnames and numeric addresses. Configure `SITE_URL` only for production after domain verification. The candidate origin is `https://rakshak.is-a.dev`. Preview noindex is a crawler instruction, not access control.

`vercel.json` supplies a same-origin CSP, an inline script hash, frame restrictions, HSTS, MIME sniffing protection, referrer and permissions policies, and opener isolation. Hashed assets cache for a year, icons and screenshots for a day. HTML revalidates, and the inline PDF revalidates hourly. The regression test re-derives the CSP hash and exercises an isolated production build locally. It emulates headers. Confirm actual CDN precedence, TLS, cache and 404 behavior after a separately authorized deployment.

## Registration path for the owner

1. Check the [registry README](https://github.com/is-a-dev/register#readme), [quickstart](https://docs.is-a.dev/quickstart/), [domain structure](https://docs.is-a.dev/domain-structure/) and [Vercel guide](https://docs.is-a.dev/guides/vercel/) again. On 21 December 2026 the registry API returned 404 for both `domains/rakshak.json` and `domains/www.rakshak.json`. No matching open registration was found. This suggests availability only. Review, reservation and competing requests can change the outcome.
2. When publication is authorized, use a clean snapshot to create a working noncommercial preview. The quickstart mentions a screenshot. The [current PR template](https://github.com/is-a-dev/register/blob/main/.github/PULL_REQUEST_TEMPLATE.md) specifically requires a reachable existing URL in its preview field, not an image. Follow the live template. State the portfolio purpose in its separate field and keep all template comments and markers.
3. In [Vercel Domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain) add the preferred subdomain, disable the suggested redirect to www, and choose manual configuration. Record exactly the host-specific address or alias and ownership TXT verification supplied by Vercel.
4. The registry instructs applicants to write their own request without AI. The owner must prepare the fork, files and PR by hand. Use `domains/rakshak.json` with the correct owner username, an approved public contact method and records, plus `domains/_vercel.rakshak.json` for the issued verification record. Review the terms and all checkboxes. Do not expose private résumé contacts. Respond to reviewers. No request or record values have been generated here.
5. A nested www host needs its own registry file and Vercel domain binding. Neither is established. The site no longer assumes that a redirect for an unregistered hostname can work. If both names are later verified, use a host-specific redirect from www to the preferred name, avoiding a redirect loop or changes to preview hosts.
6. After approval, check DNS and certificate issuance. Set the verified production origin, rebuild, then verify the canonical, social card, sitemap, structured data, PDF response, static 404 and CSP on the real host. Check preview indexing separately. Keep the previous reviewed deployment available for rollback.

## Local verification

```powershell
Remove-Item Env:SITE_URL -ErrorAction SilentlyContinue
npm.cmd run build
node tests/regression/deploy.mjs
npm.cmd run preview -- --host 127.0.0.1 --port 4322
```

Use a second terminal for browser suites. The deployment test writes a temporary production copy to `output/prod-dist`. Only the built site is appropriate for a static host. The test copy and review archive are not deployment inputs.
