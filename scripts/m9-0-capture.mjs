import { chromium } from '@playwright/test';
import { mkdir, readFile, readdir, rmdir, stat, unlink, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { createEvidenceOutputRun } from './m9-0-output.mjs';

const root = process.cwd();
const baseUrl = process.env.M9_PREVIEW_URL ?? 'http://127.0.0.1:4321';
const outputRun = await createEvidenceOutputRun(process.env.M9_OUTPUT_DIR);
let browser;
let completed = false;
try {
const evidence = outputRun.directory;
const folders = ['home', 'case-studies', 'reports', 'performance', 'favicon'];
for (const folder of folders) await mkdir(path.join(evidence, folder), { recursive: true });

const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 844 },
];
browser = await chromium.launch({ headless: true });
const geometry = [];
const cls = [];

for (const viewport of viewports) {
  for (const reducedMotion of [false, true]) {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const shifts = [];
      if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
        new PerformanceObserver((list) => {
          shifts.push(...list.getEntries().map((entry) => ({
            value: entry.value,
            hadRecentInput: entry.hadRecentInput,
            startTime: entry.startTime,
            sources: entry.sources?.map(({ node, previousRect, currentRect }) => {
              let ancestor = node instanceof Element ? node : node?.parentElement;
              const ancestry = [];
              while (ancestor && ancestry.length < 5) {
                ancestry.push(`${ancestor.tagName.toLowerCase()}${ancestor.id ? `#${ancestor.id}` : ''}${[...ancestor.classList].map((name) => `.${name}`).join('')}`);
                ancestor = ancestor.parentElement;
              }
              return {
                tag: node?.tagName,
                id: node?.id || undefined,
                className: typeof node?.className === 'string' ? node.className : node?.className?.baseVal,
                ancestry,
                previousRect,
                currentRect,
              };
            }),
          })));
        }).observe({ type: 'layout-shift', buffered: true });
      }
      Object.assign(window, { __m90Shifts: shifts });
    });
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const motionName = reducedMotion ? 'reduced' : 'normal';
    await page.screenshot({
      path: path.join(evidence, 'home', `home-${viewport.width}x${viewport.height}-${motionName}.png`),
    });

    const result = await page.evaluate(() => {
      const box = (element) => {
        const r = element.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
      };
      const ink = (element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const r = range.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
      };
      const gap = (a, b) => Math.hypot(
        Math.max(0, a.left - b.right, b.left - a.right),
        Math.max(0, a.top - b.bottom, b.top - a.bottom),
      );
      const scene = document.querySelector('.portfolio__scene');
      const poster = document.querySelector('.portfolio__poster--rag-pdf');
      const cta = document.querySelector('.portfolio__aperture-cue');
      const name = ink(document.querySelector('.portfolio__name'));
      const descriptor = ink(document.querySelector('.portfolio__descriptor'));
      const statement = ink(document.querySelector('.portfolio__identity-statement'));
      const posterBox = box(poster);
      const ctaBox = box(cta);
      return {
        state: scene.dataset.state,
        viewport: `${innerWidth}x${innerHeight}`,
        scrollWidth: document.documentElement.scrollWidth,
        elementBoxes: {
          name: box(document.querySelector('.portfolio__name')),
          descriptor: box(document.querySelector('.portfolio__descriptor')),
          statement: box(document.querySelector('.portfolio__identity-statement')),
        },
        inkBoxes: { name, descriptor, statement },
        poster: posterBox,
        cta: ctaBox,
        gaps: {
          namePoster: gap(name, posterBox),
          descriptorPoster: gap(descriptor, posterBox),
          statementPoster: gap(statement, posterBox),
          nameCta: gap(name, ctaBox),
          descriptorCta: gap(descriptor, ctaBox),
          statementCta: gap(statement, ctaBox),
          ctaIsChildOfItsPoster: poster.contains(cta),
        },
        reducedMotionEmulated: matchMedia('(prefers-reduced-motion: reduce)').matches,
        fontStatus: document.fonts.status,
        fonts: {
          display: document.fonts.check('16px "Bricolage Grotesque"'),
          accent: document.fonts.check('16px Fraunces'),
          body: document.fonts.check('16px "IBM Plex Sans"'),
        },
        overflow: {
          document: document.documentElement.scrollWidth > innerWidth,
          poster: posterBox.left < 0 || posterBox.right > innerWidth || posterBox.top < 0 || posterBox.bottom > innerHeight,
          name: name.left < 0 || name.right > innerWidth || name.top < 0 || name.bottom > innerHeight,
          descriptor: descriptor.left < 0 || descriptor.right > innerWidth || descriptor.top < 0 || descriptor.bottom > innerHeight,
          statement: statement.left < 0 || statement.right > innerWidth || statement.top < 0 || statement.bottom > innerHeight,
          cta: ctaBox.left < 0 || ctaBox.right > innerWidth || ctaBox.top < 0 || ctaBox.bottom > innerHeight,
        },
        shifts: window.__m90Shifts ?? [],
      };
    });
    geometry.push(result);
    cls.push({
      route: '/',
      viewport: `${viewport.width}x${viewport.height}`,
      mode: motionName,
      entries: result.shifts,
      value: result.shifts.filter((entry) => !entry.hadRecentInput).reduce((sum, entry) => sum + entry.value, 0),
      fontStatus: result.fontStatus,
      fonts: result.fonts,
    });
    await context.close();
  }
}

for (const { slug, route } of [
  { slug: 'rag-pdf', route: '/work/rag-pdf' },
  { slug: 'seo-sensei', route: '/work/seo-sensei' },
  { slug: 'aura', route: '/work/aura' },
  { slug: 'sentinel', route: '/work/sentinel' },
]) {
  for (const viewport of viewports) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const shifts = [];
    if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
      new PerformanceObserver((list) => shifts.push(...list.getEntries().map((entry) => ({
        value: entry.value, hadRecentInput: entry.hadRecentInput, startTime: entry.startTime,
        sources: entry.sources?.map(({ node, previousRect, currentRect }) => {
          let ancestor = node instanceof Element ? node : node?.parentElement;
          const ancestry = [];
          while (ancestor && ancestry.length < 5) {
            ancestry.push(`${ancestor.tagName.toLowerCase()}${ancestor.id ? `#${ancestor.id}` : ''}${[...ancestor.classList].map((name) => `.${name}`).join('')}`);
            ancestor = ancestor.parentElement;
          }
          return {
            tag: node?.tagName,
            id: node?.id || undefined,
            className: typeof node?.className === 'string' ? node.className : node?.className?.baseVal,
            ancestry,
            previousRect,
            currentRect,
          };
        }),
      })))).observe({ type: 'layout-shift', buffered: true });
    }
    Object.assign(window, { __m90Shifts: shifts });
  });
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(evidence, 'case-studies', `${slug}-${viewport.width}x${viewport.height}-normal.png`) });
  const result = await page.evaluate(() => ({
    entries: window.__m90Shifts ?? [],
    value: (window.__m90Shifts ?? []).filter((entry) => !entry.hadRecentInput).reduce((sum, entry) => sum + entry.value, 0),
  }));
  cls.push({ route, viewport: `${viewport.width}x${viewport.height}`, mode: 'normal', ...result });
  await context.close();
  }
}

for (const viewport of viewports) {
  for (const mode of ['normal', 'reduced']) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.locator('.portfolio__poster--rag-pdf').click();
  await page.waitForSelector('.portfolio__scene[data-state="work"]');
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
  await page.evaluate(() => document.fonts.ready);
  await page.keyboard.press('Tab');
  if ((viewport.width === 1440 && mode === 'normal') || (viewport.width === 390 && mode === 'normal') || (viewport.width === 1440 && mode === 'reduced')) {
    await page.screenshot({ path: path.join(evidence, 'home', `work-${viewport.width}x${viewport.height}-${mode}.png`) });
  }

  const results = await page.evaluate(() => {
    const rect = (element) => {
      const r = element.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    const textRect = (element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const r = range.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    const gap = (a, b) => Math.hypot(
      Math.max(0, a.left - b.right, b.left - a.right),
      Math.max(0, a.top - b.bottom, b.top - a.bottom),
    );
    const scene = document.querySelector('.portfolio__scene');
    const name = textRect(document.querySelector('.portfolio__name'));
    const descriptor = textRect(document.querySelector('.portfolio__descriptor'));
    const returnControl = rect(document.querySelector('.portfolio__return-identity'));
    const hint = rect(document.querySelector('.portfolio__explore-hint'));
    const posters = [];
    for (const poster of document.querySelectorAll('.portfolio__scene[data-state="work"] .portfolio__poster')) {
      const style = getComputedStyle(poster);
      const focusInflation = poster.matches(':focus-visible')
        ? Math.max(
          Number.parseFloat(style.outlineWidth) + Math.max(0, Number.parseFloat(style.outlineOffset)),
          Number.parseFloat(style.boxShadow.match(/0px 0px 0px ([\d.]+)px/)?.[1] ?? '0'),
        )
        : 0;
      const measure = (pose) => {
        const b = rect(poster);
        const padded = {
          left: b.left - focusInflation, right: b.right + focusInflation,
          top: b.top - focusInflation, bottom: b.bottom + focusInflation,
        };
        return {
          pose,
          boundsWithFocusEffects: padded,
          gaps: {
            name: gap(name, padded), descriptor: gap(descriptor, padded),
            returnControl: gap(returnControl, padded), hint: gap(hint, padded),
          },
        };
      };
      posters.push({ project: poster.className, ...measure('resting') });
      poster.focus();
      const b = rect(poster);
      const focusedStyle = getComputedStyle(poster);
      const focusedInflation = Math.max(
        Number.parseFloat(focusedStyle.outlineWidth) + Math.max(0, Number.parseFloat(focusedStyle.outlineOffset)),
        Number.parseFloat(focusedStyle.boxShadow.match(/0px 0px 0px ([\d.]+)px/)?.[1] ?? '0'),
      );
      const focusBounds = {
        left: b.left - focusedInflation,
        right: b.right + focusedInflation,
        top: b.top - focusedInflation,
        bottom: b.bottom + focusedInflation,
      };
      posters.push({
        project: poster.className,
        pose: 'keyboard-focused',
        boundsWithFocusEffects: focusBounds,
        gaps: {
          name: gap(name, focusBounds), descriptor: gap(descriptor, focusBounds),
          returnControl: gap(returnControl, focusBounds), hint: gap(hint, focusBounds),
        },
      });
    }
    return {
      viewport: `${innerWidth}x${innerHeight}`,
      scrollWidth: document.documentElement.scrollWidth,
      posters,
      note: 'Use ink-range rects for rendered text and transformed poster rects expanded by the outermost computed keyboard focus edge; overlapping outline and halo extents are not added together.',
    };
  });
  geometry.push({ state: 'work', mode, ...results });
  await context.close();
  }
}

const faviconPage = await browser.newPage({ viewport: { width: 480, height: 140 } });
await faviconPage.setContent(`
  <style>body{margin:20px;background:#f1ece4;display:flex;gap:48px;align-items:end;font:12px Arial;color:#24162e}figure{margin:0;display:grid;gap:8px;justify-items:center}</style>
  ${[16, 32, 64].map((size) => `<figure><img src="${baseUrl}/favicon.svg" width="${size}" height="${size}" alt="RD favicon at ${size} pixels"><figcaption>${size}px</figcaption></figure>`).join('')}
`);
await faviconPage.screenshot({ path: path.join(evidence, 'favicon', 'favicon-preview-16-32-64.png') });
await faviconPage.close();

const focusAudit = [];
const focusContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const focusPage = await focusContext.newPage();
await focusPage.goto(baseUrl, { waitUntil: 'networkidle' });
await focusPage.keyboard.press('Tab');
await focusPage.locator('.portfolio__navigation a[href="#contact"]').focus();
await focusPage.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
await focusPage.screenshot({ path: path.join(evidence, 'home', 'focus-navigation-1440x900.png') });
focusAudit.push(await focusPage.evaluate(() => {
  const style = getComputedStyle(document.activeElement);
  return {
    surface: 'homepage navigation on ink',
    outline: style.outline,
    outlineColor: style.outlineColor,
    outlineOffset: style.outlineOffset,
    boxShadow: style.boxShadow,
    background: getComputedStyle(document.querySelector('.portfolio__header')).backgroundColor,
  };
}));

await focusPage.goto(baseUrl, { waitUntil: 'networkidle' });
await focusPage.keyboard.press('Tab');
await focusPage.locator('.portfolio__poster--rag-pdf').focus();
await focusPage.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
await focusPage.screenshot({ path: path.join(evidence, 'home', 'focus-identity-poster-1440x900.png') });
focusAudit.push(await focusPage.evaluate(() => {
  const style = getComputedStyle(document.activeElement);
  return {
    surface: 'identity poster focus response',
    outline: style.outline,
    outlineColor: style.outlineColor,
    outlineOffset: style.outlineOffset,
    boxShadow: style.boxShadow,
    filter: style.filter,
    background: getComputedStyle(document.querySelector('.portfolio__scene')).backgroundColor,
  };
}));

await focusPage.goto(baseUrl, { waitUntil: 'networkidle' });
await focusPage.locator('.portfolio__poster--rag-pdf').click();
await focusPage.waitForSelector('.portfolio__scene[data-state="work"]');
await focusPage.keyboard.press('Tab');
await focusPage.locator('.portfolio__poster--aura').focus();
await focusPage.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
await focusPage.screenshot({ path: path.join(evidence, 'home', 'focus-work-poster-1440x900.png') });
focusAudit.push(await focusPage.evaluate(() => {
  const style = getComputedStyle(document.activeElement);
  return {
    surface: 'Work poster on ink',
    outline: style.outline,
    outlineColor: style.outlineColor,
    outlineOffset: style.outlineOffset,
    boxShadow: style.boxShadow,
    background: getComputedStyle(document.querySelector('.portfolio__scene')).backgroundColor,
  };
}));
await focusContext.close();

for (const { slug, route } of [
  { slug: 'rag-pdf', route: '/work/rag-pdf' },
  { slug: 'seo-sensei', route: '/work/seo-sensei' },
  { slug: 'aura', route: '/work/aura' },
  { slug: 'sentinel', route: '/work/sentinel' },
]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const firstLink = page.locator('.aura-study a[href], .rag-study a[href], .sentinel-study a[href], .seo-study a[href]').first();
  await firstLink.focus();
  focusAudit.push(await firstLink.evaluate((element, routePath) => {
    const focus = getComputedStyle(element);
    const study = document.querySelector('.aura-study, .rag-study, .sentinel-study, .seo-study');
    const background = getComputedStyle(study).backgroundColor;
    return {
      surface: `${routePath} ${background}`,
      outline: focus.outline,
      outlineColor: focus.outlineColor,
      outlineOffset: focus.outlineOffset,
      boxShadow: focus.boxShadow,
      background,
    };
  }, route));
  if (slug === 'rag-pdf' || slug === 'aura') {
    await page.screenshot({ path: path.join(evidence, 'case-studies', `focus-${slug}-1440x900.png`) });
  }
  await context.close();
}

const getRgb = (color) => color.match(/[\d.]+/g)?.slice(0, 3).map(Number);
const luminance = (color) => getRgb(color).map((channel) => {
  const normalized = channel / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (first, second) => {
  const a = luminance(first);
  const b = luminance(second);
  return Number(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2));
};
for (const focus of focusAudit) {
  const shadowColor = focus.boxShadow.match(/rgba?\([^)]*\)/)?.[0];
  focus.outlineToSurfaceRatio = contrast(focus.outlineColor, focus.background);
  focus.shadowToSurfaceRatio = shadowColor ? contrast(shadowColor, focus.background) : null;
  const filterColor = focus.filter?.match(/rgba?\([^)]*\)/)?.[0];
  if (filterColor) focus.filterToSurfaceRatio = contrast(filterColor, focus.background);
}

const frameContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  reducedMotion: 'no-preference',
});
const framePage = await frameContext.newPage();
await framePage.goto(baseUrl, { waitUntil: 'networkidle' });
await framePage.evaluate(() => document.fonts.ready);
const frameCdp = await frameContext.newCDPSession(framePage);
await frameCdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await framePage.locator('.portfolio__poster--rag-pdf').click();
await framePage.waitForSelector('.portfolio__scene[data-state="work"]');
const frameIntervals = await framePage.evaluate((durationMs) => new Promise((resolve) => {
  const intervals = [];
  let start;
  let previous;
  const tick = (timestamp) => {
    start ??= timestamp;
    if (previous !== undefined) intervals.push(timestamp - previous);
    previous = timestamp;
    if (timestamp - start >= durationMs) resolve(intervals);
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}), 1800);
await frameCdp.detach();
await frameContext.close();
const orderedFrameIntervals = [...frameIntervals].sort((a, b) => a - b);
const percentile = (items, fraction) => items[Math.min(items.length - 1, Math.ceil(items.length * fraction) - 1)];
const frameResult = {
  browser: `Chromium ${browser.version()}`,
  viewport: '390x844',
  deviceScaleFactor: 1,
  cpuThrottleRate: 4,
  durationMs: 1800,
  frameCount: orderedFrameIntervals.length,
  medianMs: Number(percentile(orderedFrameIntervals, 0.5).toFixed(2)),
  p95Ms: Number(percentile(orderedFrameIntervals, 0.95).toFixed(2)),
  fpsMedian: Number((1000 / percentile(orderedFrameIntervals, 0.5)).toFixed(2)),
  fpsAtP95: Number((1000 / percentile(orderedFrameIntervals, 0.95)).toFixed(2)),
  method: 'requestAnimationFrame deltas across 1.8s of Work entry and settling; DevTools CPU throttle rate 4.',
};

const videoScratch = path.join(evidence, '.video-scratch');
await mkdir(videoScratch, { recursive: true });
const videoContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
  recordVideo: { dir: videoScratch, size: { width: 390, height: 844 } },
});
const videoPage = await videoContext.newPage();
await videoPage.goto(baseUrl, { waitUntil: 'networkidle' });
await videoPage.locator('.portfolio__poster--rag-pdf').tap();
await videoPage.waitForSelector('.portfolio__scene[data-state="work"]');
await videoPage.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'));
const poster = videoPage.locator('.portfolio__poster--rag-pdf');
const initial = await poster.boundingBox();
if (!initial) throw new Error('Touch evidence poster is not visible.');
const start = { x: Math.round(initial.x + initial.width / 2), y: Math.round(initial.y + initial.height / 2) };
const cdp = await videoContext.newCDPSession(videoPage);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, ...start }] });
await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: start.x + 48, y: start.y + 3 }] });
await videoPage.waitForFunction(() => document.querySelector('.portfolio__poster--rag-pdf')?.dataset.exploring === 'true');
await videoPage.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await videoPage.waitForFunction(() => {
  const element = document.querySelector('.portfolio__poster--rag-pdf');
  return element?.dataset.exploring === 'false' && getComputedStyle(element).translate !== '0px 0px';
});
await cdp.detach();
const video = videoPage.video();
await videoContext.close();
const videoPath = await video.path();
const curatedVideoPath = path.join(evidence, 'touch-drag-work-390x844.webm');
await video.saveAs(curatedVideoPath);
await unlink(videoPath);
await rmdir(videoScratch);

const assetNames = await readdir(path.join(root, 'dist/_astro'));
const assets = [];
for (const name of assetNames) {
  if (!/\.(js|css)$/.test(name)) continue;
  const bytes = await readFile(path.join(root, 'dist/_astro', name));
  assets.push({ name, extension: path.extname(name), rawBytes: bytes.length, gzipBytes: gzipSync(bytes).length });
}
const bundleSummary = Object.fromEntries(['.js', '.css'].map((extension) => {
  const selected = assets.filter((asset) => asset.extension === extension);
  return [extension.slice(1), {
    rawBytes: selected.reduce((sum, asset) => sum + asset.rawBytes, 0),
    gzipBytes: selected.reduce((sum, asset) => sum + asset.gzipBytes, 0),
  }];
}));

await writeFile(path.join(evidence, 'reports', 'hero-geometry.json'), JSON.stringify(geometry, null, 2));
await writeFile(path.join(evidence, 'performance', 'measurements.json'), JSON.stringify({
  browser: 'Chromium via Playwright 1.64.1',
  viewport: 'varied as listed; deviceScaleFactor 1',
  cls,
  focusAudit,
  frameResult,
  bundleSummary,
  assets,
}, null, 2));
await browser.close();
completed = true;
await outputRun.complete();

console.log(JSON.stringify({
  homeScreenshots: (await readdir(path.join(evidence, 'home'))).length,
  caseStudyScreenshots: (await readdir(path.join(evidence, 'case-studies'))).length,
  faviconPreview: await stat(path.join(evidence, 'favicon', 'favicon-preview-16-32-64.png')).then((file) => file.size),
  touchVideo: await stat(path.join(evidence, 'touch-drag-work-390x844.webm')).then((file) => file.size),
  videoRecorderScratchRemoved: true,
  bundleSummary,
  cls: cls.map(({ route, viewport, mode, value }) => ({ route, viewport, mode, value })),
}, null, 2));
} finally {
  if (!completed) {
    await browser?.close().catch(() => {});
    await outputRun.discardOnFailure();
  }
}
