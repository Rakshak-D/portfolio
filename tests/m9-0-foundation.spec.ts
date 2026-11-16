import { expect, test } from '@playwright/test';

const homeViewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 844 },
] as const;

const caseStudyRoot = ':is(.aura-study, .rag-study, .sentinel-study, .seo-study)';
const caseStudySkip = ':is(.aura-study__skip, .rag-study__skip, .sentinel-study__skip, .seo-study__skip)';
const caseStudyCoverActions = ':is(.aura-study__cover-links a, .rag-study__opening-links a, .sentinel-study__cover-links a, .seo-study__hero-links a)';
const caseStudyOverviewLinks = ':is(.aura-study__overview-links a, .rag-study__overview-links a, .sentinel-study__overview-links a, .seo-study__overview-links a)';
const caseStudyClosingLinks = ':is(.aura-study__closing a, .rag-study__closing a, .sentinel-study__closing a, .seo-study__closing a)';

type Rect = { left: number; right: number; top: number; bottom: number };

function rectGap(a: Rect, b: Rect) {
  const horizontal = Math.max(0, a.left - b.right, b.left - a.right);
  const vertical = Math.max(0, a.top - b.bottom, b.top - a.bottom);
  return Math.hypot(horizontal, vertical);
}

function rgbChannels(color: string) {
  const matches = color.match(/[\d.]+/g);
  if (!matches || matches.length < 3) throw new Error(`Unsupported computed color: ${color}`);
  return matches.slice(0, 3).map(Number);
}

function luminance(color: string) {
  const channels = rgbChannels(color).map((value) => {
    const normalized = value / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first: string, second: string) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test('identity text and the integrated Explore Work control remain clear at every viewport', async ({ page }) => {
  const failures: string[] = [];

  for (const viewport of homeViewports) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');

    const geometry = await page.evaluate(() => {
      const get = (selector: string) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) throw new Error(`Missing geometry target: ${selector}`);
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, right, top, bottom } = range.getBoundingClientRect();
        return { left, right, top, bottom };
      };
      const poster = document.querySelector<HTMLElement>('.portfolio__poster--rag-pdf');
      const cue = document.querySelector<HTMLElement>('.portfolio__aperture-cue');
      if (!poster || !cue) throw new Error('The RAG-PDF poster and its integrated CTA must exist.');
      const posterRect = poster.getBoundingClientRect();
      const cueRect = cue.getBoundingClientRect();
      return {
        name: get('.portfolio__name'),
        descriptor: get('.portfolio__descriptor'),
        statement: get('.portfolio__identity-statement'),
        poster: { left: posterRect.left, right: posterRect.right, top: posterRect.top, bottom: posterRect.bottom },
        cue: { left: cueRect.left, right: cueRect.right, top: cueRect.top, bottom: cueRect.bottom },
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        cueInsidePoster: poster.contains(cue),
        cueAccessibleName: poster.getAttribute('aria-label'),
      };
    });

    for (const [label, textRect] of Object.entries({
      name: geometry.name,
      descriptor: geometry.descriptor,
      identityStatement: geometry.statement,
    })) {
      const posterGap = rectGap(textRect, geometry.poster);
      const cueGap = rectGap(textRect, geometry.cue);
      if (posterGap < 24) failures.push(`${viewport.width}x${viewport.height} ${label}→poster ${posterGap.toFixed(2)}px`);
      if (cueGap < 24) failures.push(`${viewport.width}x${viewport.height} ${label}→Explore Work ${cueGap.toFixed(2)}px`);
    }

    expect(geometry.cueInsidePoster, 'Only the intentional poster-integrated CTA may intersect its own artwork.').toBe(true);
    expect(geometry.cueAccessibleName).toBe('Explore Work through RAG-PDF artwork');
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.poster.left).toBeGreaterThanOrEqual(0);
    expect(geometry.poster.right).toBeLessThanOrEqual(geometry.viewportWidth);

    const poster = page.locator('.portfolio__poster--rag-pdf');
    await poster.focus();
    await expect(poster).toBeFocused();
    const focusedGeometry = await poster.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom },
        filter: getComputedStyle(element).filter,
      };
    });
    const glowExpandedPoster = {
      left: focusedGeometry.rect.left - 5,
      right: focusedGeometry.rect.right + 5,
      top: focusedGeometry.rect.top - 5,
      bottom: focusedGeometry.rect.bottom + 5,
    };
    expect(focusedGeometry.filter).toContain('drop-shadow');
    for (const [label, textRect] of Object.entries({
      name: geometry.name,
      descriptor: geometry.descriptor,
      identityStatement: geometry.statement,
    })) {
      const gap = rectGap(textRect, glowExpandedPoster);
      if (gap < 24) failures.push(`${viewport.width}x${viewport.height} focused ${label}→poster glow ${gap.toFixed(2)}px`);
    }
  }

  expect(failures, 'Independent hero text/control and poster bounds require 24px clearance.').toEqual([]);
});

test('320px identity statement keeps editorial line lengths without breaking its compound word', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  const layout = await page.evaluate(() => {
    const statement = document.querySelector<HTMLElement>('.portfolio__identity-statement');
    const poster = document.querySelector<HTMLElement>('.portfolio__poster--rag-pdf');
    if (!statement || !poster) throw new Error('Identity statement and RAG-PDF poster are required.');

    const text = statement.textContent ?? '';
    const range = document.createRange();
    range.selectNodeContents(statement);
    const lineTops = [...new Set(Array.from(range.getClientRects()).map((rect) => Math.round(rect.top * 2) / 2))];
    const wordRanges = [...text.matchAll(/\S+/g)].map(({ 0: word, index = 0 }) => {
      const textNode = Array.from(statement.childNodes).find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.includes(word));
      if (!textNode) throw new Error(`Could not locate statement word: ${word}`);
      const start = textNode.textContent!.indexOf(word);
      const wordRange = document.createRange();
      wordRange.setStart(textNode, start);
      wordRange.setEnd(textNode, start + word.length);
      return { word, top: Math.round(wordRange.getBoundingClientRect().top * 2) / 2, fragments: wordRange.getClientRects().length, index };
    });
    const lastLineTop = Math.max(...wordRanges.map((item) => item.top));
    const finalLineWords = wordRanges.filter((item) => item.top === lastLineTop).length;
    const statementRect = range.getBoundingClientRect();
    const posterRect = poster.getBoundingClientRect();
    const gap = Math.max(0, statementRect.left - posterRect.right, posterRect.left - statementRect.right, statementRect.top - posterRect.bottom, posterRect.top - statementRect.bottom);

    return {
      lineCount: lineTops.length,
      finalLineWords,
      compoundFragments: wordRanges.find((item) => item.word === 'language-model')?.fragments,
      statementGap: gap,
      fontSize: Number.parseFloat(getComputedStyle(statement).fontSize),
      documentOverflow: document.documentElement.scrollWidth > innerWidth,
    };
  });

  expect(layout.lineCount, 'At 320px the identity statement should use five or six readable lines.').toBeGreaterThanOrEqual(5);
  expect(layout.lineCount, 'The statement should not be constrained into an excessively narrow column.').toBeLessThanOrEqual(6);
  expect(layout.finalLineWords, 'The final line should not be an isolated single word.').toBeGreaterThan(1);
  expect(layout.compoundFragments, 'The language-model compound should remain on one line.').toBe(1);
  expect(layout.statementGap, 'The full statement text must remain at least 24px clear of the poster.').toBeGreaterThanOrEqual(24);
  expect(layout.fontSize).toBeGreaterThanOrEqual(16);
  expect(layout.documentOverflow).toBe(false);
});

test('Work posters clear the name, descriptor, and independent controls at rest, hover, and focus', async ({ page }) => {
  const failures: string[] = [];

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion });
    for (const viewport of homeViewports) {
      await page.setViewportSize(viewport);
      await page.goto('/#work-index');
      await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
      await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
      await page.evaluate(() => document.fonts.ready);

      for (const projectId of ['rag-pdf', 'aura', 'seo-sensei']) {
        const poster = page.locator(`.portfolio__poster--${projectId}`);
        await expect(poster).toBeVisible();

        for (const pose of ['resting', 'hovered', 'focused'] as const) {
          if (pose === 'hovered') {
            await poster.hover();
          } else if (pose === 'focused') {
            await page.mouse.move(0, 0);
            await poster.focus();
            await expect(poster).toBeFocused();
          }
          const geometry = await page.evaluate((id) => {
            const rect = (selector: string) => {
              const element = document.querySelector<HTMLElement>(selector);
              if (!element) throw new Error(`Missing Work geometry target: ${selector}`);
              const bounds = element.getBoundingClientRect();
              return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom };
            };
            const textRect = (selector: string) => {
              const element = document.querySelector<HTMLElement>(selector);
              if (!element) throw new Error(`Missing Work text geometry target: ${selector}`);
              const range = document.createRange();
              range.selectNodeContents(element);
              const bounds = range.getBoundingClientRect();
              return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom };
            };
            const poster = document.querySelector<HTMLElement>(`.portfolio__poster--${id}`);
            if (!poster) throw new Error(`Missing Work poster: ${id}`);
            const bounds = poster.getBoundingClientRect();
            // Use the outermost focus-ring edge: the outline and paper halo overlap rather than adding together.
            const style = getComputedStyle(poster);
            const outlineExtent = Number.parseFloat(style.outlineWidth) + Math.max(0, Number.parseFloat(style.outlineOffset));
            const haloSpread = Number.parseFloat(style.boxShadow.match(/0px 0px 0px ([\d.]+)px/)?.[1] ?? '0');
            const focusInflation = poster.matches(':focus-visible') ? Math.max(outlineExtent, haloSpread) : 0;
            return {
              name: textRect('.portfolio__name'),
              descriptor: textRect('.portfolio__descriptor'),
              poster: {
                left: bounds.left - focusInflation,
                right: bounds.right + focusInflation,
                top: bounds.top - focusInflation,
                bottom: bounds.bottom + focusInflation,
              },
              posterVisible: getComputedStyle(poster).opacity !== '0',
              returnControl: rect('.portfolio__return-identity'),
              exploreHint: rect('.portfolio__explore-hint'),
              scrollWidth: document.documentElement.scrollWidth,
              viewportWidth: window.innerWidth,
            };
          }, projectId);

          const posterRect = geometry.poster;
          for (const [label, text] of [['name', geometry.name], ['descriptor', geometry.descriptor]] as const) {
            const gap = rectGap(text, posterRect);
            if (gap < 24) failures.push(`${viewport.width}px ${reducedMotion} Work ${projectId} ${pose} ${label}→poster ${gap.toFixed(2)}px`);
          }
          for (const [label, control] of [['return', geometry.returnControl], ['hint', geometry.exploreHint]] as const) {
            const gap = rectGap(control, posterRect);
            if (gap < 24) failures.push(`${viewport.width}px ${reducedMotion} Work ${projectId} ${pose} ${label}→poster ${gap.toFixed(2)}px`);
          }
          expect(geometry.posterVisible).toBe(true);
          expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.viewportWidth);
        }
      }
    }
  }

  expect(failures, 'Work posters, including focus outline extents, must clear hero text and independent controls.').toEqual([]);
});

test('touch dragging moves a poster, preserves taps, and allows vertical page scrolling', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  let tapSession: Awaited<ReturnType<typeof context.newCDPSession>> | null = null;

  try {
    await page.goto('http://127.0.0.1:4321/#work-index');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await page.locator('.portfolio__scene').scrollIntoViewIfNeeded();
    const poster = page.locator('.portfolio__poster--rag-pdf');
    await expect(poster).toBeVisible();
    await page.waitForFunction(() => {
      const element = document.querySelector('.portfolio__poster--rag-pdf');
      return element?.getAnimations().every((animation) => animation.playState !== 'running');
    });

    const initial = await poster.boundingBox();
    expect(initial).not.toBeNull();
    const start = { x: Math.round(initial!.x + initial!.width / 2), y: Math.round(initial!.y + initial!.height / 2) };
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, ...start }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: start.x + 50, y: start.y + 4 }] });
    await expect.poll(() => poster.getAttribute('data-exploring')).toBe('true');
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    const draggedOffset = await poster.evaluate((element) => getComputedStyle(element).translate);
    expect(draggedOffset).not.toBe('none');
    expect(draggedOffset).not.toBe('0px 0px');
    const draggedGeometry = await page.evaluate(() => {
      const box = (element: Element) => {
        const bounds = element.getBoundingClientRect();
        return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom };
      };
      const ink = (element: Element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const bounds = range.getBoundingClientRect();
        return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom };
      };
      return {
        scene: box(document.querySelector('.portfolio__scene')!),
        poster: box(document.querySelector('.portfolio__poster--rag-pdf')!),
        name: ink(document.querySelector('.portfolio__name')!),
        descriptor: ink(document.querySelector('.portfolio__descriptor')!),
        returnControl: box(document.querySelector('.portfolio__return-identity')!),
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: innerWidth,
      };
    });
    expect(draggedGeometry.poster.left).toBeGreaterThanOrEqual(draggedGeometry.scene.left + 18);
    expect(draggedGeometry.poster.right).toBeLessThanOrEqual(draggedGeometry.scene.right - 18);
    for (const [label, target] of Object.entries({
      name: draggedGeometry.name,
      descriptor: draggedGeometry.descriptor,
      returnControl: draggedGeometry.returnControl,
    })) expect(rectGap(target, draggedGeometry.poster), `Dragged poster clears ${label}`).toBeGreaterThanOrEqual(24);
    expect(draggedGeometry.scrollWidth).toBeLessThanOrEqual(draggedGeometry.viewportWidth);

    // Use a fresh Work state so the independent tap check cannot race the
    // intentional one-task click suppression that follows a completed drag.
    const tapPage = await context.newPage();
    tapSession = await context.newCDPSession(tapPage);
    await tapPage.goto('http://127.0.0.1:4321/#work-index');
    await expect(tapPage.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await tapPage.locator('.portfolio__scene').scrollIntoViewIfNeeded();
    const tapPoster = tapPage.locator('.portfolio__poster--rag-pdf');
    const tapBox = await tapPoster.boundingBox();
    expect(tapBox).not.toBeNull();
    const tap = { x: Math.round(tapBox!.x + tapBox!.width / 2), y: Math.round(tapBox!.y + tapBox!.height / 2) };
    await tapPage.touchscreen.tap(tap.x, tap.y);
    await expect(tapPage.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
    await expect(tapPoster).toHaveAttribute('aria-disabled', 'true');
    await tapPage.keyboard.press('Escape');
    await expect(tapPage.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(tapPoster).toBeFocused();

    const scrollStart = await tapPage.evaluate(() => window.scrollY);
    const scrollBox = await tapPoster.boundingBox();
    expect(scrollBox).not.toBeNull();
    const verticalStart = { x: Math.round(scrollBox!.x + scrollBox!.width / 2), y: Math.round(scrollBox!.y + scrollBox!.height / 2) };
    await tapPage.evaluate(() => {
      Object.assign(window, { __m90PointerCancelCount: 0 });
      document.addEventListener('pointercancel', () => {
        const current = (window as unknown as Window & { __m90PointerCancelCount: number }).__m90PointerCancelCount;
        (window as unknown as Window & { __m90PointerCancelCount: number }).__m90PointerCancelCount = current + 1;
      }, { capture: true });
    });
    await tapSession!.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 2, ...verticalStart }] });
    await tapSession!.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 2, x: verticalStart.x, y: verticalStart.y - 120 }] });
    await tapSession!.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => tapPage.evaluate(() => window.scrollY)).toBeGreaterThan(scrollStart);
    expect(await tapPage.evaluate(() => (window as unknown as Window & { __m90PointerCancelCount: number }).__m90PointerCancelCount)).toBeGreaterThan(0);
    await expect(tapPoster).toHaveAttribute('data-exploring', 'false');
    await expect(tapPage.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');

    // A new horizontal gesture must work after the prior vertical swipe cancelled its pointer.
    await tapPage.locator('.portfolio__scene').scrollIntoViewIfNeeded();
    const retryBox = await tapPoster.boundingBox();
    expect(retryBox).not.toBeNull();
    const retryStart = { x: Math.round(retryBox!.x + retryBox!.width / 2), y: Math.round(retryBox!.y + retryBox!.height / 2) };
    await tapSession!.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 3, ...retryStart }] });
    await tapSession!.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 3, x: retryStart.x + 36, y: retryStart.y }] });
    await expect(tapPoster).toHaveAttribute('data-exploring', 'true');
    await tapSession!.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(tapPoster).toHaveAttribute('data-exploring', 'false');
    await expect(tapPage.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  } finally {
    await session.detach();
    await tapSession?.detach();
    await context.close();
  }
});

test('keyboard focus chosen before URL-derived restoration is not stolen in reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();

  try {
    await page.addInitScript(() => {
      const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
      const nativeCancelAnimationFrame = window.cancelAnimationFrame.bind(window);
      const heldFrames: Array<FrameRequestCallback | null> = [];
      const extendedWindow = window as unknown as Window & {
        __m90HeldFrames: Array<FrameRequestCallback | null>;
        __m90NativeRequestAnimationFrame: typeof requestAnimationFrame;
        __m90NativeCancelAnimationFrame: typeof cancelAnimationFrame;
      };
      extendedWindow.__m90HeldFrames = heldFrames;
      extendedWindow.__m90NativeRequestAnimationFrame = nativeRequestAnimationFrame;
      extendedWindow.__m90NativeCancelAnimationFrame = nativeCancelAnimationFrame;
      window.requestAnimationFrame = (callback) => {
        heldFrames.push(callback);
        return heldFrames.length;
      };
      window.cancelAnimationFrame = (handle) => {
        heldFrames[handle - 1] = null;
      };
    });

    await page.goto('http://127.0.0.1:4321/?project=seo-sensei#work-index');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    const poster = page.locator('.portfolio__poster--seo-sensei');

    let reachedPoster = false;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      await page.keyboard.press('Tab');
      if (await poster.evaluate((element) => element === document.activeElement)) {
        reachedPoster = true;
        break;
      }
    }
    expect(reachedPoster, 'Tab navigation must reach the focused project poster.').toBe(true);

    await page.evaluate(() => {
      const extendedWindow = window as unknown as Window & {
        __m90HeldFrames: Array<FrameRequestCallback | null>;
        __m90NativeRequestAnimationFrame: typeof requestAnimationFrame;
        __m90NativeCancelAnimationFrame: typeof cancelAnimationFrame;
      };
      const callbacks = extendedWindow.__m90HeldFrames.splice(0);
      window.requestAnimationFrame = extendedWindow.__m90NativeRequestAnimationFrame;
      window.cancelAnimationFrame = extendedWindow.__m90NativeCancelAnimationFrame;
      for (const callback of callbacks) callback?.(performance.now());
    });

    await expect(poster).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
    await expect(page.locator('.portfolio__focus')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(poster).toBeFocused();
  } finally {
    await context.close();
  }
});

test('shared tokens, data-derived project count, and favicon retain the approved foundation', async ({ page }) => {
  await page.goto('/');
  const tokens = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement);
    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    return {
      ink: styles.getPropertyValue('--site-ink').trim(),
      paper: styles.getPropertyValue('--site-paper').trim(),
      coral: styles.getPropertyValue('--site-coral').trim(),
      lilac: styles.getPropertyValue('--site-lilac').trim(),
      mint: styles.getPropertyValue('--site-mint').trim(),
      display: styles.getPropertyValue('--font-display').trim(),
      accent: styles.getPropertyValue('--font-accent').trim(),
      body: styles.getPropertyValue('--font-body').trim(),
      press: styles.getPropertyValue('--ease-press').trim(),
      settle: styles.getPropertyValue('--ease-settle').trim(),
      micro: styles.getPropertyValue('--duration-micro').trim(),
      ui: styles.getPropertyValue('--duration-ui').trim(),
      scene: styles.getPropertyValue('--duration-scene').trim(),
      arrival: styles.getPropertyValue('--duration-arrival-max').trim(),
      idle: styles.getPropertyValue('--duration-idle-loop-min').trim(),
      reduced: styles.getPropertyValue('--duration-reduced-fade-max').trim(),
      favicon: favicon?.getAttribute('href'),
      caseHeading: document.querySelector('#about-work-heading')?.textContent?.trim(),
    };
  });

  expect(tokens).toMatchObject({
    ink: '#24162e', paper: '#f1ece4', coral: '#ff7067', lilac: '#cab0fa', mint: '#b6e7cc',
    display: '"Bricolage Grotesque", sans-serif', accent: 'Fraunces, Georgia, serif', body: '"IBM Plex Sans", Arial, sans-serif',
    press: 'cubic-bezier(.2,.7,.15,1)', settle: 'cubic-bezier(.18,.72,.15,1)',
    micro: '.15s', ui: '.24s', scene: '.78s', arrival: '1.4s', idle: '24s', reduced: '.12s',
    favicon: '/favicon.svg',
    caseHeading: '3 featured case studies, grounded in repository evidence.',
  });

  for (const route of ['/work/rag-pdf', '/work/seo-sensei', '/work/aura', '/work/sentinel']) {
    await page.goto(route);
    const routeStyle = await page.evaluate(() => ({
      wrapper: document.querySelector('.aura-study, .rag-study, .sentinel-study, .seo-study')?.className,
      bodyBackground: getComputedStyle(document.body).backgroundColor,
      bodyFont: getComputedStyle(document.querySelector('.aura-study, .rag-study, .sentinel-study, .seo-study')!).fontFamily,
    }));
    expect(routeStyle.wrapper).toMatch(/(?:aura|rag|sentinel|seo)-study/);
    expect(routeStyle.bodyBackground).toMatch(/^rgb\(/);
    expect(routeStyle.bodyFont).toContain('IBM Plex Sans');
  }
});

test('all case-study routes keep meaningful content inside five viewport widths', async ({ page }) => {
  const issues: string[] = [];
  const routes = ['/work/rag-pdf', '/work/seo-sensei', '/work/aura', '/work/sentinel'];

  for (const viewport of homeViewports) {
    await page.setViewportSize(viewport);
    for (const route of routes) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const result = await page.evaluate((rootSelector) => {
        const meaningful = [...document.querySelectorAll<HTMLElement>(
          `${rootSelector} h1, ${rootSelector} h2, ${rootSelector} h3, ${rootSelector} p, ${rootSelector} nav a, ${rootSelector} summary, ${rootSelector} figure, ${rootSelector} button`,
        )];
        const overflow = meaningful.flatMap((element) => {
          const rect = element.getBoundingClientRect();
          if (!rect.width || !rect.height) return [];
          if (rect.left >= -1 && rect.right <= window.innerWidth + 1) return [];
          return [{
            selector: `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`,
            left: rect.left,
            right: rect.right,
            width: rect.width,
          }];
        });
        return {
          meaningfulCount: meaningful.length,
          scrollWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth,
          overflow,
        };
      }, caseStudyRoot);

      expect(result.meaningfulCount, `${route} must expose measurable content`).toBeGreaterThan(0);
      if (result.scrollWidth > result.viewportWidth) issues.push(`${route} ${viewport.width}px document overflow ${result.scrollWidth}px`);
      for (const element of result.overflow) {
        issues.push(`${route} ${viewport.width}px ${element.selector} bounds ${element.left.toFixed(1)}–${element.right.toFixed(1)}px`);
      }
    }
  }

  expect(issues, 'Case-study content must remain within the viewport even when an ancestor clips overflow.').toEqual([]);
});

test('computed keyboard focus indicators contrast against dark and light portfolio surfaces', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  const navigationLink = page.locator('.portfolio__navigation a[href="#contact"]');
  await navigationLink.focus();
  const navRing = await navigationLink.evaluate((element) => ({
    outline: getComputedStyle(element).outlineColor,
    halo: getComputedStyle(element).boxShadow.match(/rgba?\([^)]*\)/)?.[0],
    surface: getComputedStyle(document.querySelector('.portfolio__header')!).backgroundColor,
  }));
  expect(navRing.halo).toBeTruthy();
  expect(contrastRatio(navRing.halo!, navRing.surface)).toBeGreaterThanOrEqual(3);

  await page.goto('/');
  await page.keyboard.press('Tab');
  const identityPoster = page.locator('.portfolio__poster--rag-pdf');
  await identityPoster.focus();
  const identityFilter = await identityPoster.evaluate((element) => getComputedStyle(element).filter);
  const coral = identityFilter.match(/rgba?\([^)]*\)/)?.[0];
  expect(identityFilter).toContain('drop-shadow');
  expect(coral).toBeTruthy();
  const darkSurface = await page.locator('.portfolio__scene').evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(contrastRatio(coral!, darkSurface)).toBeGreaterThanOrEqual(3);

  await page.goto('/');
  await page.locator('.portfolio__poster--rag-pdf').click();
  await page.keyboard.press('Tab');
  const workPoster = page.locator('.portfolio__poster--aura');
  await workPoster.focus();
  const workRing = await workPoster.evaluate((element) => ({
    outline: getComputedStyle(element).outlineColor,
    outlineWidth: getComputedStyle(element).outlineWidth,
    surface: getComputedStyle(document.querySelector('.portfolio__scene')!).backgroundColor,
  }));
  await expect(workPoster).toHaveCSS('outline-color', 'rgb(241, 236, 228)');
  expect(Number.parseFloat(workRing.outlineWidth)).toBeGreaterThanOrEqual(3);
  expect(contrastRatio(workRing.outline, workRing.surface)).toBeGreaterThanOrEqual(3);

  for (const [route, surface] of [['/work/rag-pdf', 'dark'], ['/work/aura', 'light']] as const) {
    await page.goto(route);
    await page.keyboard.press('Tab');
    const link = page.locator(`${caseStudyRoot} a[href]`).first();
    await link.focus();
    const ring = await link.evaluate((element) => ({
      outline: getComputedStyle(element).outlineColor,
      halo: getComputedStyle(element).boxShadow.match(/rgba?\([^)]*\)/)?.[0],
      background: getComputedStyle(document.querySelector('.aura-study, .rag-study, .sentinel-study, .seo-study')!).backgroundColor,
    }));
    const visibleIndicator = surface === 'dark' ? ring.halo! : ring.outline;
    expect(contrastRatio(visibleIndicator, ring.background), `${route} focus indicator on ${surface} surface`).toBeGreaterThanOrEqual(3);
  }
});

test('primary touch controls retain 44px targets at narrow mobile widths', async ({ page }) => {
  const failures: string[] = [];
  const viewports = [
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ];
  const caseRoutes = ['/work/rag-pdf', '/work/seo-sensei', '/work/aura', '/work/sentinel'];

  async function checkTargets(label: string, selectors: string[]) {
    const targets = await page.evaluate((targetSelectors) => targetSelectors.flatMap((selector) =>
      [...document.querySelectorAll<HTMLElement>(selector)].flatMap((element) => {
        const bounds = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        if (!bounds.width || !bounds.height || style.visibility === 'hidden' || style.display === 'none') return [];
        return [{ selector, label: element.getAttribute('aria-label') ?? element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 72), width: bounds.width, height: bounds.height }];
      }),
    ), selectors);

    expect(targets.length, `${label} must expose measurable controls`).toBeGreaterThan(0);
    for (const target of targets) {
      if (target.width < 44 || target.height < 44) {
        failures.push(`${label} ${target.selector} “${target.label}” ${target.width.toFixed(1)}×${target.height.toFixed(1)}px`);
      }
    }
  }

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await checkTargets(`${viewport.width}px identity`, [
      '.portfolio__mark',
      '.portfolio__navigation a',
      '.portfolio__aperture-cue',
      '.portfolio__footer a',
    ]);

    await page.goto('/#work-index');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await checkTargets(`${viewport.width}px Work`, [
      '.portfolio__mark',
      '.portfolio__navigation a',
      '.portfolio__poster',
      '.portfolio__work-index a',
      '.portfolio__return-identity',
      '.portfolio__secondary-work-list a',
      '.portfolio__contact-link',
      '.portfolio__footer a',
    ]);

    await page.goto('/#about');
    await expect(page.locator('#about')).toBeVisible();
    await checkTargets(`${viewport.width}px About`, [
      '.portfolio__mark',
      '.portfolio__navigation a',
      '.portfolio__about-work a',
      '.portfolio__secondary-work-list a',
      '.portfolio__footer a',
    ]);

    for (const route of caseRoutes) {
      await page.goto(route);
      const study = page.locator(caseStudyRoot);
      await expect(study).toBeVisible();
      await page.locator(caseStudySkip).focus();
      await checkTargets(`${viewport.width}px ${route}`, [
        caseStudySkip,
        '.portfolio__mark',
        '.portfolio__navigation a',
        caseStudyCoverActions,
        caseStudyOverviewLinks,
        `${caseStudyRoot} details > summary`,
        caseStudyClosingLinks,
      ]);
    }
  }

  expect(failures, 'Primary and section-level touch controls must be at least 44×44 CSS pixels.').toEqual([]);
});

test('explanatory body copy remains at least 16px at narrow mobile widths', async ({ page }) => {
  const pages = [
    { route: '/', selectors: ['.portfolio__descriptor', '.portfolio__identity-statement'] },
    { route: '/work/rag-pdf', selectors: ['.rag-study__scope', '.rag-study__retrieval-note p:not(.rag-study__note-index)', '.rag-study__retrieval-note-line', '.rag-study__evidence-field p', '.rag-study__notebook-record > p:not(.rag-study__kicker)', '.rag-study__limits > p:not(.rag-study__kicker)', '.rag-study__map-notes li'] },
    { route: '/work/seo-sensei', selectors: ['.seo-study__overview-evidence', '.seo-study__score-note', '.seo-study__caveat', '.seo-study__verification-note'] },
    { route: '/work/aura', selectors: ['.aura-study__scope', '.aura-study__authorship-note'] },
    { route: '/work/sentinel', selectors: ['.sentinel-study__scope', '.sentinel-study__test-scope', '.sentinel-study__authorship-note'] },
  ];

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const { route, selectors } of pages) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const measured = await page.evaluate((targets) => targets.flatMap((selector) =>
        [...document.querySelectorAll<HTMLElement>(selector)].map((element) => ({
          selector,
          text: element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 80) ?? '',
          fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
        })),
      ), selectors);
      expect(measured.length, `${route} must expose explanatory copy at ${width}px`).toBeGreaterThan(0);
      const undersized = measured.filter((entry) => entry.fontSize < 16);
      expect(undersized, `${route} explanatory copy must be at least 16px at ${width}px`).toEqual([]);
    }
  }
});

test('all portfolio routes share the compact mobile header and 44px navigation targets', async ({ page }) => {
  const routes = ['/', '/work/rag-pdf', '/work/seo-sensei', '/work/aura', '/work/sentinel'];
  const viewports = [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ];

  for (const viewport of viewports) {
    for (const route of routes) {
      await page.setViewportSize(viewport);
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const measurements = await page.evaluate(() => {
        const header = document.querySelector<HTMLElement>('.portfolio__header');
        const navigation = header?.querySelector<HTMLElement>('.portfolio__navigation');
        const links = navigation ? [...navigation.querySelectorAll<HTMLAnchorElement>('a')] : [];
        if (!header || !navigation || links.length !== 4) throw new Error('Expected RD mark and four primary navigation links.');
        const rect = (element: Element) => {
          const bounds = element.getBoundingClientRect();
          return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom, width: bounds.width, height: bounds.height };
        };
        return {
          header: rect(header),
          navigation: rect(navigation),
          mark: rect(header.querySelector('.portfolio__mark')!),
          links: links.map((link) => ({ label: link.textContent?.trim(), ...rect(link) })),
          scrollWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth,
          expectedLabels: ['Home', 'Work', 'About', 'Contact'],
        };
      });

      expect(measurements.links.map(({ label }) => label), `${route} navigation labels`).toEqual(measurements.expectedLabels);
      expect(measurements.mark.width, `${route} RD monogram remains visible`).toBeGreaterThanOrEqual(44);
      expect(measurements.links.every((link) => link.width >= 44 && link.height >= 44), `${route} navigation targets`).toBe(true);
      expect(measurements.navigation.right, `${route} navigation stays in viewport`).toBeLessThanOrEqual(viewport.width + 1);
      expect(measurements.scrollWidth, `${route} has no horizontal document overflow`).toBeLessThanOrEqual(viewport.width);
      if (viewport.width === 320) {
        expect(measurements.header.height, `${route} compact header at normal text size`).toBeLessThanOrEqual(72);
        const navRows = new Set(measurements.links.map((link) => Math.round(link.top)));
        expect(navRows.size, `${route} four links remain on one compact row at 320px`).toBe(1);
      }
    }
  }

  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  for (const route of routes) {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(route);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    const scaled = await page.evaluate(() => ({
      headerHeight: document.querySelector('.portfolio__header')!.getBoundingClientRect().height,
      links: [...document.querySelectorAll<HTMLElement>('.portfolio__navigation a')].map((element) => {
        const bounds = element.getBoundingClientRect();
        return { width: bounds.width, height: bounds.height, right: bounds.right };
      }),
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
    }));
    expect(scaled.links).toHaveLength(4);
    expect(scaled.links.every((link) => link.width >= 44 && link.height >= 44 && link.right <= 321), `${route} scaled navigation targets`).toBe(true);
    expect(scaled.scrollWidth, `${route} has no horizontal overflow at 200% root text`).toBeLessThanOrEqual(320);
    expect(scaled.headerHeight).toBeGreaterThan(0);
  }
});

test('AURA cover retains the original desktop composition and complete caveat wrapping', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work/aura');
  await page.evaluate(() => document.fonts.ready);

  const desktop = await page.evaluate(() => {
    const cover = document.querySelector<HTMLElement>('.aura-study__cover')!;
    const title = document.querySelector<HTMLElement>('#aura-study-title')!;
    const deck = document.querySelector<HTMLElement>('.aura-study__deck')!;
    const scope = document.querySelector<HTMLElement>('.aura-study__scope')!;
    const range = document.createRange();
    range.selectNodeContents(scope);
    const lineRects = [...range.getClientRects()];
    const tokens = [...(scope.textContent ?? '').matchAll(/\S+/g)];
    const lastWord = tokens.at(-1);
    const textNode = scope.firstChild;
    if (!lastWord || !textNode || textNode.nodeType !== Node.TEXT_NODE) throw new Error('AURA scope text must remain a text node.');
    const lastWordRange = document.createRange();
    lastWordRange.setStart(textNode, lastWord.index!);
    lastWordRange.setEnd(textNode, lastWord.index! + lastWord[0].length);
    return {
      titleTop: title.getBoundingClientRect().top,
      deckTop: deck.getBoundingClientRect().top,
      coverWidth: cover.getBoundingClientRect().width,
      scopeFontSize: Number.parseFloat(getComputedStyle(scope).fontSize),
      scopeLineCount: new Set(lineRects.map((rect) => Math.round(rect.top * 2) / 2)).size,
      finalWord: lastWord[0],
      finalWordTop: Math.round(lastWordRange.getBoundingClientRect().top * 2) / 2,
      previousWordTop: Math.round((() => {
        const previous = tokens.at(-2)!;
        const previousRange = document.createRange();
        previousRange.setStart(textNode, previous.index!);
        previousRange.setEnd(textNode, previous.index! + previous[0].length);
        return previousRange.getBoundingClientRect().top;
      })() * 2) / 2,
      text: scope.textContent?.trim().replace(/\s+/g, ' '),
    };
  });

  expect(desktop.finalWord).toBe('review.');
  expect(desktop.finalWordTop, 'The final word must not be isolated on its own line.').toBe(desktop.previousWordTop);
  expect(desktop.scopeLineCount, 'The original caveat should occupy two lines at 1440px.').toBe(2);
  expect(desktop.scopeFontSize).toBeGreaterThanOrEqual(15.5);
  expect(desktop.titleTop).toBeCloseTo(246.8125, 0);
  expect(desktop.deckTop).toBeCloseTo(419.75, 0);
  expect(desktop.text).toBe('Local model inference and document retrieval are separate optional paths that require provisioned dependencies and artifacts. They were inspected in source, not executed in this review.');

  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 844 });
    await page.goto('/work/aura');
    await page.evaluate(() => document.fonts.ready);
    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
      bodyFontSizes: ['.aura-study__lead', '.aura-study__scope'].map((selector) => Number.parseFloat(getComputedStyle(document.querySelector(selector)!).fontSize)),
    }));
    expect(layout.scrollWidth, `AURA has no horizontal overflow at ${width}px`).toBeLessThanOrEqual(width);
    if (width <= 390) expect(layout.bodyFontSizes.every((size) => size >= 16)).toBe(true);
  }
});
