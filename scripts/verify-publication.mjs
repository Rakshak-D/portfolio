/** Postbuild guard: catches draft content, stale routes, and missing real media. */
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectCatalog, selectPublishedProjects } from '../src/content/projects.ts';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  }));
  return nested.flat();
}

async function exists(path) {
  try { return (await stat(path)).isFile(); } catch { return false; }
}

/**
 * The same guard is used by CLI builds and isolated publication fixtures.
 * @param {{ catalog?: readonly import('../src/content/projects.ts').Project[], rootDirectory?: string, outputDirectory?: string }} options
 */
export async function verifyPublication({ catalog = projectCatalog, rootDirectory = repositoryRoot, outputDirectory = join(rootDirectory, 'dist') } = {}) {
  const root = resolve(rootDirectory);
  const output = resolve(outputDirectory);
  const published = selectPublishedProjects(catalog);
  const failures = [];
  const files = await walk(output);
  const textFiles = files.filter((path) => /\.(?:html|js|json|xml|txt|css|map)$/.test(path));
  const text = await Promise.all(textFiles.map(async (path) => ({ path, content: await readFile(path, 'utf8') })));
  for (const project of catalog.filter((entry) => entry.status === 'draft')) {
    const markers = [project.title, project.repository, project.holdReason, `/work/${project.slug}`];
    for (const file of text) {
      if (markers.some((marker) => file.content.includes(marker))) {
        failures.push(`Draft ${project.slug} appears in ${file.path.slice(output.length + 1)}`);
      }
    }
    if (files.some((path) => path.startsWith(join(output, 'projects', project.slug) + '/')
      || path.startsWith(join(output, 'work', project.slug) + '/')
      || path === join(output, 'work', `${project.slug}.html`))) {
      failures.push(`Draft ${project.slug} has a public route or media directory.`);
    }
  }

  for (const project of published) {
    const route = join(output, 'work', project.slug, 'index.html');
    if (!(await exists(route)) && !(await exists(join(output, 'work', `${project.slug}.html`)))) {
      failures.push(`Published ${project.slug} has no generated exhibit page.`);
    }
    for (const media of project.media) {
      for (const src of [media.src, media.poster].filter(Boolean)) {
        if (!(await exists(join(root, 'public', src.slice(1))))) failures.push(`${project.slug}: source media is missing: ${src}`);
        if (!(await exists(join(output, src.slice(1))))) failures.push(`${project.slug}: built media is missing: ${src}`);
      }
    }
  }
  return { failures: [...new Set(failures)], published: published.length, unpublished: catalog.length - published.length, checkedFiles: textFiles.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await verifyPublication({ outputDirectory: process.argv[2] });
  if (result.failures.length) {
    console.error(`Publication verification failed:\n${result.failures.map((failure) => `- ${failure}`).join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log(`Publication verified: ${result.published} published, ${result.unpublished} unpublished; ${result.checkedFiles} built text files checked.`);
  }
}
