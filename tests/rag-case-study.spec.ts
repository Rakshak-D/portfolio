import { expect, test, type Page } from '@playwright/test';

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
    await expect(navigation.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/#work-rag-pdf');
    for (const label of ['Home', 'Work', 'About', 'Contact']) await expect(navigation.getByRole('link', { name: label })).toBeVisible();
    await expect(page.locator('[data-case-study-section="overview"] h2')).toHaveText('Overview');
    await expect(page.locator('[data-case-study-section="overview"] [data-approved-copy]')).toBeVisible();
    await expect(page.locator('.rag-study__details')).not.toHaveAttribute('open', '');
    await expect(page.locator('.rag-study__overview .case-study__approved-copy')).toBeVisible();
    await page.locator('.rag-study__details > summary').click();
    await expect(page.getByRole('heading', { name: 'A page keeps its coordinates.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The query can follow words, images, or both.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Only then does the prompt reach Ollama.' })).toBeVisible();
    await expect(page.locator('#evidence')).toBeVisible();
    await expect(page.locator('#evidence [data-approved-copy]')).toBeVisible();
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
    await expect(page.getByRole('link', { name: 'Work', exact: true }).last()).toHaveAttribute('href', '/#work-rag-pdf');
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

test('RAG-PDF Work link opens its case study while other project links stay accurate', async ({ page }) => {
  await page.goto('/');
  const rag = page.locator('#work-rag-pdf');
  await expect(rag.getByRole('link', { name: 'Read case study' })).toHaveAttribute('href', '/work/rag-pdf');
  await expect(rag.getByRole('link', { name: 'View source' })).toHaveAttribute('href', sourceUrl);
  await rag.getByRole('link', { name: 'Read case study' }).click();
  await expect(page).toHaveURL(/\/work\/rag-pdf$/);
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();

  await page.goto('/');
  const aura = page.locator('#work-aura');
  await expect(aura.getByRole('link', { name: 'Read case study' })).toHaveAttribute('href', '/work/aura');
  const sentinelSecondaryLink = page.locator('#secondary-work').getByRole('link', { name: /Sentinel.*case study/i });
  await expect(sentinelSecondaryLink).toHaveAttribute('href', '/work/sentinel');
  await expect(page.locator('#work-seo-sensei').getByRole('link', { name: 'Read case study' })).toHaveAttribute('href', '/work/seo-sensei');
});

test('case-study reading and Work return remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/work/rag-pdf');
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
  await expect(page.locator('[data-case-study-section="overview"] h2')).toHaveText('Overview');
  await page.locator('.rag-study__details > summary').click();
  await expect(page.locator('.rag-study__map-notes')).toContainText('PyMuPDF');
  await expect(page.getByRole('heading', { name: 'A page keeps its coordinates.' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Accessible explanation of the page-to-context diagram' }).getByText(/related image IDs/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open source repository' })).toHaveAttribute('href', sourceUrl);
  await expect(page.getByRole('link', { name: 'Work', exact: true }).first()).toHaveAttribute('href', '/#work-rag-pdf');
  await expectNoHorizontalOverflow(page);
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/\/#work-rag-pdf$/);
  await expect(page.locator('#work-rag-pdf')).toBeInViewport();

  const home = await context.newPage();
  await home.goto('/');
  const staticRag = home.locator('#work-rag-pdf');
  await expect(staticRag.getByRole('link', { name: 'Read case study' })).toHaveAttribute('href', '/work/rag-pdf');
  await expect(staticRag.getByRole('link', { name: 'View source' })).toHaveAttribute('href', sourceUrl);
  await staticRag.getByRole('link', { name: 'Read case study' }).click();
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

test('the RAG-PDF case-study action is a native homepage link', async ({ page }) => {
  await page.goto('/');
  await page.locator('#work-rag-pdf').getByRole('link', { name: 'Read case study' }).click();
  await expect(page).toHaveURL(/\/work\/rag-pdf$/);
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
});
