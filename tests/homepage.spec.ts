import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const evidenceDirectory = path.join(process.cwd(), 'docs', 'portfolio', 'evidence', 'm3a');
const reviewViewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '320x844', width: 320, height: 844 },
] as const;

async function waitForHydration(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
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

test('homepage identity, content, navigation, and SEO shell are truthful at all review sizes', async ({ page }) => {
  const errors = collectBrowserErrors(page);

  for (const viewport of reviewViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto('/');
    expect(response?.ok()).toBeTruthy();
    await waitForHydration(page);

    await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
    await expect(page.locator('.portfolio__descriptor')).toBeVisible();
    const initialBounds = await page.locator('.portfolio__initial').boundingBox();
    const apertureBounds = await page.locator('.portfolio__poster--rag-pdf').boundingBox();
    expect(initialBounds && apertureBounds).toBeTruthy();
    expect(initialBounds!.width).toBeGreaterThanOrEqual(viewport.width <= 370 ? 28 : viewport.width <= 390 ? 26 : 48);
    expect(apertureBounds!.width).toBeGreaterThanOrEqual(viewport.width <= 390 ? 118 : 180);
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' })).toHaveAttribute('href', '#work');
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about');
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
    await expect(page.getByRole('link', { name: 'GitHub profile' })).toHaveAttribute('href', 'https://github.com/Rakshak-D');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await expect(page).toHaveTitle('Rakshak D — AI/ML student');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Personal portfolio of Rakshak D, a final-year B.E. AI/ML student interested in retrieval systems, language models, and agents.',
    );
    await expect(page.getByText(/Framebreak|Kinetic Atlas|design-only visual study|M3A|M2C/i)).toHaveCount(0);
    for (const title of ['RAG-PDF', 'Sentinel', 'SEO-Sensei']) {
      await expect(page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(title) })).toBeVisible();
    }
    await expectNoHorizontalOverflow(page);
  }

  expect(errors).toEqual([]);
});

test('featured artwork releases into the Work field and project selection focuses matching artwork', async ({ page }) => {
  const errors = collectBrowserErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);

  const scene = page.locator('.portfolio__scene');
  const aperture = page.locator('.portfolio__poster--rag-pdf');
  const apertureSvg = aperture.locator('svg');
  await expect(apertureSvg).toHaveCount(1);
  await expect(aperture).toHaveAttribute('aria-label', 'Explore Work through the RAG-PDF artwork');
  await aperture.click();
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(aperture).toBeFocused();
  await expect(page.locator('.portfolio__poster--sentinel')).toHaveCSS('opacity', '1');
  await expect(page.locator('.portfolio__poster--seo-sensei')).toHaveCSS('opacity', '1');
  await expect(apertureSvg).toHaveCount(1);
  await expectNoHorizontalOverflow(page);

  const sentinelIndex = page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ });
  await sentinelIndex.click();
  const focusRegion = page.getByRole('region', { name: 'Sentinel' });
  await expect(scene).toHaveAttribute('data-state', 'project');
  await expect(focusRegion).toBeFocused();
  await expect(page.getByRole('heading', { level: 2, name: 'Sentinel' })).toBeVisible();
  await expect(page.locator('.portfolio__poster--sentinel svg')).toHaveCount(1);
  await expect(page.getByText(/design-only visual study/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(sentinelIndex).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  expect(errors).toEqual([]);
});

test('homepage controls work with keyboard and touch without dragging', async ({ browser }) => {
  for (const width of [390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/');
    await waitForHydration(page);
    const aperture = page.locator('.portfolio__poster--rag-pdf');
    const focusStyle = await aperture.evaluate((element) => {
      (element as HTMLElement).focus();
      return { outline: getComputedStyle(element).outlineWidth, filter: getComputedStyle(element).filter };
    });
    expect(focusStyle.outline !== '0px' || focusStyle.filter.includes('drop-shadow')).toBe(true);
    await page.keyboard.press('Enter');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await page.keyboard.press('Escape');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
    await expect(aperture).toBeFocused();

    expect((await aperture.boundingBox())?.width).toBeGreaterThanOrEqual(118);
    await aperture.tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    const seoIndex = page.locator('.portfolio__work-index').getByRole('link', { name: /SEO-Sensei/ });
    expect((await seoIndex.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    await seoIndex.tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
    await expect(page.getByRole('heading', { level: 2, name: 'SEO-Sensei' })).toBeVisible();
    await page.getByRole('button', { name: /Back to Work/ }).tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(seoIndex).toBeFocused();
    await expectNoHorizontalOverflow(page);
    await context.close();
  }
});

test('homepage remains navigable without JavaScript and retains the launch indexing gate', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
  await expect(page.locator('.portfolio__descriptor')).toBeVisible();
  await expect(page.locator('.portfolio__static').getByRole('heading', { name: 'RAG-PDF' })).toBeVisible();
  await expect(page.locator('.portfolio__static').getByRole('heading', { name: 'Sentinel' })).toBeVisible();
  await expect(page.locator('.portfolio__static').getByRole('heading', { name: 'SEO-Sensei' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible();
  await page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ }).click();
  await expect(page).toHaveURL(/#project-sentinel$/);
  await expect(page.locator('#project-sentinel').getByRole('heading', { name: 'Sentinel' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
  await expectNoHorizontalOverflow(page);
  await context.close();
});

test('reduced motion removes the release transition while preserving project navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForHydration(page);
  const aperture = page.locator('.portfolio__poster--rag-pdf');
  await expect(aperture).toHaveCSS('transition-duration', '0s');
  await aperture.click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expectNoHorizontalOverflow(page);
});

test('captures homepage arrival, Work, focused, and reduced-motion states at each review size', async ({ page }) => {
  const errors = collectBrowserErrors(page);
  await mkdir(evidenceDirectory, { recursive: true });
  for (const viewport of reviewViewports) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await waitForHydration(page);
    await page.screenshot({ path: path.join(evidenceDirectory, `homepage-${viewport.label}-arrival.png`) });

    await page.locator('.portfolio__poster--rag-pdf').click();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await page.waitForTimeout(850);
    await page.screenshot({ path: path.join(evidenceDirectory, `homepage-${viewport.label}-work.png`) });

    const sentinel = page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ });
    await sentinel.click();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
    await page.waitForTimeout(500);
    const stageBounds = await page.locator('.portfolio__scene').boundingBox();
    const nameBounds = await page.locator('.portfolio__name').boundingBox();
    const selectedBounds = await page.locator('.portfolio__poster--sentinel').boundingBox();
    const bandBounds = await page.locator('.portfolio__focus-band').boundingBox();
    const titleBounds = await page.locator('#portfolio-focus-title').boundingBox();
    const backBounds = await page.getByRole('button', { name: /Back to Work/ }).boundingBox();
    expect(stageBounds && nameBounds && selectedBounds && bandBounds && titleBounds && backBounds).toBeTruthy();
    expect(nameBounds!.y + nameBounds!.height).toBeLessThanOrEqual(selectedBounds!.y);
    expect(titleBounds!.x).toBeGreaterThanOrEqual(bandBounds!.x + 5);
    expect(titleBounds!.x + titleBounds!.width).toBeLessThanOrEqual(bandBounds!.x + bandBounds!.width - 5);
    expect(backBounds!.x).toBeGreaterThanOrEqual(bandBounds!.x);
    expect(backBounds!.x + backBounds!.width).toBeLessThanOrEqual(bandBounds!.x + bandBounds!.width);
    expect(backBounds!.y + backBounds!.height).toBeLessThanOrEqual(stageBounds!.y + stageBounds!.height);
    await page.screenshot({ path: path.join(evidenceDirectory, `homepage-${viewport.label}-focus.png`) });
    await expectNoHorizontalOverflow(page);
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const viewport of reviewViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await waitForHydration(page);
    await page.locator('.portfolio__poster--rag-pdf').click();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await page.screenshot({ path: path.join(evidenceDirectory, `homepage-${viewport.label}-work-reduced-motion.png`) });
    await expectNoHorizontalOverflow(page);
  }
  expect(errors).toEqual([]);
});

test('captures actual identity-to-Work transition frames', async ({ page }) => {
  await mkdir(evidenceDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  for (const [index, delay] of [40, 100, 140, 180, 220].entries()) {
    await page.waitForTimeout(delay);
    await page.screenshot({ path: path.join(evidenceDirectory, `homepage-release-${String(index + 1).padStart(2, '0')}.png`) });
  }
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
});
