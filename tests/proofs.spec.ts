import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const evidenceDirectory = path.join(process.cwd(), 'test-results', 'existing-proof-visual-checks');
const bridgeEvidenceDirectory = path.join(process.cwd(), 'test-results', 'm1c-visual-checks');
const unifiedEvidenceDirectory = path.join(process.cwd(), 'docs', 'portfolio', 'evidence', 'm2c');
const viewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '390x844', width: 390, height: 844 },
  { label: '768x1024', width: 768, height: 1024 },
] as const;
const unifiedViewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '320x844', width: 320, height: 844 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const measurements = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(measurements.document, measurements.body)).toBeLessThanOrEqual(measurements.viewport);
}

async function waitForHydration(page: Page, proof: 'framebreak' | 'atlas' | 'bridge' | 'unified') {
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

test('both proofs remain readable and fit all requested viewports in initial and focused states', async ({ page }) => {
  const exceptions = collectConsoleExceptions(page);
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const route of ['/lab/framebreak', '/lab/atlas']) {
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.ok(), `${route} at ${viewport.label}`).toBeTruthy();
      await expect(page.locator('.site-rail')).toBeVisible();
      await expect(page.locator('.proof-caption')).toBeVisible();
      await expect(page.getByText('Final-year B.E. AI/ML student')).toBeVisible();
      await expectNoHorizontalOverflow(page);

      if (route === '/lab/framebreak') {
        const trigger = page.locator('.framebreak__trigger');
        await trigger.click();
        await expect(page.getByRole('region', { name: 'RAG-PDF' })).toBeFocused();
        if (viewport.width === 390) {
          await page.waitForTimeout(800);
          await expect(trigger).not.toBeVisible();
          await expect(page.locator('.framebreak__artwork')).toHaveCSS('object-fit', 'contain');
          const canvas = await page.locator('.framebreak__canvas').boundingBox();
          const preview = await page.getByRole('region', { name: 'RAG-PDF' }).boundingBox();
          const previewCopy = await page.locator('.framebreak__preview-copy').boundingBox();
          expect(canvas && preview && previewCopy).toBeTruthy();
          expect(preview!.y + preview!.height).toBeLessThanOrEqual(canvas!.y + canvas!.height - 6);
          expect(previewCopy!.y + previewCopy!.height).toBeLessThanOrEqual(preview!.y + preview!.height - 6);
        }
        await expectNoHorizontalOverflow(page);
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
      } else {
        if (viewport.width === 1440 || viewport.width === 768) {
          const emptyPreview = await page.locator('.atlas__preview').boundingBox();
          expect(emptyPreview?.height).toBeLessThan(120);
        }
        const sentinelIndex = page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ });
        await sentinelIndex.click();
        const preview = page.getByRole('region', { name: 'Sentinel' });
        await expect(preview).toBeFocused();
        await expect(preview).toHaveAttribute('data-project', 'sentinel');
        await expect(page.locator('.atlas__poster--sentinel')).toHaveAttribute('data-selected', 'true');
        await expect(sentinelIndex).toHaveAttribute('aria-current', 'true');
        await expectNoHorizontalOverflow(page);
        await page.keyboard.press('Escape');
        await expect(sentinelIndex).toBeFocused();
      }
    }
  }
  expect(exceptions).toEqual([]);
});

test('Framebreak aperture opens, closes, and restores keyboard focus', async ({ page }) => {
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

test('Atlas supports bounded pointer panning and keyboard poster selection', async ({ page }) => {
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
  const pan = await posterField.evaluate((element) => (element as HTMLElement).style.transform);
  const [panX, panY] = pan.match(/-?\d+(?:\.\d+)?/g)!.slice(0, 2).map(Number);
  expect(Math.abs(panX)).toBeLessThanOrEqual(145);
  expect(Math.abs(panY)).toBeLessThanOrEqual(80);
  await expect(page.locator('.atlas__preview')).toHaveAttribute('aria-hidden', 'true');

  const ragPoster = page.locator('.atlas__poster--rag-pdf');
  await ragPoster.click();
  const ragPreview = page.getByRole('region', { name: 'RAG-PDF' });
  await expect(ragPreview).toHaveAttribute('data-project', 'rag-pdf');
  await expect(ragPreview).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(ragPoster).toBeFocused();

  const sentinelIndex = page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ });
  await sentinelIndex.focus();
  await page.keyboard.press('Enter');
  const preview = page.getByRole('region', { name: 'Sentinel' });
  await expect(preview).toBeVisible();
  await expect(preview).toBeFocused();
  await expect(preview).toHaveAttribute('data-project', 'sentinel');
  await expect(page.locator('.atlas__poster--sentinel')).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.atlas__preview')).toHaveAttribute('aria-hidden', 'true');
  await expect(sentinelIndex).toBeFocused();
});

test('touch users can select Atlas posters and the permanent index without dragging', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  await expectNoHorizontalOverflow(page);
  const indexLink = page.locator('.atlas__index').getByRole('link', { name: /RAG-PDF/ });
  const indexBounds = await indexLink.boundingBox();
  expect(indexBounds?.height).toBeGreaterThanOrEqual(48);
  await indexLink.tap();
  const ragPreview = page.getByRole('region', { name: 'RAG-PDF' });
  await expect(ragPreview).toBeFocused();
  await expect(ragPreview).toHaveAttribute('data-project', 'rag-pdf');
  await expect(page.locator('.atlas__poster--rag-pdf')).toHaveAttribute('data-selected', 'true');
  await page.keyboard.press('Escape');
  await expect(indexLink).toBeFocused();
  await page.locator('.atlas__index').getByRole('link', { name: /SEO-Sensei/ }).tap();
  await expect(page.getByRole('region', { name: 'SEO-Sensei' })).toBeFocused();
  const transform = await page.locator('.atlas__poster-field').evaluate((element) => (element as HTMLElement).style.transform);
  expect(transform).toBe('translate3d(0px, 0px, 0px)');
  await page.keyboard.press('Escape');
  await page.locator('.atlas__poster--rag-pdf').tap();
  await expect(ragPreview).toBeFocused();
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

test('core proof content and index links remain readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto('/lab/framebreak');
  await expect(page.getByRole('heading', { name: 'Rakshak D' })).toBeVisible();
  const cutLink = page.getByRole('link', { name: /Open RAG-PDF/ });
  await cutLink.click();
  await expect(page).toHaveURL(/#rag-pdf-detail$/);
  await expect(page.getByRole('heading', { name: 'RAG-PDF' })).toBeVisible();

  await page.goto('/lab/atlas');
  await expect(page.getByRole('heading', { name: /Titles, in orbit/ })).toBeVisible();
  const atlasIndexLink = page.locator('.atlas__index').getByRole('link', { name: /RAG-PDF/ });
  await atlasIndexLink.click();
  await expect(page).toHaveURL(/#project-rag-pdf$/);
  await expect(page.getByRole('heading', { name: 'RAG-PDF' })).toBeVisible();
  await context.close();
});

test('reduced motion removes large transitions while project selection still works', async ({ page }) => {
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

test('Bridge carries the aperture poster into the field and restores focus through Escape', async ({ page }) => {
  const exceptions = collectConsoleExceptions(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/bridge');
  await waitForHydration(page, 'bridge');
  await expect(page.getByRole('heading', { name: 'Rakshak D' })).toBeVisible();
  await expect(page.getByText('Final-year B.E. AI/ML student')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Project index' })).toBeVisible();
  await expectNoHorizontalOverflow(page);

  const aperture = page.locator('.bridge__poster--rag-pdf');
  const artwork = aperture.locator('svg');
  const apertureBounds = await aperture.boundingBox();
  expect(apertureBounds).not.toBeNull();
  await aperture.click();
  await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'field');
  await expect(page.getByRole('region', { name: 'Spatial project field' })).toBeFocused();
  await page.waitForTimeout(760);
  const fieldBounds = await aperture.boundingBox();
  expect(fieldBounds).not.toBeNull();
  expect(fieldBounds!.x).toBeLessThan(apertureBounds!.x);
  expect(fieldBounds!.width).toBeGreaterThan(apertureBounds!.width * 1.8);
  await expect(artwork).toBeVisible();

  const scene = page.locator('.bridge__scene');
  const sceneBounds = await scene.boundingBox();
  expect(sceneBounds).not.toBeNull();
  await page.mouse.move(sceneBounds!.x + sceneBounds!.width * .96, sceneBounds!.y + sceneBounds!.height * .5);
  await page.mouse.down();
  await page.mouse.move(sceneBounds!.x + sceneBounds!.width * .96 + 74, sceneBounds!.y + sceneBounds!.height * .5 + 35, { steps: 6 });
  await page.mouse.up();
  const pan = await page.locator('.bridge__poster-field').evaluate((element) => (element as HTMLElement).style.transform);
  const translation = pan.match(/^translate3d\((-?\d+(?:\.\d+)?)px,\s*(-?\d+(?:\.\d+)?)px,/);
  expect(translation).not.toBeNull();
  const panX = Number(translation![1]);
  const panY = Number(translation![2]);
  expect(Math.abs(panX)).toBeLessThanOrEqual(110);
  expect(Math.abs(panY)).toBeLessThanOrEqual(55);

  const sentinel = page.locator('.bridge__index').getByRole('link', { name: 'Sentinel' });
  await sentinel.click();
  const preview = page.getByRole('region', { name: 'Sentinel' });
  await expect(preview).toBeFocused();
  await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'focus');
  await expect(page.locator('.bridge__poster--sentinel')).toHaveAttribute('data-selected', 'true');
  await expect(preview.getByText('Design-only visual study. Project facts and evidence remain unverified.')).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.keyboard.press('Escape');
  await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'field');
  await expect(sentinel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  expect(exceptions).toEqual([]);
});

test('Bridge aperture and project index are keyboard operable with visible focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/bridge');
  await waitForHydration(page, 'bridge');

  const aperture = page.locator('.bridge__poster--rag-pdf');
  await aperture.focus();
  const focusOutline = await aperture.evaluate((element) => getComputedStyle(element).outlineWidth);
  expect(focusOutline).not.toBe('0px');
  await page.keyboard.press('Enter');
  await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'field');

  const sentinel = page.locator('.bridge__index').getByRole('link', { name: 'Sentinel' });
  await sentinel.focus();
  await page.keyboard.press('Enter');
  const preview = page.getByRole('region', { name: 'Sentinel' });
  await expect(preview).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sentinel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(aperture).toBeFocused();
});

test('Bridge touch users can enter through the aperture and select from the project index', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/lab/bridge');
  await waitForHydration(page, 'bridge');
  await expectNoHorizontalOverflow(page);
  const aperture = page.locator('.bridge__poster--rag-pdf');
  expect((await aperture.boundingBox())?.width).toBeGreaterThanOrEqual(48);
  await aperture.tap();
  await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'field');
  const sentinel = page.locator('.bridge__index').getByRole('link', { name: 'Sentinel' });
  await sentinel.tap();
  await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'focus');
  const preview = page.getByRole('region', { name: 'Sentinel' });
  await expect(preview).toBeFocused();
  await expectNoHorizontalOverflow(page);
  await page.keyboard.press('Escape');
  await expect(sentinel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(aperture).toBeFocused();
  await context.close();
});

test('Bridge project index and design-only titles remain navigable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/lab/bridge');
  await expect(page.getByRole('heading', { name: 'Rakshak D' })).toBeVisible();
  const sentinel = page.locator('.bridge__index').getByRole('link', { name: 'Sentinel' });
  await sentinel.click();
  await expect(page).toHaveURL(/#bridge-static-project-sentinel$/);
  await expect(page.locator('#bridge-static-project-sentinel').getByRole('heading', { name: 'Sentinel' })).toBeVisible();
  await expect(page.getByText('Design-only visual study. Project facts and evidence remain unverified.').last()).toBeVisible();
  await context.close();
});

test('captures Bridge identity, field, focus, and reduced-motion states at all review sizes', async ({ page }) => {
  const exceptions = collectConsoleExceptions(page);
  await mkdir(bridgeEvidenceDirectory, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/lab/bridge');
    await waitForHydration(page, 'bridge');
    await expectNoHorizontalOverflow(page);
    if (viewport.width === 390) {
      const apertureBounds = await page.locator('.bridge__poster--rag-pdf').boundingBox();
      const descriptorBounds = await page.locator('.bridge__descriptor').boundingBox();
      const instructionBounds = await page.locator('.bridge__instruction').boundingBox();
      expect(apertureBounds && descriptorBounds && instructionBounds).toBeTruthy();
      expect(apertureBounds!.y + apertureBounds!.height).toBeLessThan(descriptorBounds!.y);
      expect(descriptorBounds!.y + descriptorBounds!.height).toBeLessThan(instructionBounds!.y);
    }
    await page.screenshot({ path: path.join(bridgeEvidenceDirectory, `bridge-${viewport.label}-identity.png`) });

    await page.locator('.bridge__poster--rag-pdf').click();
    await expect(page.locator('.bridge__layout')).toHaveAttribute('data-state', 'field');
    await page.waitForTimeout(760);
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(bridgeEvidenceDirectory, `bridge-${viewport.label}-field.png`) });

    await page.locator('.bridge__index').getByRole('link', { name: 'Sentinel' }).click();
    await expect(page.getByRole('region', { name: 'Sentinel' })).toBeFocused();
    await page.waitForTimeout(760);
    await expectNoHorizontalOverflow(page);
    if (viewport.width === 390) {
      const sceneBounds = await page.locator('.bridge__scene').boundingBox();
      const previewBounds = await page.locator('.bridge__preview').boundingBox();
      expect(sceneBounds && previewBounds).toBeTruthy();
      expect(previewBounds!.y + previewBounds!.height).toBeLessThanOrEqual(sceneBounds!.y + sceneBounds!.height - 6);
      expect(previewBounds!.y + previewBounds!.height).toBeLessThanOrEqual(viewport.height);
    }
    await page.screenshot({ path: path.join(bridgeEvidenceDirectory, `bridge-${viewport.label}-focus.png`) });
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/lab/bridge');
    await waitForHydration(page, 'bridge');
    await page.locator('.bridge__poster--rag-pdf').click();
    const apertureTransition = await page.locator('.bridge__poster--rag-pdf').evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(apertureTransition).toBe('0s');
    await page.locator('.bridge__index').getByRole('link', { name: 'Sentinel' }).click();
    await expect(page.getByRole('region', { name: 'Sentinel' })).toBeFocused();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(bridgeEvidenceDirectory, `bridge-${viewport.label}-reduced-motion.png`) });
  }
  expect(exceptions).toEqual([]);
});

test('captures browser frames during the Bridge identity-to-field transition', async ({ page }) => {
  await mkdir(bridgeEvidenceDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/bridge');
  await waitForHydration(page, 'bridge');
  await page.locator('.bridge__poster--rag-pdf').click();
  for (const [index, delay] of [30, 90, 100, 140].entries()) {
    await page.waitForTimeout(delay);
    await page.screenshot({ path: path.join(bridgeEvidenceDirectory, `bridge-transition-${String(index + 1).padStart(2, '0')}.png`) });
  }
});

test('Unified art direction keeps identity, index, and fonts available at each review size', async ({ page }) => {
  const exceptions = collectConsoleExceptions(page);
  for (const viewport of unifiedViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto('/lab/unified');
    expect(response?.ok()).toBeTruthy();
    await waitForHydration(page, 'unified');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expect(page.getByRole('heading', { name: 'Rakshak D' })).toBeVisible();
    await expect(page.getByText('Final-year B.E. AI/ML student')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Project index' })).toBeVisible();
    for (const title of ['RAG-PDF', 'Sentinel', 'SEO-Sensei']) {
      await expect(page.locator('.unified__index').getByRole('link', { name: new RegExp(title) })).toBeVisible();
    }
    const nameWord = await page.locator('.unified__name-word').boundingBox();
    const initial = page.locator('.unified__name-initial');
    const initialBounds = await initial.boundingBox();
    const aperture = page.locator('.unified__poster--rag-pdf');
    const apertureBounds = await aperture.boundingBox();
    const stage = await page.locator('.unified__stage').boundingBox();
    const descriptor = await page.locator('.unified__descriptor').boundingBox();
    expect(nameWord && initialBounds && apertureBounds && stage && descriptor).toBeTruthy();
    expect(initialBounds!.x).toBeGreaterThan(nameWord!.x + nameWord!.width);
    expect(await initial.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(255, 112, 103)');
    expect(initialBounds!.width).toBeGreaterThanOrEqual(viewport.width <= 390 ? 28 : 52);
    expect(apertureBounds!.width).toBeGreaterThanOrEqual(viewport.width <= 390 ? 110 : viewport.width < 900 ? 185 : 170);
    expect(apertureBounds!.height).toBeGreaterThanOrEqual(viewport.width <= 390 ? 145 : 200);
    const letterAndArtOverlap = initialBounds!.x < apertureBounds!.x + apertureBounds!.width
      && initialBounds!.x + initialBounds!.width > apertureBounds!.x
      && initialBounds!.y < apertureBounds!.y + apertureBounds!.height
      && initialBounds!.y + initialBounds!.height > apertureBounds!.y;
    expect(letterAndArtOverlap).toBe(false);
    expect(apertureBounds!.x + apertureBounds!.width).toBeLessThanOrEqual(stage!.x + stage!.width);
    expect(descriptor!.y + descriptor!.height).toBeLessThanOrEqual(stage!.y + stage!.height);
    await expect(aperture).toBeVisible();
    await expect(page.locator('.unified__aperture-cue')).toHaveText('Explore ↗');
    if (viewport.width === 320) {
      const seoLabel = page.locator('.unified__index').getByRole('link', { name: /SEO-Sensei/ }).locator('span').nth(1);
      expect((await seoLabel.boundingBox())?.height).toBeLessThanOrEqual(24);
    }
    await expectNoHorizontalOverflow(page);
  }
  const fontState = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      display: document.fonts.check('800 120px "Bricolage Grotesque"'),
      editorial: document.fonts.check('italic 600 24px Fraunces'),
      reading: document.fonts.check('400 16px "IBM Plex Sans"'),
    };
  });
  expect(fontState).toEqual({ display: true, editorial: true, reading: true });
  expect(exceptions).toEqual([]);
});

test('Unified collection supports pointer exploration, focus, and rapid Escape reversal', async ({ page }) => {
  const exceptions = collectConsoleExceptions(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/unified');
  await waitForHydration(page, 'unified');
  const aperture = page.locator('.unified__poster--rag-pdf');
  const initialBounds = await aperture.boundingBox();
  expect(initialBounds).not.toBeNull();
  await aperture.click();
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');
  await expect(aperture).toBeFocused();

  const stage = page.locator('.unified__stage');
  const stageBounds = await stage.boundingBox();
  expect(stageBounds).not.toBeNull();
  await page.mouse.move(stageBounds!.x + stageBounds!.width * .94, stageBounds!.y + stageBounds!.height * .5);
  await page.mouse.down();
  await page.mouse.move(stageBounds!.x + stageBounds!.width * .94 + 92, stageBounds!.y + stageBounds!.height * .5 + 49, { steps: 6 });
  await page.mouse.up();
  const transform = await page.locator('.unified__poster-plane').evaluate((element) => (element as HTMLElement).style.transform);
  const pan = transform.match(/^translate3d\((-?\d+(?:\.\d+)?)px,\s*(-?\d+(?:\.\d+)?)px,/);
  expect(pan).not.toBeNull();
  expect(Math.abs(Number(pan![1]))).toBeLessThanOrEqual(64);
  expect(Math.abs(Number(pan![2]))).toBeLessThanOrEqual(34);

  const sentinel = page.locator('.unified__index').getByRole('link', { name: /Sentinel/ });
  await sentinel.click();
  const focus = page.getByRole('region', { name: 'Sentinel', exact: true });
  await expect(focus).toBeFocused();
  await expect(page.locator('.unified__poster--sentinel')).toHaveAttribute('data-current', 'true');
  await expect(focus.getByText('Design-only visual study. Project facts and evidence remain unverified.')).toBeVisible();
  await expect(page.locator('.unified__poster--sentinel svg')).toHaveCount(1);
  await expect(page.locator('.unified__focus-copy svg')).toHaveCount(0);
  const backgroundPosters = page.locator('.unified__poster:not([data-current="true"])');
  await expect(backgroundPosters).toHaveCount(2);
  expect(await backgroundPosters.evaluateAll((elements) => elements.every((element) => (element as HTMLAnchorElement).tabIndex === -1))).toBe(true);
  expect(await backgroundPosters.evaluateAll((elements) => elements.every((element) => element.getAttribute('aria-hidden') === 'true'))).toBe(true);
  await expectNoHorizontalOverflow(page);

  await page.keyboard.press('Escape');
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');
  await expect(sentinel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  await expect(page.locator('.unified__poster--sentinel')).toHaveAttribute('aria-current', 'true');

  await aperture.click();
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');
  await page.keyboard.press('Escape');
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  expect(exceptions).toEqual([]);
});

test('Unified aperture and project selection work from the keyboard with a visible focus ring', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/unified');
  await waitForHydration(page, 'unified');
  const aperture = page.locator('.unified__poster--rag-pdf');
  await aperture.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(aperture).toBeFocused();
  const focusTreatment = await aperture.evaluate((element) => ({
    outline: getComputedStyle(element).outlineWidth,
    filter: getComputedStyle(element).filter,
  }));
  expect(focusTreatment.outline !== '0px' || focusTreatment.filter.includes('drop-shadow')).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');

  const sentinelPoster = page.locator('.unified__poster--sentinel');
  await page.keyboard.press('Tab');
  await expect(sentinelPoster).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Sentinel', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sentinelPoster).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(aperture).toBeFocused();
});

test('Unified touch users can choose projects without dragging', async ({ browser }) => {
  for (const width of [390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/lab/unified');
    await waitForHydration(page, 'unified');
    await expectNoHorizontalOverflow(page);
    const aperture = page.locator('.unified__poster--rag-pdf');
    expect((await aperture.boundingBox())?.width).toBeGreaterThanOrEqual(110);
    await aperture.tap();
    await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');
    const indexLink = page.locator('.unified__index').getByRole('link', { name: /SEO-Sensei/ });
    expect((await indexLink.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    await indexLink.tap();
    await expect(page.getByRole('region', { name: 'SEO-Sensei', exact: true })).toBeFocused();
    await expectNoHorizontalOverflow(page);
    await page.keyboard.press('Escape');
    await expect(indexLink).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(aperture).toBeFocused();
    await context.close();
  }
});

test('Unified index and title-only fallback work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/lab/unified');
  await expect(page.getByRole('heading', { name: 'Rakshak D' })).toBeVisible();
  const sentinel = page.locator('.unified__index').getByRole('link', { name: /Sentinel/ });
  await sentinel.click();
  await expect(page).toHaveURL(/#unified-static-sentinel$/);
  await expect(page.locator('#unified-static-sentinel').getByRole('heading', { name: 'Sentinel' })).toBeVisible();
  await expect(page.getByText('Design-only visual study. Project facts and evidence remain unverified.').last()).toBeVisible();
  await context.close();
});

test('Unified screenshots cover identity, field, focus, and reduced motion at all review sizes', async ({ page }) => {
  const exceptions = collectConsoleExceptions(page);
  await mkdir(unifiedEvidenceDirectory, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const viewport of unifiedViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/lab/unified');
    await waitForHydration(page, 'unified');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-${viewport.label}-identity.png`) });

    await page.locator('.unified__poster--rag-pdf').click();
    await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');
    await page.waitForTimeout(900);
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-${viewport.label}-field.png`) });

    const selected = page.locator('.unified__index').getByRole('link', { name: /Sentinel/ });
    await selected.click();
    await expect(page.getByRole('region', { name: 'Sentinel', exact: true })).toBeFocused();
    await page.waitForTimeout(900);
    const stageBounds = await page.locator('.unified__stage').boundingBox();
    const nameBounds = await page.locator('.unified__name').boundingBox();
    const posterBounds = await page.locator('.unified__poster--sentinel').boundingBox();
    const titleBounds = await page.locator('.unified__focus-title-band').boundingBox();
    const titleTextBounds = await page.locator('#unified-focus-title').boundingBox();
    const metaBounds = await page.locator('.unified__focus-meta').boundingBox();
    const returnBounds = await page.locator('.unified__focus-meta .unified__return').boundingBox();
    expect(stageBounds && nameBounds && posterBounds && titleBounds && titleTextBounds && metaBounds && returnBounds).toBeTruthy();
    expect(nameBounds!.y + nameBounds!.height).toBeLessThanOrEqual(posterBounds!.y);
    expect(posterBounds!.x).toBeGreaterThanOrEqual(stageBounds!.x);
    expect(posterBounds!.y).toBeGreaterThanOrEqual(stageBounds!.y);
    expect(posterBounds!.x + posterBounds!.width).toBeLessThanOrEqual(stageBounds!.x + stageBounds!.width);
    expect(posterBounds!.y + posterBounds!.height).toBeLessThanOrEqual(stageBounds!.y + stageBounds!.height);
    expect(titleBounds!.y).toBeGreaterThan(nameBounds!.y + nameBounds!.height);
    expect(titleTextBounds!.x).toBeGreaterThanOrEqual(titleBounds!.x + 5);
    expect(titleTextBounds!.x + titleTextBounds!.width).toBeLessThanOrEqual(titleBounds!.x + titleBounds!.width - 5);
    const artTitleOverlap = Math.min(posterBounds!.y + posterBounds!.height, titleBounds!.y + titleBounds!.height)
      - Math.max(posterBounds!.y, titleBounds!.y);
    expect(artTitleOverlap).toBeGreaterThan(0);
    expect(metaBounds!.y).toBeGreaterThanOrEqual(titleBounds!.y + titleBounds!.height - 2);
    expect(returnBounds!.y + returnBounds!.height).toBeLessThanOrEqual(stageBounds!.y + stageBounds!.height);
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-${viewport.label}-focus.png`) });
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const viewport of unifiedViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/lab/unified');
    await waitForHydration(page, 'unified');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-${viewport.label}-identity-reduced-motion.png`) });

    const aperture = page.locator('.unified__poster--rag-pdf');
    await aperture.click();
    await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');
    const duration = await page.locator('.unified__poster--rag-pdf').evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(duration).toBe('0s');
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-${viewport.label}-field-reduced-motion.png`) });

    await page.locator('.unified__index').getByRole('link', { name: /Sentinel/ }).click();
    await expect(page.getByRole('region', { name: 'Sentinel', exact: true })).toBeFocused();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-${viewport.label}-focus-reduced-motion.png`) });
  }
  expect(exceptions).toEqual([]);
});

test('captures identity-to-field and field-to-focus transition frames', async ({ page }) => {
  await mkdir(unifiedEvidenceDirectory, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/unified');
  await waitForHydration(page, 'unified');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.locator('.unified__poster--rag-pdf').click();
  for (const [index, delay] of [30, 150, 210, 220, 270].entries()) {
    await page.waitForTimeout(delay);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-identity-field-${String(index + 1).padStart(2, '0')}.png`) });
  }
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'field');
  await page.waitForTimeout(500);
  await page.locator('.unified__poster--sentinel').click();
  await expect(page.locator('.unified__stage')).toHaveAttribute('data-state', 'focus');
  for (const [index, delay] of [30, 150, 210, 220, 270].entries()) {
    await page.waitForTimeout(delay);
    await page.screenshot({ path: path.join(unifiedEvidenceDirectory, `unified-field-focus-${String(index + 1).padStart(2, '0')}.png`) });
  }
});

test('captures initial and focused states at desktop, mobile, tablet, plus reduced-motion views', async ({ page }) => {
  await mkdir(evidenceDirectory, { recursive: true });
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  for (const proof of ['framebreak', 'atlas'] as const) {
    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(`/lab/${proof}`);
      await waitForHydration(page, proof);
      await page.screenshot({ path: path.join(evidenceDirectory, `${proof}-${viewport.label}-initial.png`) });

      if (proof === 'framebreak') {
        await page.locator('.framebreak__trigger').click();
        await expect(page.getByRole('region', { name: 'RAG-PDF' })).toBeFocused();
      } else {
        await page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ }).click();
        await expect(page.getByRole('region', { name: 'Sentinel' })).toBeFocused();
      }
      await page.waitForTimeout(820);
      await page.screenshot({ path: path.join(evidenceDirectory, `${proof}-${viewport.label}-focused.png`) });
    }
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/lab/framebreak');
  await waitForHydration(page, 'framebreak');
  await page.locator('.framebreak__trigger').click();
  await page.screenshot({ path: path.join(evidenceDirectory, 'framebreak-reduced-motion.png') });
  await page.goto('/lab/atlas');
  await waitForHydration(page, 'atlas');
  await page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ }).click();
  await page.screenshot({ path: path.join(evidenceDirectory, 'atlas-reduced-motion.png') });
});
