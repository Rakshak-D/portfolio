import { expect, test } from '@playwright/test';
import { getMainChapterNavigation } from './press-room-navigation';

const featuredOrder = ['rag-pdf', 'seo-sensei', 'aura'];
const auraSourceCommit = 'b3e46b8f3f24b67919a396d4b93517fd5dec46b8';

test('Work features exactly RAG-PDF, SEO-Sensei, and AURA in the approved order', async ({ page }) => {
  await page.goto('/');
  const work = page.locator('#work');
  await expect(work.getByRole('heading', { level: 2, name: 'Work' })).toBeVisible();
  const rows = work.locator('article');
  await expect(rows).toHaveCount(3);
  await expect(rows.locator('h3')).toHaveText(['RAG-PDF', 'SEO-Sensei', 'AURA']);
  expect(await rows.evaluateAll((items) => items.map((item) => item.id.replace('work-', '')))).toEqual(featuredOrder);
  await expect(page.locator('#also-built h3')).toHaveText(['Sentinel']);
});

test('AURA is keyboard-reachable and browser Back restores its Work entry', async ({ page }) => {
  await page.goto('/#work');
  const work = page.locator('#work');
  await expect.poll(async () => work.evaluate((element) => {
    const expectedTop = Number.parseFloat(getComputedStyle(element).scrollMarginTop);
    return Math.abs(element.getBoundingClientRect().top - expectedTop);
  })).toBeLessThan(1);

  const ragPdfCaseStudy = page.locator('#work-rag-pdf').getByRole('link', { name: 'Read case study' });
  const ragPdfSource = page.locator('#work-rag-pdf').getByRole('link', { name: 'View source' });
  const seoSenseiCaseStudy = page.locator('#work-seo-sensei').getByRole('link', { name: 'Read case study' });
  const seoSenseiSource = page.locator('#work-seo-sensei').getByRole('link', { name: 'View source' });
  const aura = page.locator('#work-aura').getByRole('link', { name: 'Read case study' });
  await ragPdfCaseStudy.focus();
  await expect(ragPdfCaseStudy).toBeFocused();
  for (const link of [ragPdfSource, seoSenseiCaseStudy, seoSenseiSource, aura]) {
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
  }
  await expect(aura).toBeInViewport();
  await expect(aura).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/work\/aura$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#work-aura$/);
  await expect(aura).toBeVisible();
  await expect(aura).toBeInViewport();
  await page.goForward();
  await expect(page).toHaveURL(/\/work\/aura$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
});

test('AURA case-study link works by touch at mobile and narrow widths', async ({ browser }) => {
  for (const width of [390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/');
    const workLink = (await getMainChapterNavigation(page)).getByRole('link', { name: 'Work' });
    await workLink.tap();
    await expect(page).toHaveURL(/#work$/);
    const aura = page.locator('#work-aura').getByRole('link', { name: 'Read case study' });
    await aura.tap();
    await expect(page).toHaveURL(/\/work\/aura$/);
    await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#work-aura$/);
    await expect(page.locator('#work-aura')).toBeInViewport();
    await page.goForward();
    await expect(page).toHaveURL(/\/work\/aura$/);
    await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
    await context.close();
  }
});

test('legacy Sentinel project URLs open the retained Sentinel case study', async ({ page }) => {
  await page.goto('/?project=sentinel#work-index');

  await expect(page).toHaveURL(/\/work\/sentinel$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();
  await expect(page.locator('.sentinel-study__poster svg')).toHaveCount(1);
});

test('AURA case study exposes the overview, verified boundaries, and pinned repository evidence', async ({ page }) => {
  const response = await page.goto('/work/aura');
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await expect(page.locator('.aura-study__cover-links a[href="#at-a-glance"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open source repository' })).toHaveAttribute('href', 'https://github.com/Rakshak-D/AURA');
  await expect(page.locator('.aura-study__limits')).toContainText('one host and one Uvicorn worker');
  await expect(page.locator('.aura-study__limits')).toContainText('at-least-once');
  await expect(page.locator('.aura-study__limits')).toContainText('does not establish public deployment, an autonomous assistant, or outcomes for users.');
  await expect(page.locator('.aura-study__details')).not.toHaveAttribute('open', '');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
  const pinnedSourceLinks = page.locator(`.aura-study a[href^="https://github.com/Rakshak-D/AURA/blob/${auraSourceCommit}/"]`);
  expect(await pinnedSourceLinks.count()).toBeGreaterThan(0);
  for (const link of await pinnedSourceLinks.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener noreferrer/);
  }
});

test('AURA cover and overview links reach the overview and open technical evidence', async ({ page }) => {
  await page.goto('/work/aura');
  await page.locator('.aura-study__cover-links a[href="#at-a-glance"]').click();
  await expect(page).toHaveURL(/#at-a-glance$/);
  await expect(page.locator('.aura-study__overview')).toBeInViewport();

  await page.locator('.aura-study__overview-links a[href="#how-it-works"]').click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await expect(page.locator('#how-it-works')).toBeInViewport();

  await page.goto('/work/aura#technical-details');
  await expect(page.locator('.aura-study__details')).toHaveAttribute('open', '');
  await expect(page.locator('#technical-details')).toBeInViewport();
});

test('Sentinel remains reachable as secondary work and its Work return lands there', async ({ page }) => {
  await page.goto('/');
  const secondary = page.locator('#secondary-work');
  await expect(secondary).toBeVisible();
  await expect(secondary.getByRole('heading', { name: 'Sentinel' })).toBeVisible();
  await expect(secondary.getByRole('link', { name: 'Read the Sentinel case study' })).toHaveAttribute('href', '/work/sentinel');

  await page.goto('/work/sentinel');
  const workLink = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' });
  await expect(workLink).toHaveAttribute('href', '/#secondary-work');
  await workLink.click();
  await expect(page).toHaveURL(/\/#secondary-work$/);
  await expect(page.locator('#secondary-work')).toBeInViewport();
});

test('AURA and secondary Sentinel descriptions remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');

  await expect(page.locator('#work-aura')).toContainText('authenticated task');
  await expect(page.locator('#secondary-work')).toContainText('Sentinel');
  await expect(page.locator('#secondary-work').getByRole('link', { name: 'Read the Sentinel case study' })).toHaveAttribute('href', '/work/sentinel');

  await page.goto('/?project=sentinel#work-index');
  await expect(page).toHaveURL(/\?project=sentinel#work-index$/);
  await expect(page.locator('#secondary-work')).toContainText('Sentinel');
  await expect(page.locator('#secondary-work').getByRole('link', { name: 'Read the Sentinel case study' })).toHaveAttribute('href', '/work/sentinel');

  await page.goto('/work/aura');
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await expect(page.locator('.aura-study__overview')).toBeVisible();
  await page.locator('.aura-study__cover-links a[href="#at-a-glance"]').click();
  await expect(page).toHaveURL(/#at-a-glance$/);
  await page.locator('.aura-study__overview-links a[href="#how-it-works"]').click();
  await expect(page.locator('#how-it-works')).toBeInViewport();
  await page.goto('/work/aura#technical-details');
  await expect(page.locator('.aura-study__details')).toHaveAttribute('open', '');
  await context.close();
});

test('AURA Work entry and reading layout stay in bounds across review widths', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/#work-aura');
    const auraRow = page.locator('#work-aura');
    await expect(auraRow).toBeVisible();
    const bounds = await auraRow.boundingBox();
    expect(bounds).toBeTruthy();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1);
    const widths = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
    await expect(auraRow.getByRole('link', { name: 'Read case study' })).toBeVisible();
  }
});

test('the See the work action navigates through the index to the AURA case study', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /See the work/ }).click();
  await expect(page).toHaveURL(/#work-rag-pdf$/);
  const auraCaseStudy = page.locator('#work-aura').getByRole('link', { name: 'Read case study' });
  await auraCaseStudy.click();
  await expect(page).toHaveURL(/\/work\/aura$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#work-aura$/);
  await expect(page.locator('#work-aura')).toBeInViewport();
});
