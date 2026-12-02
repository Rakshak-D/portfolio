import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { verifyPublication } from '../scripts/verify-publication.mjs';
import {
  getPublishedProject,
  projectCatalog,
  publishedProjects,
  selectPublishedProjects,
  type DraftProject,
  type Project,
  type PublishedProject,
} from '../src/content/projects.ts';

const commit = 'a'.repeat(40);
function draft(): DraftProject {
  return {
    status: 'draft', slug: 'unreleased-fixture', title: 'Unreleased fixture', order: 90,
    repository: 'https://github.com/example/unreleased-fixture',
    lastInspectedCommit: commit, reviewedAt: '2026-12-02',
    holdReason: 'Independent test fixture awaiting application evidence.',
  };
}
function ready(slug = 'verified-example', order = 1): PublishedProject {
  return {
    slug,
    title: 'Verified example',
    status: 'published',
    order,
    repository: 'https://github.com/example/verified-example',
    exhibitLabel: 'Document inspection',
    summary: 'A recorded document question with its highlighted source passage.',
    verifiedCommit: commit,
    reviewedAt: '2026-12-02',
    media: [{
      type: 'image',
      src: `/projects/${slug}/source.webp`,
      alt: 'Application displaying a cited paragraph beside the document.',
      width: 1440,
      height: 900,
      provenance: {
        kind: 'application-screenshot',
        capturedAt: '2026-12-01',
        sourceCommit: commit,
        context: 'Real application capture using an explicitly identified sample PDF.',
      },
    }],
  };
}

test('public exports and lookups follow the current catalogue publication states', () => {
  const expected = projectCatalog.filter((project) => project.status === 'published').sort((a, b) => a.order - b.order);
  assert.deepEqual(publishedProjects, expected);
  for (const project of projectCatalog) {
    assert.equal(getPublishedProject(project.slug), project.status === 'published' ? project : undefined);
  }
  let missingSlug = 'missing-project-fixture';
  while (projectCatalog.some((project) => project.slug === missingSlug)) missingSlug += '-missing';
  assert.equal(getPublishedProject(missingSlug), undefined);
});

test('a verified published fixture can generate an exhibit without admitting drafts', () => {
  const later = ready('second-example', 8);
  const first = ready('first-example', 1);
  const unpublished = draft();
  const selected = selectPublishedProjects([unpublished, later, first]);
  assert.deepEqual(selected.map((project) => project.slug), ['first-example', 'second-example']);
  assert.equal(JSON.stringify(selected).includes('holdReason'), false);
  assert.equal(JSON.stringify(selected).includes(unpublished.repository), false);
  assert.equal(selected[0]?.media[0].provenance.sourceCommit, commit);
});

test('changing draft status alone cannot publish unfinished work', () => {
  const unfinished = { ...draft(), status: 'published' } as unknown as Project;
  assert.throws(() => selectPublishedProjects([unfinished]), /remove draft-only fields/);
});

test('missing media, stale captures, invalid dates and remote media fail publication', () => {
  const missing = { ...ready(), media: [] } as unknown as Project;
  assert.throws(() => selectPublishedProjects([missing]), /real application media/);
  const stale = ready();
  stale.media[0].provenance.sourceCommit = 'b'.repeat(40);
  assert.throws(() => selectPublishedProjects([stale]), /verified commit/);
  const badDate = { ...ready(), reviewedAt: '2026-02-30' };
  assert.throws(() => selectPublishedProjects([badDate]), /real YYYY-MM-DD date/);
  const remote = ready();
  remote.media[0].src = 'https://example.com/unverified.webp';
  assert.throws(() => selectPublishedProjects([remote]), /media must be inside/);
});

test('duplicate slugs/orders and missing video posters cannot create broken exhibits', () => {
  assert.throws(() => selectPublishedProjects([ready(), ready()]), /duplicate slug/);
  assert.throws(() => selectPublishedProjects([ready('one'), ready('two')]), /order must be a unique/);
  const video = ready();
  video.media[0].type = 'video';
  video.media[0].src = '/projects/verified-example/source.webm';
  video.media[0].provenance.kind = 'application-recording';
  assert.throws(() => selectPublishedProjects([video]), /video requires a local image poster/);
  video.media[0].poster = '/projects/verified-example/poster.webp';
  assert.equal(selectPublishedProjects([video]).length, 1);
});

test('postbuild guard catches a draft leaked in a client bundle or stale route', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rylix-publication-'));
  const output = join(root, 'dist');
  const unpublished = draft();
  const published = ready();
  const catalog: readonly Project[] = [unpublished, published];
  const verify = () => verifyPublication({ catalog, rootDirectory: root, outputDirectory: output });
  try {
    await mkdir(output);
    await writeFile(join(output, 'index.html'), '<!doctype html><title>Rylix</title><p>Rakshak D</p>');
    const empty = await verifyPublication({ catalog: [unpublished], rootDirectory: root, outputDirectory: output });
    assert.deepEqual(empty.failures, [], 'a complete zero-project site must pass');
    await mkdir(join(output, 'work', published.slug), { recursive: true });
    await writeFile(join(output, 'work', published.slug, 'index.html'), `<title>${published.title}</title>`);
    for (const base of [join(root, 'public'), output]) {
      const media = join(base, published.media[0].src.slice(1));
      await mkdir(dirname(media), { recursive: true });
      await writeFile(media, 'Internal media existence fixture; not application artwork.');
    }
    assert.deepEqual((await verify()).failures, [], 'a valid published route and media must pass');
    await writeFile(join(output, 'leak.js'), `const project=${JSON.stringify(unpublished)};`);
    assert.ok((await verify()).failures.some((failure) => failure.includes(`Draft ${unpublished.slug} appears in leak.js`)));
    await rm(join(output, 'leak.js'));
    await mkdir(join(output, 'work', unpublished.slug), { recursive: true });
    await writeFile(join(output, 'work', unpublished.slug, 'index.html'), '<title>Unfinished</title>');
    assert.ok((await verify()).failures.some((failure) => failure.includes(`Draft ${unpublished.slug} has a public route`)));
    await rm(join(output, 'work', unpublished.slug), { recursive: true });
    await rm(join(output, published.media[0].src.slice(1)));
    assert.ok((await verify()).failures.some((failure) => failure.includes(`${published.slug}: built media is missing`)));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
