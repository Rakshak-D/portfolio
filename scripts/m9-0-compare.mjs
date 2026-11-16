import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createEvidenceOutputRun } from './m9-0-output.mjs';

const roots = {
  before: process.env.M9_BASELINE_URL ?? 'http://127.0.0.1:4322',
  after: process.env.M9_PREVIEW_URL ?? 'http://127.0.0.1:4321',
};
const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 844 },
];
const routes = [
  '/',
  '/work/rag-pdf',
  '/work/seo-sensei',
  '/work/aura',
  '/work/sentinel',
];
const outputRun = await createEvidenceOutputRun(process.env.M9_OUTPUT_DIR);
let browser;
let completed = false;
try {
browser = await chromium.launch({ headless: true });
const records = [];

for (const [revision, baseUrl] of Object.entries(roots)) {
  for (const route of routes) {
    for (const viewport of viewports) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.addInitScript(() => {
        const shifts = [];
        if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
          new PerformanceObserver((list) => {
            shifts.push(...list.getEntries().map((entry) => ({
              value: entry.value,
              hadRecentInput: entry.hadRecentInput,
              sources: entry.sources?.map(({ node, previousRect, currentRect }) => {
                const target = node instanceof Element ? node : node?.parentElement;
                return {
                  element: target ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}${[...target.classList].map((name) => `.${name}`).join('')}` : null,
                  previousRect,
                  currentRect,
                };
              }),
            })));
          }).observe({ type: 'layout-shift', buffered: true });
        }
        Object.assign(window, { __m90Shifts: shifts });
      });
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => new Promise((resolve) => {
        let frames = 0;
        const tick = () => (++frames < 5 ? requestAnimationFrame(tick) : resolve());
        requestAnimationFrame(tick);
      }));

      const result = await page.evaluate(() => {
        const isHome = location.pathname === '/';
        const selectors = isHome
          ? ['body', '.portfolio__header', '.portfolio__scene', '.portfolio__name', '.portfolio__descriptor', '.portfolio__identity-statement', '.portfolio__poster--rag-pdf', '.portfolio__aperture-cue', '.portfolio__work-index', '.portfolio__about', '.portfolio__contact']
          : ['body', '.portfolio__header', '.portfolio__navigation', 'main', 'h1', 'p', 'figure', 'details', 'summary', 'a'];
        const properties = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'backgroundColor', 'width', 'height', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'display', 'position', 'overflow', 'gap', 'gridTemplateColumns'];
        const styles = {};
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          if (!element) continue;
          const computed = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          styles[selector] = {
            rect: { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
            computed: Object.fromEntries(properties.map((property) => [property, computed[property]])),
          };
        }
        const meaningful = [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, main button, main figure, .portfolio__poster')];
        const overflow = meaningful.flatMap((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width && rect.height && (rect.left < -1 || rect.right > innerWidth + 1)
            ? [{ element: `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`, left: rect.left, right: rect.right }]
            : [];
        });
        const shifts = window.__m90Shifts ?? [];
        return {
          route: location.pathname,
          viewport: `${innerWidth}x${innerHeight}`,
          scrollWidth: document.documentElement.scrollWidth,
          documentOverflow: document.documentElement.scrollWidth > innerWidth,
          elementOverflow: overflow,
          fonts: { status: document.fonts.status, display: document.fonts.check('16px "Bricolage Grotesque"'), accent: document.fonts.check('16px Fraunces'), body: document.fonts.check('16px "IBM Plex Sans"') },
          styles,
          cls: shifts.filter((entry) => !entry.hadRecentInput).reduce((sum, entry) => sum + entry.value, 0),
          shifts,
        };
      });
      records.push({ revision, ...result });
      await context.close();
    }
  }
}

const reportDir = path.join(outputRun.directory, 'reports');
await mkdir(reportDir, { recursive: true });
await writeFile(path.join(reportDir, 'baseline-after-comparison.json'), JSON.stringify({
  browser: 'Chromium via Playwright 1.64.1',
  viewportList: viewports,
  routes,
  reducedMotion: true,
  settling: 'networkidle, document.fonts.ready, then four animation frames',
  roots,
  records,
}, null, 2));

const beforeMap = new Map(records.filter((entry) => entry.revision === 'before').map((entry) => [`${entry.route}|${entry.viewport}`, entry]));
const summaries = records.filter((entry) => entry.revision === 'after').map((after) => {
  const before = beforeMap.get(`${after.route}|${after.viewport}`);
  const differences = [];
  for (const [selector, values] of Object.entries(after.styles)) {
    const old = before?.styles[selector];
    if (!old) { differences.push(`${selector}: added to sampled style map`); continue; }
    for (const [property, value] of Object.entries(values.computed)) {
      if (old.computed[property] !== value) differences.push(`${selector}.${property}: ${old.computed[property]} → ${value}`);
    }
  }
  return { route: after.route, viewport: after.viewport, beforeCls: before?.cls, afterCls: after.cls, beforeOverflow: before?.documentOverflow, afterOverflow: after.documentOverflow, styleDifferenceCount: differences.length, styleDifferences: differences };
});
await writeFile(path.join(reportDir, 'baseline-after-summary.json'), JSON.stringify(summaries, null, 2));
console.log(JSON.stringify({ comparisons: summaries.length, cls: summaries.filter((entry) => entry.beforeCls || entry.afterCls), styleChanges: summaries.filter((entry) => entry.styleDifferenceCount), overflow: summaries.filter((entry) => entry.beforeOverflow || entry.afterOverflow) }, null, 2));
await browser.close();
completed = true;
await outputRun.complete();
} finally {
  if (!completed) {
    await browser?.close().catch(() => {});
    await outputRun.discardOnFailure();
  }
}
