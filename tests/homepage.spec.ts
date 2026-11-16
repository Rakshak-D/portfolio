import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { homepageProjects } from '../src/data/homepage';

const evidenceDirectory = path.join(process.cwd(), 'test-results', 'evidence', 'homepage');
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

async function waitForVisibleHandoffCut(page: Page) {
  await page.waitForFunction(() => [...document.querySelectorAll('.portfolio__framebreak-cut path')].some((path) => {
    const style = getComputedStyle(path);
    const animation = path.getAnimations().find((candidate) => candidate instanceof CSSAnimation && candidate.animationName === 'framebreak-handoff-cut');
    return style.display !== 'none' && Number.parseFloat(style.opacity) > 0 && Number.parseFloat(style.strokeDashoffset) < 1 && animation?.playState === 'running';
  }));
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
  // Allow fractional grid/font metrics to round differently across browser platforms.
  expect(bounds!.y).toBeGreaterThanOrEqual(scene!.y + scene!.height - 2.5);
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
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' })).toHaveAttribute('href', '#work-index');
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about');
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
    await expect(page.getByRole('navigation', { name: 'Professional contact links' }).getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/Rakshak-D');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await expect(page).toHaveTitle('Rakshak D — AI/ML student');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Personal portfolio of Rakshak D, a final-year B.E. AI/ML student interested in retrieval systems, language models, and agents.',
    );
    await expect(page.getByText(/Framebreak|Kinetic Atlas|design-only visual study|M3A|M2C/i)).toHaveCount(0);
    for (const title of ['RAG-PDF', 'SEO-Sensei', 'AURA']) {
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
  await expect(aperture).toHaveAccessibleName('Explore Work through RAG-PDF artwork');
  await aperture.click();
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(aperture).toBeFocused();
  await expect(page.locator('.portfolio__poster--aura')).toHaveCSS('opacity', '1');
  await expect(page.locator('.portfolio__poster--seo-sensei')).toHaveCSS('opacity', '1');
  await expect(apertureSvg).toHaveCount(1);
  await expectNoHorizontalOverflow(page);

  const auraIndex = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
  await auraIndex.click();
  const focusRegion = page.getByRole('region', { name: 'AURA', exact: true });
  await expect(scene).toHaveAttribute('data-state', 'project');
  await expect(focusRegion).toBeFocused();
  await expect(focusRegion).toBeInViewport({ ratio: 0.5 });
  await expect(page.getByRole('heading', { level: 2, name: 'AURA' })).toBeVisible();
  await expect(page.locator('.portfolio__poster--aura svg')).toHaveCount(1);
  await expect(page.getByText(/design-only visual study/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);

  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(auraIndex).toBeFocused();
  await expect(auraIndex).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  expect(errors).toEqual([]);
});

test('Framebreak handoff traces the featured cut into Work and settles safely when interrupted', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);

  const scene = page.locator('.portfolio__scene');
  const home = page.locator('.portfolio-home');
  const aperture = page.locator('.portfolio__poster--rag-pdf');
  await expect(home).not.toHaveAttribute('data-handoff', 'active');
  await expect(scene.locator('.portfolio__framebreak-cut')).toHaveCount(0);

  await aperture.click();
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(home).toHaveAttribute('data-handoff', 'active');
  const cutPath = scene.locator('.portfolio__framebreak-cut-desktop');
  await expect(cutPath).toBeVisible();
  await page.waitForFunction(() => {
    const path = document.querySelector<SVGPathElement>('.portfolio__framebreak-cut-desktop');
    const animation = path?.getAnimations().find((candidate) => candidate instanceof CSSAnimation && candidate.animationName === 'framebreak-handoff-cut');
    return Boolean(animation && animation.currentTime !== null && Number(animation.currentTime) >= 440);
  });
  const drawProgress = await cutPath.evaluate((path) => Number.parseFloat(getComputedStyle(path).strokeDashoffset));
  expect(drawProgress).toBeLessThan(1);
  expect(drawProgress).toBeGreaterThanOrEqual(0);

  // The static index remains usable during the cut; selecting there cancels the transient layer.
  const auraIndex = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
  await auraIndex.click();
  await expect(scene).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--aura')).toHaveAttribute('data-current', 'true');
  await expect(home).not.toHaveAttribute('data-handoff', 'active');
  await expect(scene.locator('.portfolio__framebreak-cut')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(auraIndex).toBeFocused();
  await expect(home).not.toHaveAttribute('data-handoff', 'active');

  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  await expect(home).not.toHaveAttribute('data-handoff', 'active');

  await aperture.click();
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(home).toHaveAttribute('data-handoff', 'active');
  await expect(aperture).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'identity');
  await expect(aperture).toBeFocused();
  await expect(home).not.toHaveAttribute('data-handoff', 'active');

  const workNavigation = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' });
  const staticLayoutBefore = await page.evaluate(() => {
    const sceneElement = document.querySelector<HTMLElement>('.portfolio__scene');
    const indexElement = document.querySelector<HTMLElement>('.portfolio__work-index');
    return {
      sceneHeight: sceneElement?.offsetHeight,
      indexTop: indexElement?.offsetTop,
      indexHeight: indexElement?.offsetHeight,
      documentHeight: document.body.scrollHeight,
    };
  });
  await workNavigation.click();
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(home).toHaveAttribute('data-handoff', 'active');
  await expect(home).not.toHaveAttribute('data-handoff', 'active');
  await expect(scene.locator('.portfolio__framebreak-cut')).toHaveCount(0);
  const staticLayoutAfter = await page.evaluate(() => {
    const sceneElement = document.querySelector<HTMLElement>('.portfolio__scene');
    const indexElement = document.querySelector<HTMLElement>('.portfolio__work-index');
    return {
      sceneHeight: sceneElement?.offsetHeight,
      indexTop: indexElement?.offsetTop,
      indexHeight: indexElement?.offsetHeight,
      documentHeight: document.body.scrollHeight,
    };
  });
  expect(staticLayoutAfter).toEqual(staticLayoutBefore);

  // Re-entering the current Work state and direct URL-derived returns do not replay the handoff.
  await workNavigation.click();
  await expect(home).not.toHaveAttribute('data-handoff', 'active');
  await page.goto('/?project=aura#work-index');
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(page.locator('.portfolio__poster--aura')).toHaveAttribute('data-current', 'true');
  await expect(home).not.toHaveAttribute('data-handoff', 'active');
});

test('Framebreak handoff adapts to mobile and resolves immediately for reduced motion', async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await waitForHydration(page);
    await page.locator('.portfolio__poster--rag-pdf').click();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await waitForVisibleHandoffCut(page);
    await expect(page.locator(width < 371 ? '.portfolio__framebreak-cut-narrow' : '.portfolio__framebreak-cut-mobile')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await waitForHydration(page);
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await waitForVisibleHandoffCut(page);
  await expect(page.locator('.portfolio__framebreak-cut-tablet')).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForHydration(page);
  const home = page.locator('.portfolio-home');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(home).not.toHaveAttribute('data-handoff', 'active');
  await expect(page.locator('.portfolio__framebreak-cut')).toHaveCount(0);
  await expect(page.locator('.portfolio__poster--rag-pdf')).toHaveCSS('transition-duration', '0s');
  await expectNoHorizontalOverflow(page);
});

test('Framebreak incision connects the settled D to the poster field without clipping its descriptor', async ({ page }) => {
  for (const viewport of reviewViewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await waitForHydration(page);

    const nameTransition = page.evaluate(() => new Promise<void>((resolve) => {
      const name = document.querySelector('.portfolio__name');
      if (!name) throw new Error('Identity wordmark is missing');
      const onTransitionEnd = (event: Event) => {
        if ((event as TransitionEvent).propertyName !== 'font-size') return;
        name.removeEventListener('transitionend', onTransitionEnd);
        resolve();
      };
      name.addEventListener('transitionend', onTransitionEnd);
    }));

    await page.locator('.portfolio__poster--rag-pdf').click();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await nameTransition;

    const geometry = await page.evaluate(() => {
      const scene = document.querySelector('.portfolio__scene');
      const svg = document.querySelector('.portfolio__framebreak-cut');
      const path = [...document.querySelectorAll('.portfolio__framebreak-cut path')]
        .find((candidate) => getComputedStyle(candidate).display !== 'none');
      const identityD = document.querySelector('.portfolio__initial');
      const descriptor = document.querySelector('.portfolio__descriptor');
      const aura = document.querySelector('.portfolio__poster--aura');
      const index = document.querySelector('.portfolio__work-index a[aria-current="true"]');
      if (!(scene && svg && path instanceof SVGPathElement && identityD && descriptor && aura && index)) {
        throw new Error('Framebreak handoff geometry is incomplete');
      }
      const handoffAnimation = path.getAnimations().find((candidate) => candidate instanceof CSSAnimation && candidate.animationName === 'framebreak-handoff-cut');
      if (handoffAnimation) {
        handoffAnimation.pause();
        handoffAnimation.currentTime = 620;
      }
      const transform = path.getScreenCTM();
      if (!transform) throw new Error('Framebreak path has no screen transform');
      const pathLength = path.getTotalLength();
      const toScreen = (fraction: number) => {
        const point = path.getPointAtLength(pathLength * fraction);
        const screenPoint = new DOMPoint(point.x, point.y).matrixTransform(transform);
        return { x: screenPoint.x, y: screenPoint.y };
      };
      const sceneBounds = scene.getBoundingClientRect();
      const dBounds = identityD.getBoundingClientRect();
      const descriptorBounds = descriptor.getBoundingClientRect();
      const descriptorRange = document.createRange();
      descriptorRange.selectNodeContents(descriptor);
      const descriptorText = [...descriptorRange.getClientRects()].map((rect) => ({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }));
      path.style.pointerEvents = 'stroke';
      const paintedSamples = Array.from({ length: 17 }, (_, index) => {
        const point = toScreen((index + 1) / 18);
        return document.elementsFromPoint(point.x, point.y).includes(path);
      });
      path.style.pointerEvents = 'none';
      const auraBounds = aura.getBoundingClientRect();
      const posterBounds = [...document.querySelectorAll('.portfolio__poster')].map((poster) => {
        const bounds = poster.getBoundingClientRect();
        return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom };
      });
      return {
        scene: { left: sceneBounds.left, right: sceneBounds.right, top: sceneBounds.top, bottom: sceneBounds.bottom },
        sceneOverflow: getComputedStyle(scene).overflow,
        d: { left: dBounds.left, right: dBounds.right, top: dBounds.top, bottom: dBounds.bottom },
        descriptor: { left: descriptorBounds.left, right: descriptorBounds.right, top: descriptorBounds.top, bottom: descriptorBounds.bottom },
        descriptorText,
        aura: { left: auraBounds.left, right: auraBounds.right, top: auraBounds.top, bottom: auraBounds.bottom },
        posters: posterBounds,
        start: toScreen(0),
        end: toScreen(1),
        samples: [.25, .5, .75, 1].map(toScreen),
        pathStrokeWidth: Number.parseFloat(getComputedStyle(path).strokeWidth),
        paintedSamples,
        descriptorSamples: Array.from({ length: 101 }, (_, index) => toScreen(index / 100)),
      };
    });
    expect(geometry.start.x).toBeGreaterThanOrEqual(geometry.d.left - 5);
    expect(geometry.start.x).toBeLessThanOrEqual(geometry.d.right + 5);
    expect(geometry.start.y).toBeGreaterThanOrEqual(geometry.d.top - 5);
    expect(geometry.start.y).toBeLessThanOrEqual(geometry.d.bottom + 5);
    expect(geometry.pathStrokeWidth).toBeGreaterThan(0);
    expect(geometry.pathStrokeWidth).toBeLessThanOrEqual(10);
    const strokeRadius = geometry.pathStrokeWidth / 2;
    expect(geometry.samples.some((point) => geometry.posters.some((poster) => {
      // Test the painted stroke footprint. At 320px its centerline stops 2.93px
      // from the rotated AURA poster edge while the existing 7px stroke reaches it.
      const dx = Math.max(poster.left - point.x, 0, point.x - poster.right);
      const dy = Math.max(poster.top - point.y, 0, point.y - poster.bottom);
      return Math.hypot(dx, dy) <= strokeRadius;
    }))).toBeTruthy();
    expect(geometry.end.x).toBeGreaterThanOrEqual(geometry.aura.left - 8);
    expect(geometry.end.x).toBeLessThanOrEqual(geometry.aura.right + 8);
    expect(geometry.end.y).toBeGreaterThanOrEqual(geometry.aura.top - 8);
    expect(geometry.end.y).toBeLessThanOrEqual(geometry.aura.bottom + 8);
    expect(geometry.end.y).toBeLessThan(geometry.scene.bottom - 8);
    expect(geometry.sceneOverflow).toBe(viewport.width <= 700 ? 'visible' : 'hidden');

    if (viewport.width <= 700) {
      expect(geometry.descriptorSamples.every((point) => geometry.descriptorText.every((line) => point.x < line.left - 4
        || point.x > line.right + 4
        || point.y < line.top - 4
        || point.y > line.bottom + 4))).toBeTruthy();
      expect(geometry.paintedSamples.every(Boolean)).toBeTruthy();
    }

    await expectNoHorizontalOverflow(page);
  }
});

test('poster ink registers on Work entry and responds to hover and keyboard focus without changing selection behavior', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);

  const scene = page.locator('.portfolio__scene');
  const ragPoster = page.locator('.portfolio__poster--rag-pdf');
  await ragPoster.click();
  await expect(scene).toHaveAttribute('data-state', 'work');

  const plates = page.locator('.portfolio__scene[data-state="work"] .portfolio__poster .poster-plate');
  await expect.poll(() => plates.evaluateAll((elements) => elements.filter((plate) => (
    plate.getAnimations().some((animation) => (
      animation instanceof CSSAnimation && animation.animationName === 'atlas-ink-registration'
    ))
  )).length), { intervals: [20, 50, 100], timeout: 3_000 }).toBe(14);

  const registration = await plates.evaluateAll((elements) => elements.map((plate) => {
    const animations = plate.getAnimations().filter((animation) => (
      animation instanceof CSSAnimation && animation.animationName === 'atlas-ink-registration'
    ));
    const animation = animations[0];
    const effect = animation?.effect instanceof KeyframeEffect ? animation.effect : null;
    const keyframes = effect?.getKeyframes() ?? [];
    const entryTransform = keyframes.find((frame) => frame.offset === 0)?.transform;
    const finalTransform = keyframes.find((frame) => frame.offset === 1)?.transform;
    const entryMatrix = new DOMMatrixReadOnly(typeof entryTransform === 'string' ? entryTransform : 'none');
    const finalMatrix = new DOMMatrixReadOnly(typeof finalTransform === 'string' ? finalTransform : 'none');
    const timing = effect?.getComputedTiming();
    const poster = plate.closest('.portfolio__poster');
    const posterClass = poster && Array.from(poster.classList).find((name) => name.startsWith('portfolio__poster--'));
    return {
      poster: posterClass ?? '',
      plate: plate.getAttribute('data-ink-plate') ?? '',
      animationCount: animations.length,
      animationName: animation instanceof CSSAnimation ? animation.animationName : '',
      delay: typeof timing?.delay === 'number' ? timing.delay : null,
      duration: typeof timing?.duration === 'number' ? timing.duration : null,
      entryX: entryMatrix.m41,
      entryY: entryMatrix.m42,
      finalX: finalMatrix.m41,
      finalY: finalMatrix.m42,
    };
  }));
  expect(new Set(registration.map((sample) => sample.poster))).toEqual(new Set([
    'portfolio__poster--rag-pdf',
    'portfolio__poster--aura',
    'portfolio__poster--seo-sensei',
  ]));
  expect(new Set(registration.map((sample) => sample.plate)).size).toBe(14);
  expect(registration.every((sample) => sample.animationCount === 1 && sample.animationName === 'atlas-ink-registration')).toBe(true);
  expect(registration.every((sample) => sample.delay !== null && sample.duration !== null && sample.duration > 0)).toBe(true);
  expect(registration.every((sample) => Math.hypot(sample.entryX, sample.entryY) > 2)).toBe(true);
  expect(registration.every((sample) => Math.hypot(sample.finalX, sample.finalY) < 0.01)).toBe(true);
  const firstDelayByPoster = Array.from(new Set(registration.map((sample) => sample.poster)))
    .map((poster) => Math.min(...registration.filter((sample) => sample.poster === poster).map((sample) => sample.delay ?? 0)));
  expect(Math.max(...firstDelayByPoster) - Math.min(...firstDelayByPoster)).toBeGreaterThanOrEqual(40);

  await page.waitForFunction(() => Array.from(document.querySelectorAll('.poster-plate')).every((plate) => (
    plate.getAnimations().filter((animation) => animation instanceof CSSAnimation && animation.animationName === 'atlas-ink-registration')
      .every((animation) => animation.playState === 'finished')
  )));
  const settled = await page.locator('.poster-plate').evaluateAll((plates) => plates.map((plate) => {
    const transform = new DOMMatrixReadOnly(getComputedStyle(plate).transform);
    return Math.hypot(transform.m41, transform.m42);
  }));
  expect(settled.every((distance) => distance < 0.01)).toBe(true);

  for (const [projectId, plateId] of [
    ['rag-pdf', 'rag-coral'],
    ['aura', 'aura-routine'],
    ['seo-sensei', 'seo-lilac'],
  ]) {
    await page.locator('.portfolio__poster--' + projectId).hover();
    await expect.poll(() => page.locator('[data-ink-plate="' + plateId + '"]').evaluate((plate) => {
      const transform = new DOMMatrixReadOnly(getComputedStyle(plate).transform);
      return Math.hypot(transform.m41, transform.m42);
    })).toBeGreaterThan(0.5);
  }

  const auraPoster = page.locator('.portfolio__poster--aura');
  const seoPoster = page.locator('.portfolio__poster--seo-sensei');
  await page.keyboard.press('Tab');
  await expect(seoPoster).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(auraPoster).toBeFocused();
  await expect.poll(() => auraPoster.locator('[data-ink-plate="aura-routine"]').evaluate((plate) => {
    const transform = new DOMMatrixReadOnly(getComputedStyle(plate).transform);
    return Math.hypot(transform.m41, transform.m42);
  })).toBeGreaterThan(0.5);
  await page.keyboard.press('Enter');
  await expect(scene).toHaveAttribute('data-state', 'project');
  await expect(auraPoster).toHaveAttribute('data-current', 'true');
  await expect(page.getByRole('region', { name: 'AURA', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(auraPoster).toBeFocused();
});

test('poster registration pauses during pointer exploration without selecting the dragged artwork', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await page.waitForFunction(() => {
    const plate = document.querySelector('[data-ink-plate="seo-coral"]');
    return plate?.getAnimations().some((animation) => (
      animation instanceof CSSAnimation
      && animation.animationName === 'atlas-ink-registration'
      && animation.playState === 'running'
    )) ?? false;
  });

  const poster = page.locator('.portfolio__poster--seo-sensei');
  const bounds = await poster.boundingBox();
  expect(bounds).toBeTruthy();
  const x = bounds!.x + bounds!.width / 2;
  const y = bounds!.y + bounds!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 14, { steps: 3 });
  await expect(poster).toHaveAttribute('data-exploring', 'true');
  await expect.poll(() => poster.locator('.poster-plate').evaluateAll((plates) => {
    const active = plates.flatMap((plate) => plate.getAnimations()).filter((animation) => (
      animation instanceof CSSAnimation
      && animation.animationName === 'atlas-ink-registration'
      && animation.playState !== 'finished'
    ));
    return active.length > 0 && active.every((animation) => animation.playState === 'paused');
  })).toBe(true);

  await page.mouse.up();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(poster).toHaveAttribute('data-exploring', 'false');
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
    await expect(page.locator('.portfolio__project-introduction').getByRole('link', { name: /View source on GitHub/ })).toHaveCount(0);
    await expect(page.locator('.portfolio__project-introduction').getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/seo-sensei');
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

  const aura = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
  await aura.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  const intro = page.getByRole('region', { name: 'AURA project introduction' });
  await expect(intro.locator('.portfolio__project-summary')).toHaveText(homepageProjects.find((project) => project.id === 'aura')!.summary);
  await expect(intro.locator('.portfolio__project-details li')).toHaveCount(2);
  await expect(intro.getByRole('link', { name: /View source on GitHub/ })).toHaveCount(0);
  await expect(intro.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', '/work/aura');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(aura).toBeFocused();
});

test('desktop poster exploration is bounded, suppresses drag clicks, and preserves field context', async ({ browser }) => {
  test.setTimeout(60_000);
  await mkdir(evidenceDirectory, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = collectBrowserErrors(page);
  await page.goto('http://127.0.0.1:4321/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await page.waitForTimeout(850);
  await page.screenshot({ path: path.join(evidenceDirectory, 'work-initial-1440x900.png') });

  const auraPoster = page.locator('.portfolio__poster--aura');
  await auraPoster.hover();
  await expect.poll(() => auraPoster.evaluate((element) => getComputedStyle(element).zIndex)).toBe('16');
  await page.screenshot({ path: path.join(evidenceDirectory, 'work-hover-1440x900.png') });

  const seoPoster = page.locator('.portfolio__poster--seo-sensei');
  const posterStart = await seoPoster.boundingBox();
  const sceneStart = await page.locator('.portfolio__scene').boundingBox();
  expect(posterStart && sceneStart).toBeTruthy();
  const pointerX = posterStart!.x + posterStart!.width / 2;
  const pointerY = posterStart!.y + posterStart!.height / 2;
  await page.mouse.move(pointerX, pointerY);
  await page.mouse.down();
  await page.mouse.move(pointerX + 34, pointerY + 12, { steps: 3 });
  await page.screenshot({ path: path.join(evidenceDirectory, 'exploration-frame-01.png') });
  await page.mouse.move(pointerX + 96, pointerY + 26, { steps: 5 });
  await page.screenshot({ path: path.join(evidenceDirectory, 'exploration-frame-02.png') });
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
  await page.screenshot({ path: path.join(evidenceDirectory, 'work-explored-1440x900.png') });
  const preservedOffset = await seoPoster.evaluate((element) => [
    (element as HTMLElement).style.getPropertyValue('--poster-offset-x'),
    (element as HTMLElement).style.getPropertyValue('--poster-offset-y'),
  ]);

  await seoPoster.click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--seo-sensei')).toHaveAttribute('data-current', 'true');
  await page.waitForTimeout(850);
  await page.screenshot({ path: path.join(evidenceDirectory, 'project-seo-sensei-1440x900.png') });
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(seoPoster).toBeFocused();
  await expect.poll(() => seoPoster.evaluate((element) => getComputedStyle(element).translate)).toContain('px');
  expect(await seoPoster.evaluate((element) => [
    (element as HTMLElement).style.getPropertyValue('--poster-offset-x'),
    (element as HTMLElement).style.getPropertyValue('--poster-offset-y'),
  ])).toEqual(preservedOffset);
  await page.screenshot({ path: path.join(evidenceDirectory, 'work-return-context-1440x900.png') });

  const auraIndex = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
  await auraIndex.click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--aura')).toHaveAttribute('data-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(auraIndex).toBeFocused();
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
  await auraPoster.focus();
  await expect.poll(() => auraPoster.evaluate((element) => getComputedStyle(element).zIndex)).toBe('16');
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(page.locator('.portfolio__poster--aura')).toHaveAttribute('data-current', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(auraPoster).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  await aperture.click();
  const auraBounds = await auraPoster.boundingBox();
  expect(auraBounds).toBeTruthy();
  const interruptedX = auraBounds!.x + auraBounds!.width / 2;
  const interruptedY = auraBounds!.y + auraBounds!.height / 2;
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
});

test('focused project notes remain discoverable on mobile, tablet, and with reduced motion', async ({ page }) => {
  test.setTimeout(60_000);
  await mkdir(evidenceDirectory, { recursive: true });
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
        await page.screenshot({ path: path.join(evidenceDirectory, `focused-rag-pdf-${width}x844.png`) });
      }
      await expectNoHorizontalOverflow(page);
    }
  }

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ }).click();
  await expect(page.getByRole('region', { name: 'AURA project introduction' })).toBeVisible();
  await expectFocusedArtworkLayout(page, 'aura');
  await page.screenshot({ path: path.join(evidenceDirectory, 'focused-aura-768x1024.png') });
  await expectNoHorizontalOverflow(page);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForHydration(page);
  await page.locator('.portfolio__poster--rag-pdf').click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(page.locator('.portfolio__poster--aura')).toHaveCSS('transition-duration', '0s');
  await page.screenshot({ path: path.join(evidenceDirectory, 'work-390x844-reduced-motion.png') });
  await page.locator('.portfolio__work-index').getByRole('link', { name: /SEO-Sensei/ }).click();
  await expect(page.locator('.portfolio__poster--seo-sensei')).toHaveCSS('transition-duration', '0s');
  await expect(page.locator('.portfolio__project-introduction .portfolio__project-summary')).toBeInViewport({ ratio: 0.85 });
  await page.screenshot({ path: path.join(evidenceDirectory, 'focused-seo-sensei-390x844-reduced-motion.png') });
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
      await expect(intro.getByRole('link', { name: /View source on GitHub/ })).toHaveCount(0);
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
    await expect(article.getByRole('link', { name: /View source on GitHub/ })).toHaveCount(0);
    if (project.caseStudyUrl) {
      await expect(article.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', project.caseStudyUrl);
    }
  }
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible();
  await page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ }).click();
  await expect(page).toHaveURL(/#project-aura$/);
  await expect(page.locator('#project-aura').getByRole('heading', { name: 'AURA' })).toBeVisible();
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
  await expect(page.locator('.poster-plate')).toHaveCount(14);
  const plateMotion = await page.locator('.poster-plate').evaluateAll((plates) => plates.map((plate) => {
    const transform = new DOMMatrixReadOnly(getComputedStyle(plate).transform);
    return {
      distance: Math.hypot(transform.m41, transform.m42),
      active: plate.getAnimations().some((animation) => animation instanceof CSSAnimation && animation.animationName === 'atlas-ink-registration'),
    };
  }));
  expect(plateMotion.every(({ distance, active }) => distance < 0.01 && !active)).toBe(true);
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
  await page.locator('.portfolio__poster--aura').click();
  await expect(page.locator('.portfolio__poster--aura')).toHaveCSS('transition-duration', '0s');
  await expect(page.getByRole('region', { name: 'AURA project introduction' })).toBeVisible();
  await expectProjectIntroductionInFlow(page);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  });
  await page.screenshot({ path: path.join(evidenceDirectory, 'project-aura-390x844-reduced-motion-full.png'), fullPage: true });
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
