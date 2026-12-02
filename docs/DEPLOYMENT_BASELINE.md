# Portfolio deployment baseline

Investigation date: 2026-12-02. Scope: `Rakshak-D/portfolio` only.

This records the state **before** the Rylix reinvention release. It is historical
evidence, not a claim that the replacement has been deployed. The investigation
performed account reads only; it did not create, promote, delete, or reconfigure
any deployment.

## Verified account and project

| Property | Observed value |
| --- | --- |
| GitHub repository | `Rakshak-D/portfolio` (public) |
| GitHub repository ID | `1445978142` |
| Existing repository main | `572fd1c331850920efe3ecdec147e277f1d4213a` |
| Vercel team name | `31rakshak-1370's projects` |
| Vercel team slug | `31rakshak-1370` |
| Vercel team ID | `team_bshlk83MUpxCCdXcELx6QhqS` |
| Team plan | Hobby |
| Portfolio project name | `rakshak-portfolio-preview` |
| Portfolio project ID | `prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L` |
| Framework | Astro |
| Node setting | `24.x` |
| Project live flag | `false` |
| Environment variables | Empty; hidden production variable count `0` |
| Password protection | Disabled |
| Vercel Authentication | Enabled for `all` deployments |
| Trusted IP restriction | Disabled |

The project-domain API lists the verified production-domain record
`rakshak-portfolio-preview.vercel.app`. The normalized project response also
lists `rakshak-portfolio-preview-31rakshak-1370.vercel.app`, but the actual alias
inventory is empty. Domain configuration is not evidence that a domain currently
serves a successful deployment.

`get_git_deployment_context` lists only `rally` as a Git-linked project in this
team. Portfolio is currently unlinked. Its historical deployment metadata does
associate it with the correct GitHub repository. No other Vercel project is part
of this release.

## Existing deployments

| Deployment | State | Target | Source |
| --- | --- | --- | --- |
| `dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5` | READY | Preview (`null`) | CLI upload; no Git SHA metadata |
| `dpl_9kyy8yEhYrepYa2qGi4f8Kf5pWfD` | ERROR | Production | Metadata identifies `Rakshak-D/portfolio` at `bf5a197172324d836368d0a71676aaccc20772af`, branch `feat/m7c-final-verification` |

The ready preview was created on 2026-11-06 at 13:36:46 UTC:

- [Historical ready preview](https://rakshak-portfolio-preview-r8euec586-31rakshak-1370.vercel.app)
- [Preview inspector](https://vercel.com/31rakshak-1370/rakshak-portfolio-preview/HAcD8QCVk6N5hnFwaxCh42c7wNb5)

The failed production attempt was created on 2026-11-06 at 11:14:22 UTC:

- [Historical failed deployment](https://rakshak-portfolio-preview-oax02wc55-31rakshak-1370.vercel.app)
- [Failure inspector](https://vercel.com/31rakshak-1370/rakshak-portfolio-preview/9kyy8yEhYrepYa2qGi4f8Kf5pWfD)

There is **no verified successful previous production deployment**. Both records
report `isRollbackCandidate: false`. The ready preview must remain available
until its source is matched to an archived commit or otherwise preserved; its
missing Git metadata prevents assuming that a repository checkpoint captures
every uploaded change.

### Historical preview source and build

The source-file API returned all 99 source entries, with no truncation. Their
upload paths begin with `src/`; application code is under `src/src/`. The upload
includes `PortfolioHome.tsx`, the static fallback, poster artwork, project
content, separate RAG-PDF/Sentinel/SEO-Sensei routes and styles, test files, M7a–M7c
screenshots, and three licensed local font families.

Its package uses Astro `7.4.5`, `@astrojs/react` `7.1.2`, React `19.3.1`, and
Playwright `1.64.1`. Astro output is static. The successful build installed
dependencies and ran `npm run build`, producing `/`, `/work/rag-pdf/`,
`/work/sentinel/`, and `/work/seo-sensei/`. The build interval was about 19.5
seconds. These observations describe the historical preview, not the redesign.

The failed production attempt downloaded 17 files and then failed with
`astro: command not found`, exit 127. It is not a usable rollback target.

## Exact release capabilities

Available connector operations include `create_deployment`, `upload_file`,
`get_deployment`, `list_deployment_events`, `request_promote`, `request_rollback`,
`update_project`, deployment source reads, and authorized protected-URL access.
The project update operation changes only fields supplied in its request body.

### Staged production

The currently exposed `create_deployment` schema has **no per-deployment
`skip-domain` or `autoAssignCustomDomains` input**. Its
`skipAutoDetectionConfirmation` option concerns framework detection; it does
not skip domain assignment.

The project update schema does expose `autoAssignCustomDomains`. The supported
staging sequence is therefore:

1. Record the current auto-assignment setting if a supported read surface exposes
   it. The connector's normalized `get_project` response did not expose it during
   this investigation; do not invent the previous value.
2. Set `autoAssignCustomDomains: false` on this exact project if using a staged
   release. This is a project-wide release-setting change, not a per-deployment
   flag. Keep the existing `ssoProtection: all` while building and checking.
3. Create an exact-source deployment with `target: production`.
4. Wait for READY, inspect the build result, verify the deployed revision and
   site, and check that production aliases have not moved unexpectedly.
5. Promote that tested production deployment with `request_promote`.
6. Recheck aliases, protection, public HTTP behavior, and the release setting.
   Record the final release policy rather than claiming an unknown baseline was
   restored.

Vercel documents that promoting a staged production build avoids a rebuild;
promoting a preview uses a new production build. `target: staging` is not a
substitute for a staged production build: the API documents it as a separate
target that assigns a staging alias. See [promotion workflow][promotion] and
[deployment API][create-api].

Because this baseline has no live successful production and already protects
all URLs, an alternative with less project configuration change is to create a
protected production deployment, verify it through authorized access, then make
only production domains public. That assigns production aliases before final
browser verification, so the report must describe that sequence accurately.

### Proposed Git-source request

The following is a reviewed request shape, **not an executed deployment**.
Replace the two placeholders with the pushed branch and verified full SHA.
Use only build settings matching the final tested source.

```json
{
  "teamId": "team_bshlk83MUpxCCdXcELx6QhqS",
  "requestBody": {
    "name": "rakshak-portfolio-preview",
    "project": "prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L",
    "target": "production",
    "gitSource": {
      "type": "github",
      "repoId": "1445978142",
      "ref": "<pushed-branch>",
      "sha": "<verified-full-commit-sha>"
    },
    "projectSettings": {
      "framework": "astro",
      "nodeVersion": "24.x",
      "installCommand": "npm ci",
      "buildCommand": "npm run build",
      "outputDirectory": "dist",
      "rootDirectory": null
    },
    "meta": {
      "releaseCommit": "<verified-full-commit-sha>",
      "releaseRepository": "Rakshak-D/portfolio"
    }
  }
}
```

The official SDK supports GitHub sources identified by either `repoId`, or
`org` plus `repo`, with optional `ref` and `sha`. Always pin `sha`; a branch alone
can move. The public repository ID was obtained from GitHub, not inferred from
its name. See the [GitHub source model][git-model] and [official deployment
example][sdk-example].

**Git access remains unverified.** The connected Vercel account has a GitHub
connection for another project, but a read-only investigation cannot establish
whether this unlinked portfolio is authorized for a new Git-source deployment.
Public visibility is not proof of usable server-side credentials. The connector
does not accept a Git access token. Do not fetch or forward credentials to work
around an access denial.

Hobby Git deployments can also depend on the commit author matching the team
owner's linked identity. The existing main commit is authored by Rakshak D at
`187289130+Rakshak-D@users.noreply.github.com`; this is an observed repository
identity, not a reason to fabricate authorship. See [Git deployment access][git].

### Files-source fallback

Explicit source files are a supported, efficient path when Git-source access is
unavailable. Derive the payload from the exact pushed commit, not an uncommitted
working tree. Use `git show <sha>:<path>` or an equivalent exact-tree export.

Include the actual build inputs: `package.json`, `package-lock.json`, Astro and
TypeScript configuration, `src/`, `public/`, any final `vercel.json`, and scripts
actually referenced by the build. Review any additional build input rather than
blindly excluding it. Do not upload `.git`, `node_modules`, `.env` files, test
reports, or unrelated documentation and evidence. Preserve font license files
when the corresponding fonts are shipped.

For each file:

1. Compute SHA-1 over the raw bytes and their byte length.
2. Use `upload_file` with this team's ID, `xVercelDigest`, `contentLength`, and a
   base64 `requestBody`. Small files can instead be inlined directly.
3. Pass compact references to `create_deployment`:

```json
{
  "files": [
    { "file": "src/pages/index.astro", "sha": "<raw-file-sha1>", "size": 1234 }
  ],
  "gitMetadata": {
    "remoteUrl": "https://github.com/Rakshak-D/portfolio",
    "commitSha": "<verified-full-commit-sha>",
    "commitRef": "<pushed-branch>",
    "dirty": false
  }
}
```

Use `files` **instead of** `gitSource`; they are mutually exclusive. Add only
verified commit-author fields if needed. An upload manifest should retain every
path, size, and hash so deployed source can be compared with the pushed tree.
Commit metadata alone is not proof that an arbitrary uploaded file set matches
that commit. The [API reference][create-api] documents inline small files and
uploaded file references.

## Production visibility while retaining preview protection

The current official Vercel Authentication documentation, updated September 15,
2026, defines these API scopes:

| `ssoProtection.deploymentType` | Meaning |
| --- | --- |
| `all_except_custom_domains` | Current Standard Protection: protect deployments except production domains |
| `prod_deployment_urls_and_all_previews` | Legacy Standard Protection |
| `all` | Protect all deployments, including production domains |
| `preview` | Legacy pre-production-only protection |

For the final public portfolio, prefer the current Standard Protection setting
on this exact project:

```json
{
  "idOrName": "prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L",
  "teamId": "team_bshlk83MUpxCCdXcELx6QhqS",
  "requestBody": {
    "ssoProtection": {
      "deploymentType": "all_except_custom_domains"
    }
  }
}
```

This preserves protected previews instead of disabling authentication globally.
Verify the actual configured production domain without a share cookie or bypass
token before calling the site public. Generated deployment URLs should remain
protected under Standard Protection. The older
`prod_deployment_urls_and_all_previews` scope is still documented but is now
legacy; do not equate a cached search excerpt with the current scope names.
See [Authentication API settings][auth] and [protection scopes][protection].

## Cleanup and verification limits

- No deployment-delete operation is exposed in the current tool registry.
  Available delete operations concern drives, sandboxes, and session snapshots,
  not website deployments. Do not use project deletion as a substitute.
- The failed production attempt is an obsolete-deployment candidate after a
  replacement works. The ready preview is preservation evidence until source
  equivalence is established. Neither was removed in this investigation.
- A rollback-candidate-filter request returned HTTP 403 for the
  `deploymentRollback` resource. The ordinary deployment inventory succeeded.
  The denied operation was not retried unchanged.
- The executor initially had no Vercel CLI installed. A CLI installation alone
  does not establish independently authenticated CLI access.
- Current build/install/root/output settings and auto-assignment state were
  omitted from the connector's normalized project read. Historical source and
  logs establish historical build behavior, not those missing current values.
- No DNS settings, domain records, environment variables, or unrelated project
  settings were modified.

## Evidence sources

Account evidence came from Vercel connector calls on 2026-12-02:
`list_teams`, `list_projects`, `get_project`, `list_project_domains`,
`list_aliases`, `list_deployments`, `get_deployment(withGitRepoInfo=true)`,
`filter_project_envs(decrypt=false)`, `list_deployment_events`,
`list_deployment_files`, `get_deployment_file_contents`, and
`get_git_deployment_context`.

Official documentation and SDK sources were read on the same date. Any actual
release should append or link its own verified deployment ID, commit, domain
result, settings changes, and cleanup outcomes; this baseline must not be
silently rewritten as a success report.

[create-api]: https://vercel.com/docs/rest-api/deployments/create-a-new-deployment
[promotion]: https://vercel.com/docs/deployments/promoting-a-deployment
[git-model]: https://github.com/vercel/sdk/blob/main/docs/models/createdeploymentgitsource1.md
[sdk-example]: https://vercel.com/docs/rest-api/sdk/examples/deployments-automation
[git]: https://vercel.com/docs/git
[auth]: https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication
[protection]: https://vercel.com/docs/deployment-protection
