import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { homepageProjects } from '../src/data/homepage';

const evidenceDirectory = path.join(process.cwd(), 'docs', 'portfolio', 'evidence', 'm4a');
const m4bEvidenceDirectory = path.join(process.cwd(), 'docs', 'portfolio', 'evidence', 'm4b');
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

async function expectProjectIntroductionInFlow(page: Page) {
  const scene = await page.locator('.portfolio__scene').boundingBox();
  const introduction = page.locator('.portfolio__project-introduction');
  const bounds = await introduction.boundingBox();
  expect(scene && bounds).toBeTruthy();
  expect(bounds!.y).toBeGreaterThanOrEqual(scene!.y + scene!.height - 1);
  const layout = await introduction.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
    overflowY: getComputedStyle(element).overflowY,
  }));
  expect(layout.height).toBeGreaterThan(0);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.clientHeight + 1);
  expect(['visible', 'clip']).toContain(layout.overflowY);
  await expectNoHorizontalOverflow(page);
}

async function expectFocusedArtworkLayout(page: Page, projectId: string) {
  const scene = await page.locator('.portfolio__scene').boundingBox();
  const name = await page.locator('.portfolio__name').boundingBox();
  const poster = await page.locator(`.portfolio__poster--${projectId}`).boundingBox();
  const band = await page.locator('.portfolio__focus-band').boundingBox();
  const title = await page.locator('#portfolio-focus-title').boundingBox();
  const back = await page.getByRole('button', { name: /Back to Work/ }).boundingBox();
  expect(scene && name && poster && band && title && back).toBeTruthy();
  expect(name!.y + name!.height).toBeLessThanOrEqual(poster!.y);
  expect(title!.x).toBeGreaterThanOrEqual(band!.x + 5);
  expect(title!.x + title!.width).toBeLessThanOrEqual(band!.x + band!.width - 5);
  expect(back!.x).toBeGreaterThanOrEqual(band!.x);
  expect(back!.x + back!.width).toBeLessThanOrEqual(band!.x + band!.width);
  expect(back!.y + back!.height).toBeLessThanOrEqual(scene!.y + scene!.height);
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
    await expect(page.getByRole('link', { name: 'Open Rakshak D’s GitHub profile in a new tab' })).toHaveAttribute('href', 'https://github.com/Rakshak-D');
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
  const focusRegion = page.getByRole('region', { name: 'Sentinel', exact: true });
  await expect(scene).toHaveAttribute('data-state', 'project');
  await expect(focusRegion).toBeFocused();
  await expect(focusRegion).toBeInViewport({ ratio: 0.5 });
  await expect(page.getByRole('heading', { level: 2, name: 'Sentinel' })).toBeVisible();
  await expect(page.locator('.portfolio__poster--sentinel svg')).toHaveCount(1);
  await expect(page.getByText(/design-only visual study/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(sentinelIndex).toBeFocused();
  await expect(sentinelIndex).toBeInViewport();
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
    await expect(page.locator('.portfolio__project-introduction .portfolio__project-summary')).toHaveText(homepageProjects.find((project) => project.id === 'seo-sensei')!.summary);
    await expect(page.locator('.portfolio__project-introduction').getByRole('link', { name: /SEO-Sensei source repository/ })).toHaveAttribute('href', 'https://github.com/Rakshak-D/SEO-Sensei');
    await page.getByRole('button', { name: /Back to Work/ }).tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(seoIndex).toBeFocused();
    await expect(seoIndex).toBeInViewport();
    await expectNoHorizontalOverflow(page);
    await context.close();
  }
});

test('keyboard selection opens the matching evidence-backed project introduction and Escape restores the index', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();

  const sentinel = page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ });
  await sentinel.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  const intro = page.getByRole('region', { name: 'Sentinel project introduction' });
  await expect(intro.locator('.portfolio__project-summary')).toHaveText(homepageProjects.find((project) => project.id === 'sentinel')!.summary);
  await expect(intro.locator('.portfolio__project-details li')).toHaveCount(2);
  await expect(intro.getByRole('link', { name: /Sentinel source repository/ })).toHaveAttribute('href', 'https://github.com/Rakshak-D/sentinel');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(sentinel).toBeFocused();
});

test('desktop poster exploration is bounded, suppresses drag clicks, and preserves field context', async ({ browser }) => {
  test.setTimeout(60_000);
  await mkdir(m4bEvidenceDirectory, { recursive: true });
  const videoDirectory = path.join(m4bEvidenceDirectory, '.recording-temp');
  await mkdir(videoDirectory, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: videoDirectory, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  const video = page.video();
  const errors = collectBrowserErrors(page);
  await page.goto('http://127.0.0.1:4321/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await page.waitForTimeout(850);
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'work-initial-1440x900.png') });

  const sentinelPoster = page.locator('.portfolio__poster--sentinel');
  await sentinelPoster.hover();
  await expect.poll(() => sentinelPoster.evaluate((element) => getComputedStyle(element).zIndex)).toBe('16');
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'work-hover-1440x900.png') });

  const seoPoster = page.locator('.portfolio__poster--seo-sensei');
  const posterStart = await seoPoster.boundingBox();
  const sceneStart = await page.locator('.portfolio__scene').boundingBox();
  expect(posterStart && sceneStart).toBeTruthy();
  const pointerX = posterStart!.x + posterStart!.width / 2;
  const pointerY = posterStart!.y + posterStart!.height / 2;
  await page.mouse.move(pointerX, pointerY);
  await page.mouse.down();
  await page.mouse.move(pointerX + 34, pointerY + 12, { steps: 3 });
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'exploration-frame-01.png') });
  await page.mouse.move(pointerX + 96, pointerY + 26, { steps: 5 });
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'exploration-frame-02.png') });
  await page.mouse.up();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  const movedPoster = await seoPoster.boundingBox();
  const movedScene = await page.locator('.portfolio__scene').boundingBox();
  expect(movedPoster && movedScene).toBeTruthy();
  expect(movedPoster!.x - posterStart!.x).toBeGreaterThan(55);
  expect(movedPoster!.x).toBeGreaterThanOrEqual(movedScene!.x + 10);
  expect(movedPoster!.x + movedPoster!.width).toBeLessThanOrEqual(movedScene!.x + movedScene!.width - 10);
  expect(movedPoster!.y).toBeGreaterThanOrEqual(movedScene!.y + 10);
  expect(movedPoster!.y + movedPoster!.height).toBeLessThanOrEqual(movedScene!.y + movedScene!.height - 10);
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'work-explored-1440x900.png') });
  const preservedOffset = await seoPoster.evaluate((element) => [
    (element as HTMLElement).style.getPropertyValue('--poster-offset-x'),
    (element as HTMLElement).style.getPropertyValue('--poster-offset-y'),
  ]);

  await seoPoster.click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--seo-sensei')).toHaveAttribute('data-current', 'true');
  await page.waitForTimeout(850);
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'project-seo-sensei-1440x900.png') });
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(seoPoster).toBeFocused();
  await expect.poll(() => seoPoster.evaluate((element) => getComputedStyle(element).translate)).toContain('px');
  expect(await seoPoster.evaluate((element) => [
    (element as HTMLElement).style.getPropertyValue('--poster-offset-x'),
    (element as HTMLElement).style.getPropertyValue('--poster-offset-y'),
  ])).toEqual(preservedOffset);
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'work-return-context-1440x900.png') });

  const sentinelIndex = page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ });
  await sentinelIndex.click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--sentinel')).toHaveAttribute('data-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(sentinelIndex).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  await expect(page.locator('.portfolio__poster--rag-pdf')).toBeFocused();

  await page.locator('.portfolio__poster--rag-pdf').click();
  await seoPoster.focus();
  await expect.poll(() => seoPoster.evaluate((element) => getComputedStyle(element).zIndex)).toBe('16');
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--seo-sensei')).toHaveAttribute('data-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(seoPoster).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  const aperture = page.locator('.portfolio__poster--rag-pdf');
  await aperture.click();
  await sentinelPoster.focus();
  await expect.poll(() => sentinelPoster.evaluate((element) => getComputedStyle(element).zIndex)).toBe('16');
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--sentinel')).toHaveAttribute('data-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(sentinelPoster).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  await aperture.click();
  const sentinelBounds = await sentinelPoster.boundingBox();
  expect(sentinelBounds).toBeTruthy();
  const interruptedX = sentinelBounds!.x + sentinelBounds!.width / 2;
  const interruptedY = sentinelBounds!.y + sentinelBounds!.height / 2;
  await page.mouse.move(interruptedX, interruptedY);
  await page.mouse.down();
  await page.mouse.move(interruptedX + 24, interruptedY + 8, { steps: 2 });
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  await page.mouse.up();
  await page.waitForTimeout(50);
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  expect(errors).toEqual([]);

  await context.close();
  if (video) {
    const recordingPath = path.join(m4bEvidenceDirectory, 'work-exploration-walkthrough.webm');
    const generatedVideoPath = await video.path();
    await video.saveAs(recordingPath);
    await rm(generatedVideoPath, { force: true });
  }
  await rm(videoDirectory, { recursive: true, force: true });
});

test('focused project notes remain discoverable on mobile, tablet, and with reduced motion', async ({ page }) => {
  test.setTimeout(60_000);
  await mkdir(m4bEvidenceDirectory, { recursive: true });
  for (const width of [390, 320]) {
    for (const project of homepageProjects) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/');
      await waitForHydration(page);
      await page.locator('.portfolio__poster--rag-pdf').click();
      await page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(project.title) }).click();
      await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
      const summary = page.locator('.portfolio__project-introduction .portfolio__project-summary');
      await expect(summary).toBeInViewport({ ratio: 0.85 });
      await expect(page.locator('.portfolio__project-introduction .portfolio__reading-label')).toBeVisible();
      await expect(page.getByRole('button', { name: /Back to Work/ })).toBeVisible();
      const sceneHeight = await page.locator('.portfolio__scene').evaluate((element) => element.getBoundingClientRect().height);
      expect(sceneHeight).toBeLessThanOrEqual(470);
      await expectProjectIntroductionInFlow(page);
      if (project.id === 'rag-pdf') {
        await page.screenshot({ path: path.join(m4bEvidenceDirectory, `focused-rag-pdf-${width}x844.png`) });
      }
      await expectNoHorizontalOverflow(page);
    }
  }

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ }).click();
  await expect(page.getByRole('region', { name: 'Sentinel project introduction' })).toBeVisible();
  await expectFocusedArtworkLayout(page, 'sentinel');
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'focused-sentinel-768x1024.png') });
  await expectNoHorizontalOverflow(page);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(page.locator('.portfolio__poster--sentinel')).toHaveCSS('transition-duration', '0s');
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'work-390x844-reduced-motion.png') });
  await page.locator('.portfolio__work-index').getByRole('link', { name: /SEO-Sensei/ }).click();
  await expect(page.locator('.portfolio__poster--seo-sensei')).toHaveCSS('transition-duration', '0s');
  await expect(page.locator('.portfolio__project-introduction .portfolio__project-summary')).toBeInViewport({ ratio: 0.85 });
  await page.screenshot({ path: path.join(m4bEvidenceDirectory, 'focused-seo-sensei-390x844-reduced-motion.png') });
  await expectNoHorizontalOverflow(page);
});

test('project data is unique, evidence-backed, and matched to each selected poster', async ({ page }) => {
  expect(homepageProjects).toHaveLength(3);
  expect(new Set(homepageProjects.map((project) => project.id)).size).toBe(3);
  expect(new Set(homepageProjects.map((project) => project.title)).size).toBe(3);
  expect(new Set(homepageProjects.map((project) => project.sourceUrl)).size).toBe(3);
  expect(new Set(homepageProjects.map((project) => project.artwork)).size).toBe(3);
  for (const project of homepageProjects) {
    expect(project.summary.trim().length).toBeGreaterThan(0);
    expect(project.details.length).toBeGreaterThanOrEqual(1);
    expect(project.details.length).toBeLessThanOrEqual(2);
  }

  const errors = collectBrowserErrors(page);
  for (const viewport of reviewViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await waitForHydration(page);
    await page.locator('.portfolio__poster--rag-pdf').click();
    for (const project of homepageProjects) {
      const trigger = page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(project.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
      await trigger.click();
      await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
      await expect(page.getByRole('heading', { level: 2, name: project.title })).toBeVisible();
      const intro = page.getByRole('region', { name: `${project.title} project introduction` });
      await expect(intro.locator('.portfolio__project-summary')).toHaveText(project.summary);
      await expect(intro.locator('.portfolio__project-details li')).toHaveCount(project.details.length);
      for (let index = 0; index < project.details.length; index += 1) {
        await expect(intro.locator('.portfolio__project-details li').nth(index)).toHaveText(project.details[index]);
      }
      await expect(intro.getByRole('link', { name: new RegExp(`${project.title} source repository`) })).toHaveAttribute('href', project.sourceUrl);
      await expect(intro.getByRole('link', { name: new RegExp(`${project.title} source repository`) })).toHaveAttribute('target', '_blank');
      if (project.caseStudyUrl) {
        await expect(intro.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', project.caseStudyUrl);
      } else {
        await expect(intro.getByRole('link', { name: /View case study/ })).toHaveCount(0);
      }
      await expect(page.locator(`.portfolio__poster--${project.id}`)).toHaveAttribute('data-current', 'true');
      await expectProjectIntroductionInFlow(page);
      await page.keyboard.press('Escape');
      await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
      await expect(trigger).toBeFocused();
    }
  }
  expect(errors).toEqual([]);
});

test('homepage remains navigable without JavaScript and retains the launch indexing gate', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
  await expect(page.locator('.portfolio__descriptor')).toBeVisible();
  for (const project of homepageProjects) {
    const article = page.locator(`#project-${project.id}`);
    await expect(article.getByRole('heading', { name: project.title })).toBeVisible();
    await expect(article.locator('.portfolio__project-summary')).toHaveText(project.summary);
    await expect(article.locator('.portfolio__project-details li')).toHaveCount(project.details.length);
    await expect(article.getByRole('link', { name: new RegExp(`${project.title} source repository`) })).toHaveAttribute('href', project.sourceUrl);
    if (project.caseStudyUrl) {
      await expect(article.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', project.caseStudyUrl);
    }
  }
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
  await page.locator('.portfolio__work-index').getByRole('link', { name: /RAG-PDF/ }).click();
  await expect(page.getByRole('region', { name: 'RAG-PDF project introduction' })).toBeVisible();
  await expect(page.locator('.portfolio__poster--rag-pdf')).toHaveCSS('transition-duration', '0s');
  await expectProjectIntroductionInFlow(page);
  await expectNoHorizontalOverflow(page);
});

test('captures evidence-backed project introductions and responsive lower-page layouts', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = collectBrowserErrors(page);
  await mkdir(evidenceDirectory, { recursive: true });
  for (const viewport of reviewViewports) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await waitForHydration(page);
    await page.locator('.portfolio__poster--rag-pdf').click();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await page.waitForTimeout(850);
    for (const project of homepageProjects) {
      const trigger = page.locator(`.portfolio__poster--${project.id}`);
      await trigger.click();
      await expect(page.getByRole('region', { name: `${project.title} project introduction` })).toBeVisible();
      await page.waitForTimeout(450);
      await expectFocusedArtworkLayout(page, project.id);
      await expectProjectIntroductionInFlow(page);
      await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
      await page.screenshot({
        path: path.join(evidenceDirectory, `project-${project.id}-${viewport.label}-full.png`),
        fullPage: true,
      });
      await page.keyboard.press('Escape');
      await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
      await expect(trigger).toBeFocused();
    }

    if (viewport.width === 1440 || viewport.width === 390) {
      const about = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' });
      await about.click();
      await expect(page).toHaveURL(/#about$/);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      await page.screenshot({ path: path.join(evidenceDirectory, `about-contact-${viewport.label}-full.png`), fullPage: true });
    }
    await expectNoHorizontalOverflow(page);
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await page.locator('.portfolio__poster--sentinel').click();
  await expect(page.locator('.portfolio__poster--sentinel')).toHaveCSS('transition-duration', '0s');
  await expect(page.getByRole('region', { name: 'Sentinel project introduction' })).toBeVisible();
  await expectProjectIntroductionInFlow(page);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  });
  await page.screenshot({ path: path.join(evidenceDirectory, 'project-sentinel-390x844-reduced-motion-full.png'), fullPage: true });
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
