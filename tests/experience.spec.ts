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
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    // Asset failures are checked separately; one test intentionally blocks the iris.
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource:')) errors.push(`Console: ${message.text()}`);
  });
});
test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page) ?? [], 'uncaught browser exceptions').toEqual([]);
});

async function capture(page: Page, name: string, testInfo: TestInfo, requiresJavaScript = true) {
  if (!captureEvidence) return;
  if (requiresJavaScript) await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  // The opening lasts 1.24s; evidence should show the settled composition.
  await page.waitForTimeout(1350);
  await mkdir(evidenceDirectory, { recursive: true });
  const path = resolve(evidenceDirectory, `${name}.png`);
  await page.screenshot({ path, animations: 'disabled' });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

async function alignSectionStart(page: Page, selector: string) {
  await page.locator(selector).evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(page.locator(selector)).toBeInViewport();
}

async function record(name: string, value: unknown, testInfo: TestInfo) {
  if (!captureEvidence) return;
  await mkdir(evidenceDirectory, { recursive: true });
  const path = resolve(evidenceDirectory, `${name}.json`);
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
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
  const size = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  expect(size.document, `document overflow: ${JSON.stringify(size)}`).toBeLessThanOrEqual(size.viewport + 1);
  expect(size.body, `body overflow: ${JSON.stringify(size)}`).toBeLessThanOrEqual(size.viewport + 1);
}

async function eyeState(page: Page) {
  return page.evaluate(() => ({
    gaze: Array.from(document.querySelectorAll('[data-gaze]')).map((element) => `${element.getAttribute('transform')}|${getComputedStyle(element).transform}`),
    lids: Array.from(document.querySelectorAll('path[data-lid]')).map((element) => element.getAttribute('d')),
  }));
}

async function sampleEyes(page: Page, duration = 700) {
  return page.evaluate(async (duration) => {
    const start = performance.now();
    const samples: { elapsed: number; lids: (string | null)[]; gaze: string[] }[] = [];
    await new Promise<void>((done) => {
      const frame = () => {
        samples.push({
          elapsed: Math.round(performance.now() - start),
          lids: Array.from(document.querySelectorAll('path[data-lid]')).map((element) => element.getAttribute('d')),
          gaze: Array.from(document.querySelectorAll('[data-gaze]')).map((element) => `${element.getAttribute('transform')}|${getComputedStyle(element).transform}`),
        });
        if (performance.now() - start < duration) requestAnimationFrame(frame);
        else done();
      };
      requestAnimationFrame(frame);
    });
    return samples;
  }, duration);
}

test('first visit opens both eyes; reload uses the returning-visitor state', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    type OpeningProof = { done: boolean; samples: { elapsed: number; lids: (string | null)[]; fieldOpacity: number; apertureHeights: number[] }[] };
    const observed = window as Window & { __rylixOpeningProof?: OpeningProof };
    const proof: OpeningProof = { done: false, samples: [] };
    observed.__rylixOpeningProof = proof;
    let started: number | undefined;
    const frame = () => {
      const paths = Array.from(document.querySelectorAll<SVGPathElement>('path[data-lid]'));
      const lids = paths.map((path) => path.getAttribute('d'));
      if (lids.length >= 2) {
        started ??= performance.now();
        const elapsed = performance.now() - started;
        const field = document.querySelector('.eyefield');
        const fieldOpacity = field ? Number(getComputedStyle(field).opacity) : 0;
        const apertureHeights = paths.map((path) => path.getBBox().height);
        proof.samples.push({ elapsed: Math.round(elapsed), lids, fieldOpacity, apertureHeights });
        if (elapsed >= 1800) { proof.done = true; return; }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'first');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('rylix:visited'))).toBe('1');
  await expect.poll(() => page.evaluate(() => (window as Window & { __rylixOpeningProof?: { done: boolean } }).__rylixOpeningProof?.done)).toBe(true);
  const opening = await page.evaluate(() => (window as Window & { __rylixOpeningProof?: { samples: { elapsed: number; lids: (string | null)[]; fieldOpacity: number; apertureHeights: number[] }[] } }).__rylixOpeningProof!.samples);
  expect(new Set(opening.map((sample) => JSON.stringify(sample.lids))).size, 'first visit must visibly open the eyelids').toBeGreaterThan(2);
  const firstVisible = opening.find((sample) => sample.fieldOpacity > 0.01);
  expect(firstVisible, 'the eye field must become visible').toBeDefined();
  const openHeights = opening.at(-1)!.apertureHeights;
  for (let index = 0; index < openHeights.length; index++) {
    expect(firstVisible!.apertureHeights[index], `eye ${index + 1} must not flash fully open before its entrance`).toBeLessThan(openHeights[index] - 0.2);
  }
  await record('first-opening-samples', opening, testInfo);
  await capture(page, 'desktop-opening', testInfo);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'return');
  await expect(page.getByRole('link', { name: 'Explore', exact: true })).toBeVisible();
  await capture(page, 'desktop-returning', testInfo);
});

test('pointer response and a deliberate blink change the actual SVG artwork', async ({ page }, testInfo) => {
  await ready(page);
  await page.mouse.move(100, 280);
  const initial = await eyeState(page);
  expect(initial.gaze.length).toBeGreaterThanOrEqual(2);
  expect(initial.lids.length).toBeGreaterThanOrEqual(2);
  await page.mouse.move(1250, 380);
  await expect.poll(async () => JSON.stringify((await eyeState(page)).gaze)).not.toBe(JSON.stringify(initial.gaze));
  const sampling = sampleEyes(page, 1100);
  await page.getByRole('button', { name: 'Blink', exact: true }).click();
  const samples = await sampling;
  expect(new Set(samples.map((sample) => JSON.stringify(sample.lids))).size).toBeGreaterThan(2);
  await record('eye-motion-samples', samples, testInfo);
});

test('settled eyes blink autonomously and return open within the bounded idle interval', async ({ page }, testInfo) => {
  await page.addInitScript(() => localStorage.setItem('rylix:visited', '1'));
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'return');
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  // Let initial rendering settle; do not move the pointer, click Blink, or alter timers.
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const baseline = await eyeState(page);
  const samples = await sampleEyes(page, 10_000);
  expect(baseline.lids.length).toBeGreaterThanOrEqual(2);
  expect(new Set(samples.map((sample) => JSON.stringify(sample.lids))).size, 'a natural blink must be observed').toBeGreaterThan(2);
  for (let index = 0; index < baseline.lids.length; index++) {
    expect(samples.some((sample) => sample.lids[index] !== baseline.lids[index]), `eye ${index + 1} must blink`).toBe(true);
  }
  expect(samples.at(-1)?.lids, 'both eyes must reopen after the blink').toEqual(baseline.lids);
  const transitions = samples.filter((sample, index) => index === 0 || index === samples.length - 1
    || JSON.stringify(sample.lids) !== JSON.stringify(samples[index - 1].lids));
  await record('idle-blink-samples', { observationMs: 10_000, sampledFrames: samples.length, baseline, transitions }, testInfo);
});

test('motion can be paused, persists on reload, and stops pointer-driven movement', async ({ page }, testInfo) => {
  await ready(page);
  await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.getByRole('button', { name: 'Enable motion', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('rylix:motion'))).toBe('reduced');
  const paused = await eyeState(page);
  await page.mouse.move(1200, 320);
  const samples = await sampleEyes(page);
  expect(samples.every((sample) => JSON.stringify(sample.gaze) === JSON.stringify(paused.gaze))).toBe(true);
  expect(new Set(samples.map((sample) => JSON.stringify(sample.lids))).size).toBe(1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await capture(page, 'desktop-motion-paused', testInfo);
});

test('eyes stop updating out of view while the focus artwork still responds to input', async ({ page }, testInfo) => {
  await ready(page);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-eye="left"]')).not.toBeInViewport();
  const samples = await sampleEyes(page);
  expect(new Set(samples.map((sample) => JSON.stringify(sample.gaze))).size).toBe(1);
  expect(new Set(samples.map((sample) => JSON.stringify(sample.lids))).size).toBe(1);
  const slider = page.locator('input#focus');
  await slider.scrollIntoViewIfNeeded();
  await slider.focus();
  const before = await page.locator('svg[data-ribbon] path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')));
  const initialValue = Number(await slider.inputValue());
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(initialValue);
  await expect.poll(async () => JSON.stringify(await page.locator('svg[data-ribbon] path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d'))))).not.toBe(JSON.stringify(before));
  await alignSectionStart(page, '#afterimage');
  await capture(page, 'desktop-afterimage', testInfo);
  await record('offscreen-eye-samples', samples, testInfo);
});

test('Index supports keyboard entry, contained focus, Escape, and focus restoration', async ({ page }, testInfo) => {
  await ready(page);
  const opener = page.getByRole('button', { name: 'Index', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('dialog#index-panel');
  await expect(dialog).toBeVisible();
  for (let index = 0; index < 8; index++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((element) => element.contains(document.activeElement) || document.activeElement === document.body)).toBe(true);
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
  test(`${size.name}: full scroll has no overflow, broken assets or missing contact`, async ({ page }, testInfo) => {
    await page.setViewportSize(size);
    const failedAssets: string[] = [];
    page.on('response', (response) => {
      if (response.status() >= 400 && /\.(?:js|css|woff2?|ttf|webp|avif|png|jpe?g|svg)(?:\?|$)/.test(response.url())) failedAssets.push(`${response.status()} ${response.url()}`);
    });
    page.on('requestfailed', (request) => {
      if (/\.(?:js|css|woff2?|ttf|webp|avif|png|jpe?g|svg)(?:\?|$)/.test(request.url())) failedAssets.push(`${request.failure()?.errorText} ${request.url()}`);
    });
    await ready(page);
    await page.evaluate(() => document.fonts.ready);
    await assertNoOverflow(page);
    await capture(page, `${size.name}-opening-${size.width}`, testInfo);
    await alignSectionStart(page, '#afterimage');
    await assertNoOverflow(page);
    await capture(page, `${size.name}-afterimage-${size.width}`, testInfo);
    for (const project of publishedProjects) {
      const exhibit = page.locator(`#work-${project.slug}`);
      await exhibit.scrollIntoViewIfNeeded();
      await expect.poll(() => exhibit.locator('img').first().evaluate((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)).toBe(true);
      await assertNoOverflow(page);
    }
    await alignSectionStart(page, '#contact');
    await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
    await assertNoOverflow(page);
    await capture(page, `${size.name}-contact-${size.width}`, testInfo);
    const footerBottom = await page.locator('#contact').evaluate((element) => element.getBoundingClientRect().bottom);
    if (footerBottom > size.height + 1) {
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
      await assertNoOverflow(page);
      await capture(page, `${size.name}-contact-bottom-${size.width}`, testInfo);
    }
    expect(failedAssets).toEqual([]);
    const badImages = await page.evaluate(() => Array.from(document.images).filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.src));
    expect(badImages).toEqual([]);
    if (size.width === 1366) {
      const metrics = await page.evaluate(() => ({
        navigation: performance.getEntriesByType('navigation').map((entry) => entry.toJSON()),
        resources: performance.getEntriesByType('resource').map((entry) => entry.toJSON()),
        documentWidth: document.documentElement.scrollWidth, viewportWidth: innerWidth,
      }));
      await record('browser-performance', metrics, testInfo);
    }
  });
}

test('touch controls and the focus slider work without hover', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await ready(page);
    await page.getByRole('button', { name: 'Index', exact: true }).tap();
    await expect(page.locator('dialog#index-panel')).toBeVisible();
    await capture(page, 'touch-index-390', testInfo);
    await page.getByRole('button', { name: 'Close index', exact: true }).tap();
    await page.getByRole('link', { name: 'Explore', exact: true }).tap();
    const slider = page.locator('input#focus');
    await slider.scrollIntoViewIfNeeded();
    await expect(slider).toBeInViewport();
    const value = Number(await slider.inputValue());
    const rect = await slider.boundingBox();
    expect(rect).not.toBeNull();
    expect(rect!.height).toBeGreaterThanOrEqual(44);
    await page.touchscreen.tap(rect!.x + rect!.width * 0.8, rect!.y + rect!.height / 2);
    await expect.poll(async () => Number(await slider.inputValue())).not.toBe(value);
    await assertNoOverflow(page);
    expect(errors).toEqual([]);
  } finally { await context.close(); }
});

test('system reduced motion keeps content usable and artwork still', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    const samples = await sampleEyes(page);
    expect(new Set(samples.map((sample) => JSON.stringify(sample.lids))).size).toBe(1);
    expect(new Set(samples.map((sample) => JSON.stringify(sample.gaze))).size).toBe(1);
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
    await expect(page.locator('#afterimage')).toBeInViewport();
    await capture(page, 'mobile-reduced-motion', testInfo);
  } finally { await context.close(); }
});

test('blocked browser storage does not prevent the experience from starting', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  await context.addInitScript(() => {
    for (const method of ['getItem', 'setItem']) Object.defineProperty(Storage.prototype, method, {
      configurable: true,
      value() { throw new DOMException('Storage is unavailable', 'SecurityError'); },
    });
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await ready(page);
    await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
    await expect(page.locator('#afterimage')).toBeInViewport();
    expect(errors).toEqual([]);
  } finally { await context.close(); }
});

test('with JavaScript disabled the artwork, exploration and contact remain available', async ({ browser, baseURL }, testInfo) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  try {
    await ready(page);
    await page.getByRole('link', { name: 'Explore', exact: true }).click();
    await expect(page).toHaveURL(/#afterimage$/);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
    await assertNoOverflow(page);
    await capture(page, 'mobile-without-javascript', testInfo, false);
  } finally { await context.close(); }
});

test('a failed iris image leaves essential navigation and contact usable', async ({ page }) => {
  let blocked = 0;
  await page.route(/iris[^/]*\.(?:webp|avif|png)(?:\?.*)?$/i, async (route) => { blocked++; await route.abort('failed'); });
  await ready(page);
  expect(blocked, 'the intended iris asset was actually blocked').toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Explore', exact: true }).click();
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
  await assertNoOverflow(page);
});

test('a failed JavaScript module reveals static eyes and leaves native exploration usable', async ({ page }, testInfo) => {
  let blocked = 0;
  await page.route(/\/_astro\/[^/?]+\.js(?:\?.*)?$/, async (route) => { blocked++; await route.abort('failed'); });
  await ready(page);
  expect(blocked, 'the application module must actually be blocked').toBeGreaterThan(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-ready', 'true');
  await expect.poll(() => page.locator('.eyefield').evaluate((field) => Number(getComputedStyle(field).opacity)), { timeout: 4000 }).toBeGreaterThan(0.99);
  for (const control of await page.locator('[data-enhanced]').all()) await expect(control).not.toBeVisible();
  await capture(page, 'desktop-module-failure-static-eyes', testInfo, false);
  await page.getByRole('link', { name: 'Explore', exact: true }).click();
  await expect(page).toHaveURL(/#afterimage$/);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
  await assertNoOverflow(page);
});

test('project routes, home links and return navigation follow current publication state', async ({ page, request }) => {
  await ready(page);
  const body = await page.locator('body').innerText();
  const drafts = projectCatalog.filter((project) => project.status === 'draft');
  for (const project of drafts) expect(body).not.toContain(project.title);
  const unpublishedSlugs = new Set([
    ...drafts.map((project) => project.slug),
    ...['aura', 'sentinel'].filter((slug) => !publishedProjects.some((project) => project.slug === slug)),
  ]);
  for (const slug of unpublishedSlugs) {
    const response = await request.get(`/work/${slug}/`);
    expect(response.status(), `${slug} must remain unpublished`).toBe(404);
  }
  for (const project of publishedProjects) {
    const response = await request.get(`/work/${project.slug}/`);
    expect(response.status(), `${project.slug} must have a generated exhibit`).toBe(200);
    await page.getByRole('link', { name: `Explore ${project.title}`, exact: true }).click();
    await expect(page.getByRole('heading', { name: project.title, level: 1, exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: project.title, level: 1, exact: true })).toBeVisible();
    await expect(page.locator(`a[href="${project.repository}"]`).first()).toBeVisible();
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page.locator(`#work-${project.slug}`)).toBeInViewport();
  }
  const missing = await request.get('/this-page-does-not-exist/');
  expect(missing.status()).toBe(404);
});
