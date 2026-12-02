import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const base = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:4321';
if (!process.env.PORTFOLIO_BASE_URL) await import('./serve.mjs');
const out = resolve('docs/evidence/rylix');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote'],
  } : {}),
});
const faults = [], accessibility = [];
async function scan(page, name) {
  const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  accessibility.push({ name, passes: report.passes.length, violations: report.violations.map(v => ({
    id: v.id, impact: v.impact, description: v.description,
    nodes: v.nodes.map(n => ({ target: n.target, failureSummary: n.failureSummary })),
  })) });
}
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  page.on('pageerror', e => faults.push(e.message));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-ready]');
  await page.waitForTimeout(1700);
  await page.screenshot({ path: out + '/final-desktop.png' });
  await scan(page, 'desktop home');
  await page.getByRole('button', { name: 'Index', exact: true }).click();
  await page.getByRole('dialog').waitFor();
  await page.screenshot({ path: out + '/final-index.png' });
  await scan(page, 'open Index');
  await page.keyboard.press('Escape');
  await page.locator('#afterimage').evaluate(el => el.scrollIntoView());
  await page.waitForTimeout(700);
  await page.screenshot({ path: out + '/final-afterimage.png' });
  const before = await page.locator('[data-ribbon] g>path').first().getAttribute('d');
  await page.locator('#focus').focus();
  await page.keyboard.press('End');
  await page.waitForTimeout(100);
  const after = await page.locator('[data-ribbon] g>path').first().getAttribute('d');
  if (before === after) throw new Error('Focus did not change the drawing');
  await page.screenshot({ path: out + '/final-afterimage-refocused.png' });
  await context.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  await mobile.addInitScript(() => { localStorage.setItem('rylix:motion', 'reduced'); localStorage.setItem('rylix:visited', '1'); });
  const small = await mobile.newPage();
  small.on('pageerror', e => faults.push(e.message));
  await small.goto(base, { waitUntil: 'networkidle' });
  await small.waitForSelector('html[data-ready]');
  await small.screenshot({ path: out + '/final-mobile.png' });
  await scan(small, 'mobile home, motion paused');
  await small.locator('#afterimage').evaluate(el => el.scrollIntoView());
  await small.screenshot({ path: out + '/final-mobile-afterimage.png' });
  await scan(small, 'mobile light study');
  await small.locator('#contact').evaluate(el => el.scrollIntoView());
  await small.screenshot({ path: out + '/final-mobile-contact.png' });
  await scan(small, 'mobile contact');
  await mobile.close();

  const studies = await browser.newContext({ reducedMotion: 'reduce' });
  const studyPage = await studies.newPage();
  for (const [size, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    await studyPage.setViewportSize({ width, height });
    for (const name of ['afterimage', 'stereoscope', 'palimpsest']) {
      await studyPage.goto(pathToFileURL(resolve('docs/studies/studies.html')).href + '#study-' + name);
      await studyPage.locator('button[data-study="' + name + '"]').click();
      await studyPage.waitForTimeout(400);
      await studyPage.screenshot({ path: resolve('docs/studies/' + name + '-' + size + '.png') });
    }
  }
  await studies.close();

  const cold = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const lab = await cold.newPage();
  const cdp = await cold.newCDPSession(lab);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await lab.addInitScript(() => {
    window.__rylixMetrics = { lcp: 0, cls: 0, longTasks: [] };
    new PerformanceObserver(list => { for (const e of list.getEntries()) window.__rylixMetrics.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__rylixMetrics.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(list => { for (const e of list.getEntries()) window.__rylixMetrics.longTasks.push(e.duration); }).observe({ type: 'longtask', buffered: true });
  });
  await lab.goto(base, { waitUntil: 'networkidle' });
  await lab.waitForTimeout(1600);
  const metrics = await lab.evaluate(() => ({
    ...window.__rylixMetrics,
    resources: performance.getEntriesByType('resource').map(e => ({ name: new URL(e.name).pathname, transferSize: e.transferSize, encodedBodySize: e.encodedBodySize, duration: e.duration })),
  }));
  const bundles = [];
  for (const file of await readdir('dist/_astro')) if (file.endsWith('.js')) {
    const bytes = await readFile('dist/_astro/' + file);
    bundles.push({ file, bytes: bytes.length, gzipBytes: gzipSync(bytes).length });
  }
  const version = browser.version(), date = new Date().toISOString();
  await writeFile(out + '/accessibility.json', JSON.stringify({ browser: version, date, accessibility, faults }, null, 2) + '\n');
  await writeFile(out + '/performance-lab.json', JSON.stringify({
    date, browser: version, url: base,
    scenario: 'Cold 390×844 Chromium; 4× CPU slowdown; 1.6 Mbps download; 150 ms latency. Local lab observation, not field data or Lighthouse.',
    metrics, bundles,
  }, null, 2) + '\n');
  const count = accessibility.reduce((n, a) => n + a.violations.length, 0);
  const report = '# Fresh cloud verification\n\n'
    + 'Recorded: ' + date + '\n\n'
    + 'Browser: Chromium ' + version + '. Five actual axe scans: ' + count + ' violations. Browser faults: ' + faults.length + '.\n\n'
    + 'Cold local mobile lab: LCP ' + Math.round(metrics.lcp) + ' ms; CLS ' + metrics.cls.toFixed(6) + '; long tasks ' + JSON.stringify(metrics.longTasks.map(Math.round)) + ' ms. This is lab evidence, not field data or a Lighthouse score.\n\n'
    + 'Screenshots in docs/evidence/rylix and the six regenerated study captures come from this cloud run. The full browser suite runs separately before this script. Its JSON report is copied to the evidence directory by the workflow.\n\n'
    + 'This reconstruction requires live deployment review before production. Chromium emulation is not physical-device or Safari/Firefox testing. Automated axe scans do not establish complete accessibility conformance.\n';
  await writeFile('docs/VERIFICATION.md', report);
  if (count || faults.length) throw new Error('Browser review found ' + count + ' accessibility violations and ' + faults.length + ' faults');
  console.log(JSON.stringify({ scans: accessibility.length, violations: count, faults: faults.length, metrics, bundles }));
  await cold.close();
} finally { await browser.close(); }
process.exit(0);
