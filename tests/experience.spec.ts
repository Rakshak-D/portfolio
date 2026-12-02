import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { projectCatalog, publishedProjects } from '../src/content/projects.ts';

const captureEvidence = process.env.CAPTURE_EVIDENCE === '1';
const evidenceDirectory = resolve('docs/evidence/rylix');
const pageErrors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  pageErrors.set(page, errors);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource:')) {
      errors.push('Console: ' + message.text());
    }
  });
});

test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page) ?? [], 'Unexpected browser errors').toEqual([]);
});

async function capture(page: Page, name: string, testInfo: TestInfo, requiresJavaScript = true) {
  if (!captureEvidence) return;
  if (requiresJavaScript) await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.waitForTimeout(1350);
  await mkdir(evidenceDirectory, { recursive: true });
  const path = resolve(evidenceDirectory, name + '.png');
  await page.screenshot({ path, animations: 'disabled' });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

async function alignSectionStart(page: Page, selector: string) {
  const section = page.locator(selector);
  await section.evaluate(element => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(section).toBeInViewport();
}

async function record(name: string, value: unknown, testInfo: TestInfo) {
  if (!captureEvidence) return;
  await mkdir(evidenceDirectory, { recursive: true });
  const path = resolve(evidenceDirectory, name + '.json');
  await writeFile(path, JSON.stringify(value, null, 2) + '\n');
  await testInfo.attach(name, { path, contentType: 'application/json' });
}

async function ready(page: Page) {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('[data-eye="left"]')).toBeVisible();
  await expect(page.locator('[data-eye="right"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore', exact: true })).toBeVisible();
}

async function assertNoOverflow(page: Page) {
  const width = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(width.document, 'Document horizontal overflow: ' + JSON.stringify(width)).toBeLessThanOrEqual(width.viewport + 1);
  expect(width.body, 'Body horizontal overflow: ' + JSON.stringify(width)).toBeLessThanOrEqual(width.viewport + 1);
}

async function eyeState(page: Page) {
  return page.evaluate(() => ({
    gaze: Array.from(document.querySelectorAll('[data-gaze]'), element =>
      String(element.getAttribute('transform')) + '|' + getComputedStyle(element).transform),
    lids: Array.from(document.querySelectorAll('path[data-lid]'), element => element.getAttribute('d')),
  }));
}

async function sampleEyes(page: Page, duration = 700) {
  return page.evaluate(async durationMs => {
    const start = performance.now();
    const samples: { elapsed: number; lids: (string | null)[]; gaze: string[] }[] = [];
    await new Promise<void>(resolve => {
      const sample = () => {
        samples.push({
          elapsed: Math.round(performance.now() - start),
          lids: Array.from(document.querySelectorAll('path[data-lid]'), element => element.getAttribute('d')),
          gaze: Array.from(document.querySelectorAll('[data-gaze]'), element =>
            String(element.getAttribute('transform')) + '|' + getComputedStyle(element).transform),
        });
        if (performance.now() - start >= durationMs) resolve();
        else requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    return samples;
  }, duration);
}

test('first visit opens both eyes; reload uses the returning-visitor state', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    type OpeningSample = {
      elapsed: number;
      lids: (string | null)[];
      fieldOpacity: number;
      apertureHeights: number[];
    };
    const proof: { done: boolean; samples: OpeningSample[] } = { done: false, samples: [] };
    (window as Window & { __rylixOpeningProof?: typeof proof }).__rylixOpeningProof = proof;
    let start = -1;
    const sample = () => {
      const lids = document.querySelectorAll<SVGPathElement>('path[data-lid]');
      if (lids.length >= 2) {
        if (start < 0) start = performance.now();
        const field = document.querySelector('.eyefield');
        proof.samples.push({
          elapsed: Math.round(performance.now() - start),
          lids: Array.from(lids, element => element.getAttribute('d')),
          fieldOpacity: field ? Number(getComputedStyle(field).opacity) : 0,
          apertureHeights: Array.from(lids, element => element.getBBox().height),
        });
        if (performance.now() - start >= 1800) {
          proof.done = true;
          return;
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'first');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('rylix:visited'))).toBe('1');
  await expect.poll(() => page.evaluate(() =>
    (window as Window & { __rylixOpeningProof?: { done: boolean } }).__rylixOpeningProof?.done)).toBe(true);
  const samples = await page.evaluate(() =>
    (window as Window & { __rylixOpeningProof?: {
      samples: { elapsed: number; lids: (string | null)[]; fieldOpacity: number; apertureHeights: number[] }[];
    } }).__rylixOpeningProof!.samples);
  expect(new Set(samples.map(sample => JSON.stringify(sample.lids))).size).toBeGreaterThan(2);
  const firstVisible = samples.find(sample => sample.fieldOpacity > .01);
  expect(firstVisible, 'The eye field must become visible').toBeDefined();
  const openHeights = samples[samples.length - 1].apertureHeights;
  for (const [index, height] of firstVisible!.apertureHeights.entries()) {
    expect(height, 'Visible eye ' + index + ' must begin opening rather than flash fully open').toBeLessThan(openHeights[index] - .2);
  }
  await record('first-opening-samples', samples, testInfo);
  await capture(page, 'desktop-opening', testInfo);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'return');
  await expect(page.getByRole('link', { name: 'Explore', exact: true })).toBeVisible();
  await capture(page, 'desktop-returning', testInfo);
});

test('pointer response and a deliberate blink change the actual SVG artwork', async ({ page }, testInfo) => {
  await page.addInitScript(() => localStorage.setItem('rylix:visited', '1'));
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.mouse.move(100, 280);
  const initial = await eyeState(page);
  expect(initial.gaze.length).toBeGreaterThanOrEqual(2);
  expect(initial.lids.length).toBeGreaterThanOrEqual(2);
  await page.mouse.move(1250, 380);
  await expect.poll(async () => JSON.stringify((await eyeState(page)).gaze)).not.toBe(JSON.stringify(initial.gaze));
  const sampling = sampleEyes(page, 1100);
  await page.getByRole('button', { name: 'Blink', exact: true }).click();
  const samples = await sampling;
  expect(new Set(samples.map(sample => JSON.stringify(sample.lids))).size).toBeGreaterThan(2);
  await record('eye-motion-samples', samples, testInfo);
});

test('settled eyes blink autonomously and return open within the bounded idle interval', async ({ page }, testInfo) => {
  await page.addInitScript(() => localStorage.setItem('rylix:visited', '1'));
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'return');
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => new Promise<void>(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const baseline = await eyeState(page);
  const samples = await sampleEyes(page, 10_000);
  expect(baseline.lids.length).toBeGreaterThanOrEqual(2);
  expect(new Set(samples.map(sample => JSON.stringify(sample.lids))).size).toBeGreaterThan(2);
  for (const [index, lid] of baseline.lids.entries()) {
    expect(samples.some(sample => sample.lids[index] !== lid), 'Eye ' + index + ' must blink without input').toBe(true);
  }
  expect(samples[samples.length - 1].lids).toEqual(baseline.lids);
  const transitions = samples.filter((sample, index) =>
    index === 0 || index === samples.length - 1 ||
    JSON.stringify(sample.lids) !== JSON.stringify(samples[index - 1].lids));
  await record('idle-blink-samples', {
    observationMs: 10_000, sampledFrames: samples.length, baseline, transitions,
  }, testInfo);
});

test('motion can be paused, persists on reload, and stops pointer-driven movement', async ({ page }, testInfo) => {
  await ready(page);
  await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.getByRole('button', { name: 'Enable motion', exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('rylix:motion'))).toBe('reduced');
  const baseline = await eyeState(page);
  await page.mouse.move(1200, 320);
  const samples = await sampleEyes(page);
  expect(samples.every(sample => JSON.stringify(sample.gaze) === JSON.stringify(baseline.gaze))).toBe(true);
  expect(new Set(samples.map(sample => JSON.stringify(sample.lids))).size).toBe(1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await capture(page, 'desktop-motion-paused', testInfo);
});

test('eyes stop updating out of view while the focus artwork still responds to input', async ({ page }, testInfo) => {
  await ready(page);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-eye="left"]')).not.toBeInViewport();
  const samples = await sampleEyes(page);
  expect(new Set(samples.map(sample => JSON.stringify(sample.gaze))).size).toBe(1);
  expect(new Set(samples.map(sample => JSON.stringify(sample.lids))).size).toBe(1);
  const slider = page.locator('#focus');
  await slider.scrollIntoViewIfNeeded();
  await slider.focus();
  const before = await page.locator('[data-ribbon] g>path').evaluateAll(paths => paths.map(path => path.getAttribute('d')));
  const previousValue = Number(await slider.inputValue());
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(previousValue);
  await expect.poll(async () => JSON.stringify(await page.locator('[data-ribbon] g>path').evaluateAll(paths =>
    paths.map(path => path.getAttribute('d'))))).not.toBe(JSON.stringify(before));
  await alignSectionStart(page, '#afterimage');
  await capture(page, 'desktop-afterimage', testInfo);
  await record('offscreen-eye-samples', samples, testInfo);
});

test('Index supports keyboard entry, contained focus, Escape, and focus restoration', async ({ page }, testInfo) => {
  await ready(page);
  const opener = page.getByRole('button', { name: 'Index', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('#index-panel');
  await expect(dialog).toBeVisible();
  for (let index = 0; index < 8; index++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate(element => element.contains(document.activeElement) || document.activeElement === document.body)).toBe(true);
  }
  await capture(page, 'desktop-index-keyboard', testInfo);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.getByRole('button', { name: 'Close index', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test('native exploration, deep links, refresh and browser Back remain usable', async ({ page }) => {
  await ready(page);
  await page.getByRole('link', { name: 'Explore', exact: true }).click();
  await expect(page).toHaveURL(/#afterimage$/);
  await expect(page.locator('#afterimage')).toBeInViewport();
  await page.reload();
  await expect(page.locator('#afterimage')).toBeInViewport();
  await page.goBack();
  await expect(page).not.toHaveURL(/#afterimage$/);
  await page.goto('/#contact');
  await expect(page.locator('#contact')).toBeInViewport();
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
  await expect(page.locator('#contact a[href="https://github.com/Rakshak-D"]').first()).toBeVisible();
});

const sizes = [
  { name: 'small-mobile', width: 360, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1366, height: 900 },
  { name: 'wide-desktop', width: 1920, height: 1080 },
];

for (const size of sizes) {
  test(size.name + ': full scroll has no overflow, broken assets or missing contact', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const failedAssets: string[] = [];
    const asset = /\.(?:js|css|woff2?|ttf|webp|avif|png|jpe?g|svg)(?:\?|$)/i;
    page.on('response', response => {
      if (response.status() >= 400 && asset.test(response.url())) failedAssets.push(response.status() + ' ' + response.url());
    });
    page.on('requestfailed', request => {
      if (asset.test(request.url())) failedAssets.push('Failed ' + request.url());
    });
    await ready(page);
    await page.evaluate(() => document.fonts.ready);
    await assertNoOverflow(page);
    await capture(page, size.name + '-opening-' + size.width, testInfo);
    await alignSectionStart(page, '#afterimage');
    await assertNoOverflow(page);
    await capture(page, size.name + '-afterimage-' + size.width, testInfo);
    for (const project of publishedProjects) {
      const exhibit = page.locator('#work-' + project.slug);
      await exhibit.scrollIntoViewIfNeeded();
      await expect.poll(async () => exhibit.locator('img').first().evaluate(image =>
        (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)).toBe(true);
      await assertNoOverflow(page);
    }
    await alignSectionStart(page, '#contact');
    await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
    await assertNoOverflow(page);
    await capture(page, size.name + '-contact-' + size.width, testInfo);
    const contactBottom = await page.locator('#contact').evaluate(element => element.getBoundingClientRect().bottom);
    if (contactBottom > size.height + 1) {
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
      await assertNoOverflow(page);
      await capture(page, size.name + '-contact-bottom-' + size.width, testInfo);
    }
    expect(failedAssets).toEqual([]);
    const badImages = await page.evaluate(() => Array.from(document.images)
      .filter(image => !image.complete || image.naturalWidth === 0).map(image => image.src));
    expect(badImages).toEqual([]);
    if (size.width === 1366) {
      await record('browser-performance', await page.evaluate(() => ({
        navigation: performance.getEntriesByType('navigation').map(entry => entry.toJSON()),
        resources: performance.getEntriesByType('resource').map(entry => entry.toJSON()),
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      })), testInfo);
    }
  });
}

test('touch controls and the focus slider work without hover', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference',
  });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await ready(page);
    await page.getByRole('button', { name: 'Index', exact: true }).tap();
    await expect(page.locator('#index-panel')).toBeVisible();
    await capture(page, 'touch-index-390', testInfo);
    await page.getByRole('button', { name: 'Close index', exact: true }).tap();
    await page.getByRole('link', { name: 'Explore', exact: true }).tap();
    const slider = page.locator('#focus');
    await slider.scrollIntoViewIfNeeded();
    await expect(slider).toBeInViewport();
    const previousValue = await slider.inputValue();
    const box = await slider.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await page.touchscreen.tap(box!.x + box!.width * .8, box!.y + box!.height / 2);
    await expect.poll(() => slider.inputValue()).not.toBe(previousValue);
    await assertNoOverflow(page);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('system reduced motion keeps content usable and artwork still', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    const samples = await sampleEyes(page);
    expect(new Set(samples.map(sample => JSON.stringify(sample.lids))).size).toBe(1);
    expect(new Set(samples.map(sample => JSON.stringify(sample.gaze))).size).toBe(1);
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
    await expect(page.locator('#afterimage')).toBeInViewport();
    await capture(page, 'mobile-reduced-motion', testInfo);
  } finally {
    await context.close();
  }
});

test('blocked browser storage does not prevent the experience from starting', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  try {
    await context.addInitScript(() => {
      for (const method of ['getItem', 'setItem']) {
        Object.defineProperty(Storage.prototype, method, {
          configurable: true,
          value() { throw new DOMException('Storage is unavailable', 'SecurityError'); },
        });
      }
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await ready(page);
    await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
    await expect(page.locator('#afterimage')).toBeInViewport();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('with JavaScript disabled the artwork, exploration and contact remain available', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await ready(page);
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
    await expect(page).toHaveURL(/#afterimage$/);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
    await assertNoOverflow(page);
    await capture(page, 'mobile-without-javascript', testInfo, false);
  } finally {
    await context.close();
  }
});

test('a failed iris image leaves essential navigation and contact usable', async ({ page }) => {
  let blocked = 0;
  await page.route(/iris[^/]*\.(?:webp|avif|png)(?:\?.*)?$/i, route => {
    blocked++;
    return route.abort('failed');
  });
  await ready(page);
  expect(blocked).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Explore', exact: true }).click();
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
  await assertNoOverflow(page);
});

test('a failed JavaScript module reveals static eyes and leaves native exploration usable', async ({ page }, testInfo) => {
  let blocked = 0;
  await page.route(/\/_astro\/[^/?]+\.js(?:\?.*)?$/, route => {
    blocked++;
    return route.abort('failed');
  });
  await ready(page);
  expect(blocked).toBeGreaterThan(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-ready', 'true');
  await expect.poll(() => page.locator('.eyefield').evaluate(element => Number(getComputedStyle(element).opacity)), { timeout: 4000 }).toBeGreaterThan(.99);
  for (const control of await page.locator('[data-enhanced]').all()) await expect(control).not.toBeVisible();
  await capture(page, 'desktop-module-failure-static-eyes', testInfo, false);
  await page.getByRole('link', { name: 'Explore', exact: true }).click();
  await expect(page).toHaveURL(/#afterimage$/);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
  await assertNoOverflow(page);
});

test('project routes, home links and return navigation follow current publication state', async ({ page }) => {
  await ready(page);
  const body = await page.locator('body').innerText();
  const drafts = projectCatalog.filter(project => project.status === 'draft');
  for (const project of drafts) expect(body).not.toContain(project.title);
  const unpublishedSlugs = new Set([
    ...drafts.map(project => project.slug),
    ...['aura', 'sentinel'].filter(slug => !publishedProjects.some(project => project.slug === slug)),
  ]);
  for (const slug of unpublishedSlugs) expect((await page.request.get('/work/' + slug + '/')).status()).toBe(404);
  for (const project of publishedProjects) {
    expect((await page.request.get('/work/' + project.slug + '/')).status()).toBe(200);
    await page.getByRole('link', { name: 'Explore ' + project.title, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: project.title, exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: project.title, exact: true })).toBeVisible();
    await expect(page.locator('a[href="' + project.repository + '"]').first()).toBeVisible();
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page.locator('#work-' + project.slug)).toBeInViewport();
  }
  expect((await page.request.get('/this-page-does-not-exist/')).status()).toBe(404);
});
