import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const evidenceDirectory = path.join(process.cwd(), 'test-results', 'evidence', 'rag-pdf');
const sourceUrl = 'https://github.com/Rakshak-D/rag-pdf';
const sourceCommit = '7e9522618296af6a7f25652cc8161009d9a92685';
const viewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '320x844', width: 320, height: 844 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

async function waitForPage(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

function collectBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('RAG-PDF case study is source-grounded and readable at review widths', async ({ page }) => {
  const errors = collectBrowserErrors(page);

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto('/work/rag-pdf');
    expect(response?.ok()).toBeTruthy();
    await waitForPage(page);

    await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
    const navigation = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(navigation.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/?project=rag-pdf#work-index');
    for (const label of ['Home', 'Work', 'About', 'Contact']) await expect(navigation.getByRole('link', { name: label })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'One PDF page can leave linked text and image traces.' })).toBeVisible();
    await expect(page.locator('.rag-study__details')).not.toHaveAttribute('open', '');
    await expect(page.locator('.rag-study__overview-limit')).toBeVisible();
    await page.locator('.rag-study__details > summary').click();
    await expect(page.getByRole('heading', { name: 'A page keeps its coordinates.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The query can follow words, images, or both.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Only then does the prompt reach Ollama.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The implementation is clearer than the results.' })).toBeVisible();
    await expect(page.locator('.rag-study__poster svg')).toHaveCount(1);
    await expect(page.locator('#rag-study-poster-caption')).toContainText('not an application screenshot');
    await expect(page.locator('.rag-study__map-notes li')).toHaveCount(4);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await expect(page.locator('h1')).toHaveCount(1);

    if (viewport.width > 900) {
      await expect(page.locator('.rag-study__map-art')).toBeVisible();
    } else {
      await expect(page.locator('.rag-study__map-art')).toBeHidden();
      await expect(page.locator('.rag-study__map-notes')).toBeVisible();
    }

    const sourceLinks = page.locator(`.rag-study a[href^="${sourceUrl}/blob/${sourceCommit}/"]`);
    expect(await sourceLinks.count()).toBeGreaterThanOrEqual(12);
    for (const link of await sourceLinks.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener noreferrer/);
    }
    await expect(page.getByRole('link', { name: 'Work', exact: true }).last()).toHaveAttribute('href', '/?project=rag-pdf#work-index');
    const navigationBounds = await navigation.locator('a').evaluateAll((links) => links.map((link) => {
      const rect = link.getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    }));
    expect(navigationBounds.every(({ left, right }) => left >= 0 && right <= viewport.width)).toBe(true);
    await expectNoHorizontalOverflow(page);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work/rag-pdf');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('RAG-PDF Work link opens the case study while other candidate links stay accurate', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.locator('.portfolio__poster--rag-pdf').click();

  const index = page.locator('.portfolio__work-index');
  const rag = index.getByRole('link', { name: /RAG-PDF/ });
  await rag.click();
  const introduction = page.getByRole('region', { name: 'RAG-PDF project introduction' });
  await expect(introduction.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/rag-pdf');
  await introduction.getByRole('link', { name: /View case study/ }).click();
  await expect(page).toHaveURL(/\/work\/rag-pdf$/);
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.locator('.portfolio__poster--rag-pdf').click();
  const homepageIndex = page.locator('.portfolio__work-index');
  await homepageIndex.getByRole('link', { name: /AURA/ }).click();
  await expect(page.getByRole('region', { name: 'AURA project introduction' }).getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/aura');
  const sentinelSecondaryLink = page.locator('#secondary-work').getByRole('link', { name: /Sentinel.*case study/i });
  await expect(sentinelSecondaryLink).toHaveAttribute('href', '/work/sentinel');
  await homepageIndex.getByRole('link', { name: /SEO-Sensei/ }).click();
  await expect(page.getByRole('region', { name: 'SEO-Sensei project introduction' }).getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/seo-sensei');
});

test('case-study reading and Work return remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/work/rag-pdf');
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'One PDF page can leave linked text and image traces.' })).toBeVisible();
  await page.locator('.rag-study__details > summary').click();
  await expect(page.getByText(/extracting page text and embedded images/i)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A page keeps its coordinates.' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Accessible explanation of the page-to-context diagram' }).getByText(/related image IDs/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open source repository' })).toHaveAttribute('href', sourceUrl);
  await expect(page.getByRole('link', { name: 'Work', exact: true }).first()).toHaveAttribute('href', '/?project=rag-pdf#work-index');
  await expectNoHorizontalOverflow(page);
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/\/\?project=rag-pdf#work-index$/);
  await expect(page.locator('#work-index')).toBeInViewport();

  const home = await context.newPage();
  await home.goto('/');
  const staticRag = home.locator('.portfolio__static #project-rag-pdf');
  await expect(staticRag.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/rag-pdf');
  await expect(staticRag.getByRole('link', { name: /View source/ })).toHaveCount(0);
  await staticRag.getByRole('link', { name: /View case study/ }).click();
  await expect(home).toHaveURL(/\/work\/rag-pdf$/);
  await expect(home.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
  await context.close();
});

test('reduced motion preserves the RAG-PDF composition and readable page model', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/rag-pdf');
  await expect(page.locator('.rag-study__poster')).toHaveCSS('transform', 'none');
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
  await page.locator('.rag-study__details > summary').click();
  await expect(page.locator('.rag-study__map-notes')).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('captures actual RAG-PDF browser evidence', async ({ page }) => {
  await mkdir(evidenceDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.locator('.portfolio__poster--rag-pdf').click();
  await page.locator('.portfolio__work-index').getByRole('link', { name: /RAG-PDF/ }).click();
  await page.screenshot({ path: path.join(evidenceDirectory, 'homepage-rag-pdf-arrival-1440x900.png') });

  await page.goto('/work/rag-pdf');
  await waitForPage(page);
  await page.screenshot({ path: path.join(evidenceDirectory, 'case-study-fullpage-1440x900.png'), fullPage: true });
  await page.locator('.rag-study__details > summary').click();
  await page.locator('.rag-study__map').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.evaluate(() => window.scrollBy(0, -90));
  await page.addStyleTag({ content: '.rag-study__header { visibility: hidden !important; }' });
  await page.locator('.rag-study__map').screenshot({ path: path.join(evidenceDirectory, 'page-model-diagram-1440x900.png') });

  for (const viewport of viewports.slice(1)) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/work/rag-pdf');
    await waitForPage(page);
    await page.screenshot({ path: path.join(evidenceDirectory, `case-study-${viewport.label}.png`), fullPage: true });
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/rag-pdf');
  await waitForPage(page);
  await page.screenshot({ path: path.join(evidenceDirectory, 'case-study-reduced-motion-390x844.png'), fullPage: true });
});
