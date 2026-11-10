import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const evidenceDirectory = path.join(process.cwd(), 'test-results', 'evidence', 'sentinel');
const sourceUrl = 'https://github.com/Rakshak-D/sentinel';
const sourceCommit = '63b8e3450e7837be02a77dc10bdf036487753d29';
const viewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '320x844', width: 320, height: 844 },
] as const;

async function waitForFonts(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

function collectBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('Sentinel case study is direct-loadable, source-pinned, and readable at review widths', async ({ page }) => {
  const errors = collectBrowserErrors(page);

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto('/work/sentinel');
    expect(response?.ok()).toBeTruthy();
    await waitForFonts(page);

    await expect(page.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();
    const navigation = page.getByRole('navigation', { name: 'Main navigation' });
    for (const label of ['Home', 'Work', 'About', 'Contact']) await expect(navigation.getByRole('link', { name: label })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Manual tasks; a separate evidence briefing.' })).toBeVisible();
    await expect(page.locator('.sentinel-study__details')).not.toHaveAttribute('open', '');
    await expect(page.locator('.sentinel-study__overview-limit')).toBeVisible();
    await page.locator('.sentinel-study__details > summary').click();
    await expect(page.getByRole('heading', { name: 'A task is a command. A citation is not.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Small records, explicit handling.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A careful CLI is not yet an assistant.' })).toBeVisible();
    await expect(page.locator('.sentinel-study__poster svg')).toHaveCount(1);
    await expect(page.locator('#sentinel-poster-caption')).toContainText('not a screenshot of the CLI');
    await expect(page.locator('.sentinel-study__entry')).toHaveCount(3);
    await expect(page.locator('.sentinel-study__map-equivalent li')).toHaveCount(3);
    await page.locator('.sentinel-study__evidence-details > summary').click();
    await expect(page.getByText(/141 focused upstream tests passed/)).toBeVisible();
    await expect(page.locator('.sentinel-study__limits-copy p').nth(1)).toContainText(/CR1.*in progress/i);
    await expect(page.locator('.sentinel-study__limits-copy p').nth(1)).toContainText(/later reviewed matrix reclassified bounded exit checks/);
    await expect(page.getByRole('link', { name: /CR1 matrix at reviewed revision/ })).toHaveAttribute('href', 'https://github.com/Rakshak-D/sentinel/blob/b5f31dd990f6d12ff301cc21456ad364dd66de5e/docs/audit/cr1-release-exit-matrix.md');
    await expect(page.getByRole('link', { name: /Subsequent main ledger/ })).toHaveAttribute('href', 'https://github.com/Rakshak-D/sentinel/blob/d8f6239a346d1b19baa109a752e8361b355b83b7/docs/BUILD_LEDGER.md');
    await expect(page.locator('.sentinel-study__overview-limit')).toContainText(/Later main commits add CR2 policy and proposal work/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await expect(page.locator('h1')).toHaveCount(1);

    const nav = navigation;
    await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/?project=sentinel#work-index');
    await expect(page.locator('.sentinel-study__overview-links a[href="#technical-details"]')).toHaveCount(1);
    await expect(page.locator('.sentinel-study__overview-links a[href="#boundaries"]')).toHaveCount(1);
    await expect(page.locator('#operations')).toHaveCount(1);
    await expect(page.locator('#boundaries')).toHaveCount(1);

    const sourceLinks = page.locator(`.sentinel-study a[href^="${sourceUrl}/blob/${sourceCommit}/"]`);
    expect(await sourceLinks.count()).toBeGreaterThanOrEqual(12);
    for (const link of await sourceLinks.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener noreferrer/);
    }

    if (viewport.width <= 1000) {
      await expect(page.locator('.sentinel-study__map-art')).toBeHidden();
      await expect(page.locator('.sentinel-study__map-equivalent')).toBeVisible();
    } else {
      await expect(page.locator('.sentinel-study__map-art')).toBeVisible();
    }

    const navBounds = await nav.locator('a').evaluateAll((links) => links.map((link) => {
      const rect = link.getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    }));
    expect(navBounds.every(({ left, right }) => left >= 0 && right <= viewport.width)).toBe(true);
    await expectNoHorizontalOverflow(page);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work/sentinel');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Sentinel has one real homepage case-study link and returns to Work', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.locator('.portfolio__poster--rag-pdf').click();

  const index = page.locator('.portfolio__work-index');
  const sentinel = index.getByRole('link', { name: /Sentinel/ });
  await sentinel.click();
  const introduction = page.getByRole('region', { name: 'Sentinel project introduction' });
  const caseStudyLink = introduction.getByRole('link', { name: /View case study/ });
  await expect(caseStudyLink).toHaveAttribute('href', '/work/sentinel');
  await expect(introduction.getByRole('link', { name: /View source on GitHub for Sentinel/ })).toHaveCount(0);
  await caseStudyLink.click();
  await expect(page).toHaveURL(/\/work\/sentinel$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/\/\?project=sentinel#work-index$/);
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
});

test('Sentinel reading and Work navigation are available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 844 },
  });
  const page = await context.newPage();
  await page.goto('/work/sentinel');
  await expect(page.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Manual tasks; a separate evidence briefing.' })).toBeVisible();
  await page.locator('.sentinel-study__details > summary').click();
  await expect(page.getByRole('list', { name: 'Text equivalent of the implementation relationship map' })).toBeVisible();
  await expect(page.getByText(/Task changes are manual and revisioned/)).toBeVisible();
  await expect(page.getByText(/A citation points back to exact bytes/)).toBeVisible();
  await expect(page.getByText(/Change checks are opt-in/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open source repository' })).toHaveAttribute('href', sourceUrl);
  await expect(page.getByRole('link', { name: 'Work', exact: true }).first()).toHaveAttribute('href', '/?project=sentinel#work-index');
  await expectNoHorizontalOverflow(page);
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/\/\?project=sentinel#work-index$/);
  await expect(page.locator('#work-index')).toBeVisible();

  const home = await context.newPage();
  await home.goto('/');
  const staticProject = home.locator('.portfolio__static #project-sentinel');
  await expect(staticProject.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/sentinel');
  await staticProject.getByRole('link', { name: /View case study/ }).click();
  await expect(home).toHaveURL(/\/work\/sentinel$/);
  await expect(home.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();
  await context.close();
});

test('reduced motion preserves the poster, evidence explanation, and mobile reading order', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/sentinel');
  await expect(page.locator('.sentinel-study__poster')).toHaveCSS('transform', 'none');
  await page.locator('.sentinel-study__details > summary').click();
  await expect(page.locator('.sentinel-study__map-equivalent')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A citation points back to exact bytes.' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('captures actual Sentinel case-study browser evidence', async ({ page }) => {
  test.setTimeout(90_000);
  await mkdir(evidenceDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.locator('.portfolio__poster--rag-pdf').click();
  await page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(evidenceDirectory, 'homepage-sentinel-case-study-entry-1440x900.png'), fullPage: true });

  await page.goto('/work/sentinel');
  await waitForFonts(page);
  await page.screenshot({ path: path.join(evidenceDirectory, 'case-study-arrival-1440x900.png') });
  await page.screenshot({ path: path.join(evidenceDirectory, 'case-study-fullpage-1440x900.png'), fullPage: true });
  await page.locator('.sentinel-study__details > summary').click();
  await page.locator('.sentinel-study__map').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.addStyleTag({ content: '.sentinel-study__header { visibility: hidden !important; }' });
  await page.locator('.sentinel-study__map').screenshot({ path: path.join(evidenceDirectory, 'implementation-map-1440x900.png') });

  for (const viewport of viewports.slice(1)) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/work/sentinel');
    await waitForFonts(page);
    await page.screenshot({ path: path.join(evidenceDirectory, `case-study-${viewport.label}.png`), fullPage: true });
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/sentinel');
  await waitForFonts(page);
  await page.screenshot({ path: path.join(evidenceDirectory, 'case-study-reduced-motion-390x844.png'), fullPage: true });
});
