import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const evidenceDirectory = path.join(process.cwd(), 'docs', 'portfolio', 'evidence', 'm1');
const viewports = [
  { label: 'desktop', width: 1440, height: 900 },
  { label: 'mobile', width: 390, height: 844 },
  { label: 'intermediate', width: 768, height: 1024 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const measurements = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(measurements.document, measurements.body)).toBeLessThanOrEqual(measurements.viewport);
}

async function waitForHydration(page: Page, proof: 'framebreak' | 'atlas') {
  await expect(page.locator('html')).toHaveAttribute(`data-${proof}-hydrated`, 'true');
}
function collectConsoleExceptions(page: Page) {
  const exceptions: string[] = [];
  page.on('pageerror', (error) => exceptions.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') exceptions.push(message.text());
  });
  return exceptions;
}

test('both proofs render at all requested viewport sizes without overflow or console errors', async ({ page }) => {
  const exceptions = collectConsoleExceptions(page);
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const route of ['/lab/framebreak', '/lab/atlas']) {
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.ok(), `${route} at ${viewport.label}`).toBeTruthy();
      await expect(page.locator('.site-rail')).toBeVisible();
      await expect(page.locator('.proof-caption')).toBeVisible();
      if (route === '/lab/atlas') await expect(page.getByText('Final-year B.E. AI/ML student')).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  }
  expect(exceptions).toEqual([]);
});

test('Framebreak opens a focused aperture preview and restores focus on close and Escape', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/framebreak');
  await waitForHydration(page, 'framebreak');
  await expect(page.getByRole('heading', { name: 'Rakshak D' })).toBeVisible();
  await expect(page.getByText('Final-year B.E. AI/ML student')).toBeVisible();

  const trigger = page.locator('.framebreak__trigger');
  await expect(page.locator('.framebreak__preview-head button')).toBeDisabled();
  await trigger.click();
  const preview = page.getByRole('region', { name: 'RAG-PDF' });
  await expect(preview).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(preview).toBeFocused();
  await page.getByRole('button', { name: 'Close RAG-PDF preview' }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(preview).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('Atlas supports desktop pointer panning and keyboard poster selection', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  const field = page.getByRole('region', { name: 'Spatial project poster field' });
  const posterField = page.locator('.atlas__poster-field');
  const initialTransform = await posterField.evaluate((element) => (element as HTMLElement).style.transform);
  const bounds = await field.boundingBox();
  expect(bounds).not.toBeNull();
  if (!bounds) return;

  await page.mouse.move(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.5 + 72, bounds.y + bounds.height * 0.5 + 34, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => posterField.evaluate((element) => (element as HTMLElement).style.transform)).not.toBe(initialTransform);
  await expect(page.locator('.atlas__preview')).toHaveAttribute('aria-hidden', 'true');

  const sentinelIndex = page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ });
  await sentinelIndex.focus();
  await page.keyboard.press('Enter');
  const preview = page.getByRole('region', { name: 'Sentinel' });
  await expect(preview).toBeVisible();
  await expect(preview).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.atlas__preview')).toHaveAttribute('aria-hidden', 'true');
  await expect(sentinelIndex).toBeFocused();
});

test('touch users can select Atlas posters without dragging', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  await expectNoHorizontalOverflow(page);
  const indexLink = page.locator('.atlas__index').getByRole('link', { name: /RAG-PDF/ });
  await indexLink.tap();
  await expect(page.getByRole('region', { name: 'RAG-PDF' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(indexLink).toBeFocused();
  await page.locator('.atlas__index').getByRole('link', { name: /SEO-Sensei/ }).tap();
  await expect(page.getByRole('region', { name: 'SEO-Sensei' })).toBeFocused();
  const transform = await page.locator('.atlas__poster-field').evaluate((element) => (element as HTMLElement).style.transform);
  expect(transform).toBe('translate3d(0px, 0px, 0px)');
  await page.keyboard.press('Escape');
  await page.locator('.atlas__poster--rag-pdf').tap();
  await expect(page.getByRole('region', { name: 'RAG-PDF' })).toBeFocused();
  await context.close();
});

test('Framebreak opens and closes through the mobile touch path', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/lab/framebreak');
  await waitForHydration(page, 'framebreak');
  const trigger = page.locator('.framebreak__trigger');
  await trigger.tap();
  await expect(page.getByRole('region', { name: 'RAG-PDF' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await context.close();
});
test('core proof content remains readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto('/lab/framebreak');
  await expect(page.getByRole('heading', { name: 'Rakshak D' })).toBeVisible();
  const cutLink = page.getByRole('link', { name: /Open the cut to inspect RAG-PDF/ });
  await cutLink.click();
  await expect(page).toHaveURL(/#rag-pdf-detail$/);
  await expect(page.getByRole('heading', { name: 'RAG-PDF' })).toBeVisible();

  await page.goto('/lab/atlas');
  await expect(page.getByRole('heading', { name: /Work, in orbit/ })).toBeVisible();
  const atlasIndexLink = page.locator('.atlas__index').getByRole('link', { name: /RAG-PDF/ });
  await atlasIndexLink.click();
  await expect(page).toHaveURL(/#project-rag-pdf$/);
  await expect(page.getByRole('heading', { name: 'RAG-PDF' })).toBeVisible();
  await context.close();
});

test('reduced-motion preference removes large transitions while interactions still work', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto('/lab/framebreak');
  await waitForHydration(page, 'framebreak');
  await page.locator('.framebreak__trigger').click();
  await expect(page.getByRole('region', { name: 'RAG-PDF' })).toBeFocused();
  const framebreakTransition = await page.locator('.framebreak__aperture').evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(framebreakTransition).toBe('0s');

  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  await page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ }).click();
  await expect(page.getByRole('region', { name: 'Sentinel' })).toBeFocused();
  const atlasTransition = await page.locator('.atlas__poster--sentinel').evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(atlasTransition).toBe('0s');
  await expectNoHorizontalOverflow(page);
});

test('captures initial, focused, mobile and reduced-motion review evidence', async ({ page }) => {
  await mkdir(evidenceDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/framebreak');
  await waitForHydration(page, 'framebreak');
  await page.screenshot({ path: path.join(evidenceDirectory, 'framebreak-desktop-initial.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/lab/framebreak');
  await page.screenshot({ path: path.join(evidenceDirectory, 'framebreak-mobile-initial.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/framebreak');
  await waitForHydration(page, 'framebreak');
  await page.locator('.framebreak__trigger').click();
  await expect(page.getByRole('region', { name: 'RAG-PDF' })).toBeFocused();
  await page.waitForTimeout(720);
  await page.screenshot({ path: path.join(evidenceDirectory, 'framebreak-focused-desktop.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/lab/framebreak');
  await page.locator('.framebreak__trigger').click();
  await page.screenshot({ path: path.join(evidenceDirectory, 'framebreak-reduced-motion.png') });

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  await page.screenshot({ path: path.join(evidenceDirectory, 'atlas-desktop-initial.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/lab/atlas');
  await page.screenshot({ path: path.join(evidenceDirectory, 'atlas-mobile-initial.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  await page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ }).click();
  await expect(page.getByRole('region', { name: 'Sentinel' })).toBeFocused();
  await page.waitForTimeout(560);
  await page.screenshot({ path: path.join(evidenceDirectory, 'atlas-focused-desktop.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  await page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ }).click();
  await page.screenshot({ path: path.join(evidenceDirectory, 'atlas-reduced-motion.png') });
});
