# Production

[GitHub main](https://github.com/Rakshak-D/portfolio/tree/main) is connected to the existing **rakshak-d-portfolio** Vercel project. Keep its domain bindings. The verified public origin is `https://rakshak-d-portfolio.vercel.app`.

## Release

1. Use Node 24, `npm ci`, `npm run check`, `npm run build`, `npm test`, `npm run evaluate` and `npm run test:links`. Review gated links manually. Confirm that the public PDFs match. Only the public résumé source and its PDF belong in version control.
2. Check the staged paths and history. Never push a mirror, local recovery history, environment files or private documents. Publish via GitHub. Only `dist/` should be served. No application secrets are needed.
3. Set `SITE_URL` only in Vercel Production, to the verified HTTPS origin. Changing domains requires checking DNS, ownership and TLS first. Local and preview builds omit canonical URLs, disallow crawling and omit the sitemap. Production indexes `/` and `/plain`. The 404 always requests no indexing.
4. Push to `main`. Check the GitHub verification job, Vercel build log, source SHA, Ready state and assigned alias. GitHub Actions runs a short suite independently of Vercel. Run the full browser matrix locally before publishing.
5. Point `TEST_ORIGIN` at the live HTTPS origin with no trailing slash and run `node tests/site.mjs chromium`. Unset it afterwards. Run `node tests/live.mjs` to compare the served script and public PDF against the release. Check CSP, HTTPS, redirects, cache headers, canonical and social URLs, robots.txt, sitemap.xml, 404, external demos and downloads.

## Recovery

Keep the previous successful production deployment in Vercel. If the new alias fails, restore that deployment from the same project’s Deployments view, verify the origin again, then fix or revert the release through a normal commit. Never force-push. Recheck the new build before promoting it.
