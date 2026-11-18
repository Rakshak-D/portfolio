import { expect, test, type Page } from '@playwright/test';
import { getMainChapterNavigation } from './press-room-navigation';
import {
  countFeaturedCaseStudies,
  featuredCaseStudyCount,
  homepageProjects,
  secondaryProjects,
} from '../src/data/homepage';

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

async function expectNoOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport);
}

test('hero name, introduction, and Work action remain separate and legible at every viewport', async ({ page }) => {
  for (const viewport of homeViewports) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const geometry = await page.evaluate(() => {
      const rect = (selector: string) => {
        const bounds = document.querySelector(selector)!.getBoundingClientRect();
        return { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom };
      };
      const hero = rect('#hero');
      return {
        hero,
        name: rect('#hero h1'),
        introduction: rect('.press-room__hero-introduction'),
        action: rect('.press-room__hero-action'),
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
      };
    });
    expect(geometry.name.bottom).toBeLessThanOrEqual(geometry.introduction.top);
    expect(geometry.introduction.bottom).toBeLessThanOrEqual(geometry.action.top);
    for (const region of [geometry.name, geometry.introduction, geometry.action]) {
      expect(region.left).toBeGreaterThanOrEqual(geometry.hero.left);
      expect(region.right).toBeLessThanOrEqual(geometry.hero.right);
    }
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.viewportWidth);
  }
});

test('the 320px Statement preserves its exact words without clipping or horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/#statement');
  const paragraph = page.locator('#statement p');
  await expect(paragraph).toHaveText("RAG-PDF searches a PDF's text and images and keeps the page and position of every passage it finds.");
  const layout = await paragraph.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const parent = element.parentElement!.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      parentLeft: parent.left,
      parentRight: parent.right,
      fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
    };
  });
  expect(layout.left).toBeGreaterThanOrEqual(layout.parentLeft);
  expect(layout.right).toBeLessThanOrEqual(layout.parentRight);
  expect(layout.fontSize).toBeGreaterThanOrEqual(16);
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth + 1);
  expect(layout.documentWidth).toBeLessThanOrEqual(320);
});

test('Work summaries and controls remain visible without poster overlap at rest, hover, and focus', async ({ page }) => {
  const problems: string[] = [];
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion });
    for (const viewport of homeViewports) {
      await page.setViewportSize(viewport);
      await page.goto('/#work');
      for (const id of ['rag-pdf', 'seo-sensei', 'aura']) {
        const row = page.locator(`#work-${id}`);
        const actions = row.getByRole('link', { name: 'Read case study' });
        await expect(row.getByRole('heading', { level: 3 })).toBeVisible();
        await expect(actions).toBeVisible();
        for (const pose of ['rest', 'hover', 'focus'] as const) {
          if (pose === 'hover') await actions.hover();
          if (pose === 'focus') {
            await page.mouse.move(0, 0);
            await actions.focus();
            await expect(actions).toBeFocused();
          }
          const measured = await page.evaluate((projectId) => {
            const article = document.querySelector<HTMLElement>(`#work-${projectId}`)!;
            const text = article.querySelector<HTMLElement>('.press-room__project-copy')!.getBoundingClientRect();
            const nav = article.querySelector<HTMLElement>('nav')!.getBoundingClientRect();
            const bounds = article.getBoundingClientRect();
            return {
              text: { left: text.left, right: text.right, top: text.top, bottom: text.bottom },
              nav: { left: nav.left, right: nav.right, top: nav.top, bottom: nav.bottom },
              article: { left: bounds.left, right: bounds.right },
              width: document.documentElement.clientWidth,
            };
          }, id);
          if (viewport.width <= 760) {
            expect(measured.nav.top).toBeGreaterThanOrEqual(measured.text.bottom);
          } else {
            const gap = rectGap(measured.text, measured.nav);
            if (gap === 0) problems.push(`${viewport.width}px ${reducedMotion} ${id} ${pose} text/actions overlap`);
          }
          expect(measured.article.left).toBeGreaterThanOrEqual(0);
          expect(measured.article.right).toBeLessThanOrEqual(measured.width + 1);
        }
      }
    }
  }
  expect(problems).toEqual([]);
});

test('touch scrolling through the static Work index remains native and does not select content', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  try {
    await page.goto('http://127.0.0.1:4321/#hero');
    const before = await page.evaluate(() => window.scrollY);
    const start = { x: 190, y: 720 };
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, ...start }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: start.x, y: start.y - 180 }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
    await expect(page.locator('#hero')).toBeVisible();
    await expect(page.locator('#work article')).toHaveCount(3);
    await expectNoOverflow(page);
  } finally {
    await session.detach();
    await context.close();
  }
});

test('legacy project entry scroll does not force focus onto a Work link', async ({ page }) => {
  await page.goto('/?project=seo-sensei#work-index');
  await expect(page).toHaveURL(/#work-seo-sensei$/);
  const activeElement = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    id: (document.activeElement as HTMLElement | null)?.id,
    href: (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'),
  }));
  expect(activeElement.tag === 'BODY' || activeElement.href === null).toBe(true);
  await expect(page.locator('#work-seo-sensei')).toBeInViewport();
});

test('shared tokens, data-derived counts, and favicon retain the approved foundation', async ({ page }) => {
  await page.goto('/');
  expect(homepageProjects).toHaveLength(3);
  expect(secondaryProjects.map((project) => project.id)).toEqual(['sentinel']);
  expect(countFeaturedCaseStudies(homepageProjects)).toBe(3);
  expect(countFeaturedCaseStudies([...homepageProjects, secondaryProjects[0]])).toBe(4);
  expect(featuredCaseStudyCount).toBe(3);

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
    };
  });
  expect(tokens).toMatchObject({
    ink: '#24162e', paper: '#f1ece4', coral: '#ff7067', lilac: '#cab0fa', mint: '#b6e7cc',
    display: '"Bricolage Grotesque", sans-serif', accent: 'Fraunces, Georgia, serif', body: '"IBM Plex Sans", Arial, sans-serif',
    press: 'cubic-bezier(.2,.7,.15,1)', settle: 'cubic-bezier(.18,.72,.15,1)',
    micro: '.15s', ui: '.24s', scene: '.78s', arrival: '1.4s', idle: '24s', reduced: '.12s', favicon: '/favicon.svg',
  });
});

test('all case-study routes keep meaningful content inside five viewport widths', async ({ page }) => {
  const issues: string[] = [];
  const routes = ['/work/rag-pdf', '/work/seo-sensei', '/work/aura', '/work/sentinel'];

  for (const viewport of homeViewports) {
    await page.setViewportSize(viewport);
    for (const route of routes) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const result = await page.evaluate((rootSelector) => {
        const meaningful = [...document.querySelectorAll<HTMLElement>(
          `${rootSelector} h1, ${rootSelector} h2, ${rootSelector} h3, ${rootSelector} p, ${rootSelector} nav a, ${rootSelector} summary, ${rootSelector} figure, ${rootSelector} button`,
        )];
        const overflow = meaningful.flatMap((element) => {
          const rect = element.getBoundingClientRect();
          if (!rect.width || !rect.height || rect.left >= -1 && rect.right <= window.innerWidth + 1) return [];
          return [{ selector: `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`, left: rect.left, right: rect.right }];
        });
        return { meaningfulCount: meaningful.length, scrollWidth: document.documentElement.scrollWidth, viewportWidth: document.documentElement.clientWidth, overflow };
      }, caseStudyRoot);
      expect(result.meaningfulCount, `${route} must expose measurable content`).toBeGreaterThan(0);
      if (result.scrollWidth > result.viewportWidth) issues.push(`${route} ${viewport.width}px document overflow`);
      for (const item of result.overflow) issues.push(`${route} ${viewport.width}px ${item.selector} bounds ${item.left.toFixed(1)}–${item.right.toFixed(1)}px`);
    }
  }
  expect(issues).toEqual([]);
});

test('homepage focus indicators retain at least 3:1 contrast on paper, coral, and ink', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const samples = [
    { selector: '.press-room__desktop-navigation .press-room__chapter-link[href="#statement"]', section: '.press-room__header' },
    { selector: '#work-rag-pdf a[href="/work/rag-pdf"]', section: '#work' },
    { selector: '#secondary-work a[href="/work/sentinel"]', section: '#also-built' },
    { selector: '.press-room__email-link', section: '#contact' },
  ];
  for (const sample of samples) {
    const link = page.locator(sample.selector);
    await link.focus();
    const measurement = await link.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        visible: element.matches(':focus-visible'),
        outline: style.outlineColor,
        outlineStyle: style.outlineStyle,
        outlineWidth: Number.parseFloat(style.outlineWidth),
        background: getComputedStyle(element.closest('section, header')!).backgroundColor,
        halo: style.boxShadow,
      };
    });
    expect(measurement.visible).toBe(true);
    expect(measurement.outlineStyle).toBe('solid');
    expect(measurement.outlineWidth).toBeGreaterThanOrEqual(3);
    expect(measurement.halo).not.toBe('none');
    const contrast = Math.max(contrastRatio(measurement.outline, measurement.background), contrastRatio('rgb(241, 236, 228)', measurement.background));
    expect(contrast).toBeGreaterThanOrEqual(3);
  }
});

test('primary homepage and case-study controls retain 44px touch targets at narrow widths', async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const navigation = await getMainChapterNavigation(page);
    const navigationTargets = await navigation.getByRole('link').evaluateAll((elements) => elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { text: element.textContent?.trim(), width: rect.width, height: rect.height };
    }));
    const otherTargets = await page.locator('.press-room__mark, .press-room__mobile-navigation > summary, .press-room__hero-action, .press-room__hero-email, #work a, #secondary-work a, #contact button, #contact a').evaluateAll((elements) => elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { text: element.textContent?.trim(), width: rect.width, height: rect.height };
    }));
    const homeTargets = [...navigationTargets, ...otherTargets];
    expect(homeTargets.length).toBeGreaterThan(0);
    expect(homeTargets.filter((target) => target.width < 1 || target.height < 1)).toEqual([]);
    expect(homeTargets.filter((target) => target.width < 44 || target.height < 44)).toEqual([]);

    for (const route of ['/work/rag-pdf', '/work/seo-sensei', '/work/aura', '/work/sentinel']) {
      await page.goto(route);
      const targets = await page.locator(`${caseStudySkip}, .portfolio__mark, .portfolio__navigation a, ${caseStudyCoverActions}, ${caseStudyOverviewLinks}, ${caseStudyRoot} details > summary, ${caseStudyClosingLinks}`).evaluateAll((elements) => elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { text: element.textContent?.trim(), width: rect.width, height: rect.height };
      }));
      expect(targets.length, route).toBeGreaterThan(0);
      expect(targets.filter((target) => target.width < 44 || target.height < 44), route).toEqual([]);
    }
  }
});

test('homepage explanatory body copy remains at least 16px at narrow mobile widths', async ({ page }) => {
  const pages = [
    { route: '/', selectors: ['.press-room__hero-introduction', '.press-room__project-summary', '#about dd'] },
    { route: '/work/rag-pdf', selectors: ['.rag-study [data-approved-copy]', '.rag-study__retrieval-note p:not(.rag-study__note-index)', '.rag-study__retrieval-note-line', '.rag-study__evidence-field p', '.rag-study__notebook-record > p:not(.rag-study__kicker)', '.rag-study__map-notes li'] },
    { route: '/work/seo-sensei', selectors: ['.seo-study [data-approved-copy]', '.seo-study__score-note', '.seo-study__caveat', '.seo-study__verification-note'] },
    { route: '/work/aura', selectors: ['.aura-study [data-approved-copy]'] },
    { route: '/work/sentinel', selectors: ['.sentinel-study__scope', '.sentinel-study__test-scope', '.sentinel-study__authorship-note'] },
  ];
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const { route, selectors } of pages) {
      await page.goto(route);
      const measured = await page.evaluate((targets) => targets.flatMap((selector) =>
        [...document.querySelectorAll<HTMLElement>(selector)].map((element) => ({ selector, fontSize: Number.parseFloat(getComputedStyle(element).fontSize) })),
      ), selectors);
      expect(measured.length, `${route} at ${width}px`).toBeGreaterThan(0);
      expect(measured.filter((entry) => entry.fontSize < 16), `${route} at ${width}px`).toEqual([]);
    }
  }
});

test('homepage chapter navigation and case-study headers reflow at all widths and 200% root text', async ({ page }) => {
  const routes = ['/', '/work/rag-pdf', '/work/seo-sensei', '/work/aura', '/work/sentinel'];
  for (const viewport of homeViewports) {
    for (const route of routes) {
      await page.setViewportSize(viewport);
      await page.goto(route);
      await expectNoOverflow(page);
      const links = route === '/'
        ? (await getMainChapterNavigation(page)).getByRole('link')
        : page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link');
      await expect(links).toHaveCount(route === '/' ? 7 : 4);
      for (const link of await links.all()) {
        const bounds = await link.boundingBox();
        expect(bounds && bounds.width).toBeGreaterThanOrEqual(44);
        expect(bounds && bounds.height).toBeGreaterThanOrEqual(44);
      }
    }
  }

  for (const route of routes) {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(route);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await expectNoOverflow(page);
    const links = route === '/'
      ? (await getMainChapterNavigation(page)).getByRole('link')
      : page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link');
    for (const link of await links.all()) {
      const bounds = await link.boundingBox();
      expect(bounds && bounds.height).toBeGreaterThanOrEqual(44);
      expect(bounds && bounds.x + bounds.width).toBeLessThanOrEqual(321);
    }
  }
});

test('AURA retains its title hierarchy and readable approved limitations', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work/aura');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const desktop = await page.evaluate(() => {
    const title = document.querySelector<HTMLElement>('#aura-study-title')!;
    const deck = document.querySelector<HTMLElement>('.aura-study__deck')!;
    const limitations = document.querySelector<HTMLElement>('#limits [data-approved-copy]')!;
    const range = document.createRange();
    range.selectNodeContents(limitations);
    const titleRect = title.getBoundingClientRect();
    const deckRect = deck.getBoundingClientRect();
    const limitationsRect = limitations.getBoundingClientRect();
    return {
      titleBottom: titleRect.bottom,
      deckTop: deckRect.top,
      deckBottom: deckRect.bottom,
      limitationsTop: limitationsRect.top,
      limitationsLeft: limitationsRect.left,
      limitationsRight: limitationsRect.right,
      limitationsFontSize: Number.parseFloat(getComputedStyle(limitations).fontSize),
      limitationsLineCount: new Set([...range.getClientRects()].map((rect) => Math.round(rect.top * 2) / 2)).size,
      text: limitations.textContent?.trim().replace(/\s+/g, ' '),
    };
  });
  expect(desktop.titleBottom).toBeLessThanOrEqual(desktop.deckTop);
  expect(desktop.deckBottom).toBeLessThan(desktop.limitationsTop);
  expect(desktop.limitationsLineCount).toBeGreaterThan(0);
  expect(desktop.limitationsLeft).toBeGreaterThanOrEqual(0);
  expect(desktop.limitationsRight).toBeLessThanOrEqual(1440);
  expect(desktop.limitationsFontSize).toBeGreaterThanOrEqual(15.5);
  expect(desktop.text).toContain('Application records persist in SQLite.');
  expect(desktop.text).toContain('Reminder delivery is at-least-once');
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 844 });
    await page.goto('/work/aura');
    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      bodyFontSizes: ['.aura-study__overview [data-approved-copy]', '.aura-study__limits [data-approved-copy]'].map((selector) => Number.parseFloat(getComputedStyle(document.querySelector(selector)!).fontSize)),
    }));
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.viewportWidth);
    if (width <= 390) expect(layout.bodyFontSizes.every((size) => size >= 16)).toBe(true);
  }
});
