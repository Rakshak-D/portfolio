import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const featuredOrder = ['rag-pdf', 'seo-sensei', 'aura'];
const auraSourceCommit = 'b3e46b8f3f24b67919a396d4b93517fd5dec46b8';

test('Work features exactly RAG-PDF, SEO-Sensei, and AURA in the approved order', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();

  const posters = page.locator('.portfolio__art-field > .portfolio__poster');
  await expect(posters).toHaveCount(3);
  await expect.poll(() => posters.evaluateAll((items) => items.map((item) => item.classList[1]?.replace('portfolio__poster--', '')))).toEqual(featuredOrder);
  await expect(page.locator('.portfolio__work-index ol li')).toHaveCount(3);
  await expect(page.locator('.portfolio__poster--sentinel')).toHaveCount(0);
});

test('AURA is keyboard-selectable and Escape restores its index focus', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  const aura = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
  await aura.focus();
  await page.keyboard.press('Enter');

  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.getByRole('heading', { level: 2, name: 'AURA' })).toBeVisible();
  await expect(page.locator('.portfolio__poster--aura')).toHaveAttribute('data-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(aura).toBeFocused();
});

test('AURA can be selected and returned by touch at mobile and narrow widths', async ({ browser }) => {
  for (const width of [390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/');
    await page.locator('.portfolio__poster--rag-pdf').tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');

    const aura = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
    await aura.tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
    await expect(page.getByRole('heading', { level: 2, name: 'AURA' })).toBeVisible();
    await expect(page.locator('.portfolio__poster--aura')).toHaveAttribute('data-current', 'true');

    await page.getByRole('button', { name: /Back to Work/ }).tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(aura).toBeFocused();
    await expect(aura).toBeInViewport();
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
  await expect(page.locator('.aura-study__limits')).toContainText(/not an autonomous assistant/i);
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

  await page.locator('.aura-study__overview-links a[href="#technical-details"]').click();
  await expect(page.locator('.aura-study__details')).toHaveAttribute('open', '');
  await expect(page.locator('#technical-details')).toBeInViewport();
});

test('Sentinel remains reachable as secondary work and its Work return lands there', async ({ page }) => {
  await page.goto('/');
  const secondary = page.locator('#secondary-work');
  await expect(secondary).toBeVisible();
  await expect(secondary.getByRole('heading', { name: /Other engineering work/ })).toBeVisible();
  await expect(secondary.getByRole('link', { name: /Sentinel.*case study/i })).toHaveAttribute('href', '/work/sentinel');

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

  await expect(page.locator('.portfolio__static #project-aura')).toContainText('authenticated task');
  await expect(page.locator('.portfolio__static-secondary')).toContainText('Sentinel');
  await expect(page.locator('.portfolio__static-secondary').getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/sentinel');

  await page.goto('/?project=sentinel#work-index');
  await expect(page.locator('.portfolio__static-secondary')).toContainText('Sentinel');
  await expect(page.locator('.portfolio__static-secondary').getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/sentinel');

  await page.goto('/work/aura');
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await expect(page.locator('.aura-study__overview')).toBeVisible();
  await page.locator('.aura-study__cover-links a[href="#at-a-glance"]').click();
  await expect(page).toHaveURL(/#at-a-glance$/);
  await page.locator('.aura-study__overview-links a[href="#technical-details"]').click();
  await expect(page.locator('.aura-study__details')).toHaveAttribute('open', '');
  await context.close();
});

test('AURA poster and reading layout stay in bounds across review widths', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
    const auraPoster = page.locator('.portfolio__poster--aura');
    await expect(auraPoster).toBeVisible();
    await auraPoster.focus();
    const bounds = await auraPoster.boundingBox();
    expect(bounds).toBeTruthy();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1);
    const widths = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  }
});

test('captures the AURA project journey and responsive reading evidence', async ({ browser }, testInfo) => {
  const evidenceDirectory = testInfo.outputPath('m8h-b-evidence');
  const videoDirectory = path.join(evidenceDirectory, 'video');
  const evidenceFile = (name: string) => path.join(evidenceDirectory, name);
  await mkdir(videoDirectory, { recursive: true });
  const journeyContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: videoDirectory, size: { width: 1440, height: 900 } },
  });
  const journey = await journeyContext.newPage();
  const journeyVideo = journey.video();
  await journey.goto('/');
  await journey.locator('.portfolio__poster--rag-pdf').click();
  await expect(journey.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(journey.locator('.portfolio-home')).not.toHaveAttribute('data-handoff', 'active');
  await journey.waitForFunction(() => [...document.querySelectorAll('.poster-plate')].every((plate) => (
    plate.getAnimations().filter((animation) => animation instanceof CSSAnimation && animation.animationName === 'atlas-ink-registration')
      .every((animation) => animation.playState === 'finished')
  )));
  await journey.locator('.portfolio__work-index a[href="#project-aura"]').click();
  await expect(journey.getByRole('region', { name: 'AURA project introduction' })).toBeVisible();
  await journey.waitForFunction(() => [...document.querySelectorAll('.portfolio__scene')].flatMap((scene) => scene.getAnimations({ subtree: true }))
    .every((animation) => animation.playState === 'finished'));
  await journey.screenshot({ path: evidenceFile('desktop-work-aura-selected-1440x900.png') });
  await journey.locator('.portfolio__project-introduction a[href="/work/aura"]').click();
  await expect(journey).toHaveURL(/\/work\/aura$/);
  await expect(journey.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await journey.screenshot({ path: evidenceFile('desktop-aura-arrival-1440x900.png') });
  await journey.screenshot({ path: evidenceFile('desktop-aura-full-1440x900.png'), fullPage: true });
  await journey.locator('.aura-study__overview-links a[href="#technical-details"]').click();
  await expect(journey.locator('.aura-study__details')).toHaveAttribute('open', '');
  await journey.locator('.aura-study__map').evaluate((element) => {
    window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 88);
  });
  await journey.screenshot({ path: evidenceFile('desktop-aura-architecture-1440x900.png') });
  await journey.setViewportSize({ width: 768, height: 1024 });
  await journey.goto('/work/aura');
  await journey.screenshot({ path: evidenceFile('tablet-aura-arrival-768x1024.png') });
  await journeyContext.close();
  if (journeyVideo) await journeyVideo.saveAs(evidenceFile('identity-to-aura-case-study-1440x900.webm'));

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto('/work/aura');
  await mobile.screenshot({ path: evidenceFile('mobile-aura-arrival-390x844.png') });
  await mobile.setViewportSize({ width: 320, height: 844 });
  await mobile.screenshot({ path: evidenceFile('narrow-aura-arrival-320x844.png') });
  const mobileWidths = await mobile.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(mobileWidths.document).toBeLessThanOrEqual(mobileWidths.viewport);
  await mobile.goto('/work/aura');
  await mobile.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await mobile.screenshot({ path: evidenceFile('aura-320x844-root-200.png') });
  const enlargedWidths = await mobile.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(enlargedWidths.document).toBeLessThanOrEqual(enlargedWidths.viewport);
  await mobile.goto('/');
  await mobile.locator('#secondary-work').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await mobile.screenshot({ path: evidenceFile('mobile-sentinel-secondary-320x844.png') });
  await mobile.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await mobile.locator('#secondary-work').evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await mobile.screenshot({ path: evidenceFile('mobile-sentinel-secondary-320x844-root-200.png') });

  const reduced = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const reducedPage = await reduced.newPage();
  await reducedPage.goto('/');
  await reducedPage.locator('.portfolio__poster--rag-pdf').click();
  await expect(reducedPage.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(reducedPage.locator('.portfolio__poster--aura')).toBeVisible();
  await reducedPage.screenshot({ path: evidenceFile('reduced-motion-work-390x844.png') });
  await reduced.close();
});
