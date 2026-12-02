# Adding an exhibit

Project content lives in `src/content/projects.ts`. It is build-time data. The site imports only `publishedProjects` in Astro frontmatter for home exhibits, navigation and `/work/[slug]` pages. Keep this catalogue out of browser scripts and `public/`.

RAG-PDF, SEO-Sensei and Dock are intentionally **drafts**. Nothing publicly names or links them yet. See [PROJECT_EVIDENCE.md](PROJECT_EVIDENCE.md) for the inspected versions and the reason each is held.

## Publish a ready project

1. Verify the intended release. Record the exact 40-character Git commit and review date. Write one factual sentence describing only what the captured version does.
2. Capture the actual application using safe sample data. Save images or recordings under `public/projects/<slug>/`. Use real pixel dimensions and descriptive alt text. Videos require a still-image poster. Do not put unpublished media in `public/`; everything there ships.
3. Replace the draft record with a `PublishedProject`. Remove `holdReason` and `lastInspectedCommit`; fill the required fields below. Do not merely change `status`.
4. With Node 24, run `npm run check`, `node --test tests/project-publication.test.ts`, `npm run build`, then `node scripts/verify-publication.mjs`. Run `npx playwright test` and inspect the actual desktop/mobile exhibit and keyboard behavior before pushing.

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

- Edit the title, label, factual sentence or media in the record. Reverify claims and media whenever the captured release changes.
- Change `order` to reorder exhibits. Values must be unique; gaps of ten leave space for additions.
- To unpublish, replace the record with the draft form, remove its media from `public/`, and rebuild. Its page and navigation entry disappear.
- To remove permanently, delete the record and media, then rebuild. Do not leave retired public media behind.

## Checks that protect publication

The content module validates required fields on every build: the exact commit, valid dates, concise summary, canonical repository URL, local media paths and provenance. A media source commit that differs from the verified release fails validation.

The post-build check scans HTML, scripts, metadata and source maps for draft titles, repository links, hold reasons and exhibit links. It rejects stale draft routes, draft media, missing published pages and missing media files. It cannot establish the truth of a screenshot or a feature claim; review those against the actual project.

Content tests use independent fixtures. Browser tests derive route expectations from the current catalogue, so publishing a project does not require rewriting assertions that assume every project is a draft.

## Readiness reminders

- **RAG-PDF:** verify the intended updated version. Text citations do not establish image embeddings or figure retrieval. Capture the actual question, source passage and highlighted PDF behavior of the release being published.
- **SEO-Sensei:** complete the planned improvements and release gates. Label controlled fixtures and distinguish social metadata previews from captures of actual social platforms.
- **Dock:** complete and verify a real agent transaction. Show only integrations and capabilities that exist in the captured version.
