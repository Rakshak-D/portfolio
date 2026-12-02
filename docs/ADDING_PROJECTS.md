# Adding an exhibit

Project content lives in `src/content/projects.ts`. It is build-time data. The site imports only `publishedProjects` in Astro frontmatter for home exhibits, navigation and `/work/[slug]` pages. Keep this catalogue out of browser scripts and `public/`.

RAG-PDF, SEO-Sensei and Dock are intentionally **drafts**. Nothing publicly names or links them yet. See [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md) for the inspected versions and the reason each is held.

## Publish a ready project

1. Verify the intended release. Record the exact 40-character Git commit and review date. Write one factual sentence describing only what the captured version does.
2. Capture the actual application using safe sample data. Save images or recordings under `public/projects/<slug>/`. Use real pixel dimensions and descriptive alt text. Videos require a still-image poster. Do not put unpublished media in `public/`; everything there ships.
3. Replace the draft record with a `PublishedProject`. Remove `holdReason` and `lastInspectedCommit`; fill the required fields below. Do not merely change `status`.
4. Run `npm run check`, `node --test tests/project-publication.test.ts`, `npm run build`, then `node scripts/verify-publication.mjs` (Node 24). Inspect the actual desktop/mobile exhibit and keyboard behavior before pushing.

```ts
{
  status: 'published',
  slug: 'rag-pdf',
  title: 'RAG-PDF',
  order: 10,
  repository: 'https://github.com/Rakshak-D/rag-pdf',
  exhibitLabel: 'Document inspection',
  summary: 'One concise sentence verified against the captured release.',
  verifiedCommit: 'REPLACE_WITH_THE_REAL_40_CHARACTER_COMMIT',
  reviewedAt: 'YYYY-MM-DD',
  media: [{
    type: 'image',
    src: '/projects/rag-pdf/source.webp',
    alt: 'Describe what the actual screenshot shows.',
    width: 1440,
    height: 900,
    provenance: {
      kind: 'application-screenshot',
      capturedAt: 'YYYY-MM-DD',
      sourceCommit: 'SAME_VERIFIED_COMMIT',
      context: 'Real application capture using the named sample document.',
    },
  }],
  // liveUrl: 'https://the-verified-working-application.example',
}
```

This is a field guide, not a ready-to-publish record: the validator rejects its placeholders. Real media must exist and correspond to the verified commit. No inference service is needed for the portfolio itself.

Use `application-recording` for video. Use `verified-replay` only for an explicitly identified replay of verified behavior, and explain its source in `context`. A recording or replay must be visibly labelled by the exhibit renderer; it must never imply live inference. Keep sample-data disclosures with the media.

## Edit, reorder or remove

- Edit the title, label, factual sentence or media in the record; re-verify claims when the release changes.
- Change `order` to reorder exhibits. Values must be unique; gaps of ten make insertion simple.
- To unpublish, replace the record with its draft form, remove its media from `public/`, and rebuild. The build removes its static route.
- To remove permanently, delete its record and media. Do not leave direct public media URLs behind.

## Checks that protect publication

The content module validates required fields on every build. A published item must have an exact commit, valid review/capture dates, a concise summary, a canonical GitHub URL and local application media with provenance. Media from another commit fails validation.

The postbuild script scans generated HTML, scripts, metadata and source maps for draft titles, repository links, hold reasons and exhibit links. It rejects stale draft routes/media directories and missing published routes/media. These checks protect against accidental disclosure; they cannot establish whether a claim or screenshot is truthful. Review those against the real project.

### Readiness reminders

- **RAG-PDF:** verify the intended new version. Existing text citations do not establish figure retrieval or image embeddings.
- **SEO-Sensei:** finish the planned improvements and release gates. Keep fictional fixture data labelled; estimated social previews are not live social-platform captures.
- **Dock:** complete and verify an actual agent transaction before presenting it. Do not imply integrations absent from the release.

## Deployment in the existing Vercel project

The current Vercel project is `rakshak-portfolio-preview`. It is not connected for automatic Git deployments: pushing `main` alone does not publish a new version. After verification and merging, deploy the exact intended `main` SHA through the existing project, using Astro, Node 24.x, `npm ci`, `npm run build`, and output `dist`. This release used Vercel's Git-source deployment API. Confirm the deployed `rylix:revision` metadata matches the intended SHA.

A future automatic connection requires the existing project's Settings → Git to connect `Rakshak-D/portfolio` and select `main` as Production Branch. Do not create a second project or replace its domains to accomplish this. The current connector cannot establish that existing-project Git connection.

See `docs/RELEASE.md` for the current protection/publication status. Public production access remains gated until the specific protection-setting change is approved.
