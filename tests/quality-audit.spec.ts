import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const expectedRoutes = [
  '/',
  '/work/rag-pdf',
  '/work/aura',
  '/work/sentinel',
  '/work/seo-sensei',
];

async function listHtmlFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listHtmlFiles(entryPath) : entry.isFile() && entry.name.endsWith('.html') ? [entryPath] : [];
  }));
  return nested.flat();
}

test('the static build contains only the five intended non-indexable production routes', async ({ page }) => {
  const htmlFiles = await listHtmlFiles(path.join(process.cwd(), 'dist'));
  const generatedRoutes = htmlFiles.map((file) => {
    const relative = path.relative(path.join(process.cwd(), 'dist'), file).split(path.sep).join('/');
    if (relative === 'index.html') return '/';
    return `/${relative.slice(0, -'index.html'.length).replace(/\/$/, '')}`;
  }).sort();

  expect(generatedRoutes).toEqual([...expectedRoutes].sort());

  for (const route of expectedRoutes) {
    const response = await page.goto(route);
    expect(response?.ok(), `${route} should load directly`).toBeTruthy();
    await expect(page.locator('meta[name="robots"]'), `${route} robots directive`).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await expect(page.locator('meta[name="googlebot"]'), `${route} Googlebot directive`).toHaveAttribute('content', 'noindex, nofollow, noarchive');
  }
});

test('historical lab paths do not resolve in the production preview', async ({ page }) => {
  for (const route of ['/lab/', '/lab/atlas', '/lab/bridge', '/lab/framebreak', '/lab/unified']) {
    const response = await page.goto(route);
    expect(response?.ok(), `${route} must not be served`).toBeFalsy();
  }
});
