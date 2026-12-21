# Paper Trail publication checklist

## Local review

- [x] Confirm the design-freeze tag peels to `c495a5651892adee664d5db2a0bcd9a267ac4001`. Preserve the original archive and the development checkout.
- [x] Compare matching 1440px and 390px browser states. Review the [engineering results](ENGINEERING-REPORT.md) and [résumé audit](resume/AUDIT.md).
- [x] Build static previews with and without an HTTPS site origin. Check the production response contract and CSP on an isolated local server.
- [x] Verify that the public LaTeX source and searchable two-page public PDF have no direct contact block. Website PDF SHA-256 `5f6d12d099a1d3b68c9a693a17d0021758bcd891919706d67c652cd47c697f0f`.
- [x] Inspect the public repositories and published artifacts. Preserve the distinction between research, recorded examples, live software and unpublished installers.
- [x] Keep the master pair, local originals, private scratch data, earlier archives and historical Git objects outside the release inputs.

## Before an authorized publication

1. Review the exact final commit, snapshot, tree and validation results in the final review ZIP. Keep the ZIP local. Never use the development repository for a push, mirror, history bundle, branch import or tag upload.
2. Start only from the independent publication root. From the development directory use the checks below. Stop if the tree differs from the recorded tree, a parent or additional ref appears, any remote exists or the working tree is dirty. Re-audit after any changes.
3. In the publication directory run `npm.cmd ci` and `npm.cmd run build` with Node 24. Ensure no production origin is set for preview. Serve only `dist/`. If using Vercel, retain the reviewed `vercel.json` at the source root. A generic static file host needs equivalent response rules.
4. Review the remaining evidence questions. Verify the public DataCamp and Devpost pages interactively, the latest CGPA against the latest transcript and team counts against official results if publishing those counts. Recheck RAG-PDF releases, the Punctum checksum and signer, the Render example after wake-up and the NORTH POLE deployment before sharing. Keep pending binaries off the page.
5. Test the approved preview with an actual phone, physical keyboard and screen reader. Check the tape with vertical swipes and arrow keys, folded demonstrations, chapter jumps, citations, deep links, focus recovery and chart navigation. Check real 125% display scaling. Review the scrolling cost on target hardware.
6. Obtain publication authorization separately. Follow [the domain guide](DEPLOY.md) for the manual registry request and provider verification. A proposed subdomain is not a registered asset. Keep previews noindex. No www redirect until both hostnames are actually configured.

```powershell
git -C output/publication status --short --branch
git -C output/publication log --all --format="%H %T %P"
git -C output/publication rev-list --all --count
git -C output/publication for-each-ref --format="%(refname)"
git -C output/publication remote
git -C output/publication fsck --full
Get-FileHash output/publication/public/Rakshak-D-AI-ML.pdf -Algorithm SHA256
```

## After a separately authorized release

- [ ] Verify ownership, DNS, TLS and certificate issuance. Set production-only SITE_URL to the verified origin and regenerate the site.
- [ ] Inspect live HTML, canonical, robots, sitemap, social image, structured data, 404 and headers. Check asset cache rules, browser CSP violations, unexpected requests, PDF disposition and exact PDF bytes.
- [ ] Recheck search, demos, citations, history, touch and keyboard navigation on the real host. Keep a known good sanitized deployment for rollback. Never publish the recovery tag to roll back.
