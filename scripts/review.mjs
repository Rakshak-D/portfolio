/** Reproducible accessibility, lifecycle and load observations on the actual build. */
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const external = process.env.PORTFOLIO_BASE_URL;
const base = external ?? 'http://127.0.0.1:4321';
if (!external) await import('./serve.mjs');
const output = 'docs/evidence/rylix';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote'], headless: true,
});
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1700);
  const accessibility = [];
  async function scan(name) {
    const result = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    accessibility.push({ name, passes: result.passes.length, violations: result.violations.map(v => ({ id:v.id, impact:v.impact, description:v.description, nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})) })) });
  }
  await scan('desktop home');
  await page.screenshot({ path: `${output}/final-desktop.png` });
  const initialOpacity = await page.locator('.hero-ident').evaluate(el => Number(getComputedStyle(el).opacity));
  await page.mouse.wheel(0, 220);
  await page.waitForTimeout(350);
  const scrolledOpacity = await page.locator('.hero-ident').evaluate(el => Number(getComputedStyle(el).opacity));
  assert(scrolledOpacity < initialOpacity, 'First-visit title must participate in scroll fade.');
  await page.goto(base);
  await page.getByRole('button', { name: 'Index', exact:true }).click();
  await scan('open Index dialog');
  await page.locator('#index-panel a[href="/#contact"]').click();
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>document.activeElement?.id), 'contact-heading');
  await page.goto(base);
  await page.getByRole('button', { name: 'Pause motion', exact:true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await page.locator('html').getAttribute('data-motion'), 'reduced');
  await page.setViewportSize({ width:390, height:844 });
  await page.goto(base);
  await scan('mobile home, motion paused');
  await page.screenshot({ path: `${output}/final-mobile.png` });
  await page.locator('#afterimage').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await scan('mobile light study');
  await page.screenshot({ path: `${output}/final-mobile-afterimage.png` });
  await page.locator('#contact').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await scan('mobile contact');
  await page.screenshot({ path: `${output}/final-mobile-contact.png` });
  await page.setViewportSize({ width:1440, height:1000 });
  await page.goto(base);
  await page.locator('#afterimage').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await page.screenshot({ path: `${output}/final-afterimage.png` });
  await writeFile(`${output}/accessibility.json`, JSON.stringify({ browser:await browser.version(), date:new Date().toISOString(), accessibility, faults },null,2)+'\n');
  const failures = accessibility.flatMap(scan=>scan.violations);
  console.log(JSON.stringify({accessibilityScans:accessibility.length,violations:failures.length,lifecycleChecks:'passed'}));
  if (failures.length) console.log(JSON.stringify(failures));
  assert.equal(faults.length,0);

  // A fresh context prevents fonts, assets and visit-state caches affecting this run.
  const slow = await browser.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:1 });
  const measured = await slow.newPage();
  const cdp = await slow.newCDPSession(measured);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await measured.addInitScript(()=>{
    window.__observed = { lcp:0, cls:0, longTasks:[] };
    new PerformanceObserver(list=>{for(const e of list.getEntries())window.__observed.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__observed.cls+=e.value;}).observe({type:'layout-shift',buffered:true});
    new PerformanceObserver(list=>{for(const e of list.getEntries())window.__observed.longTasks.push(e.duration);}).observe({type:'longtask',buffered:true});
  });
  await measured.goto(base,{waitUntil:'networkidle'});
  await measured.waitForTimeout(1800);
  const metrics = await measured.evaluate(()=>({...window.__observed, paint:performance.getEntriesByType('paint').map(e=>({name:e.name,startTime:e.startTime})), navigation:performance.getEntriesByType('navigation').map(e=>e.toJSON()), resources:performance.getEntriesByType('resource').map(e=>({name:new URL(e.name).pathname,encodedBodySize:e.encodedBodySize,transferSize:e.transferSize,duration:e.duration}))}));
  const jsFiles=(await readdir('dist/_astro')).filter(file=>file.endsWith('.js'));
  const bundles=[];
  for(const file of jsFiles){const content=await readFile(`dist/_astro/${file}`);bundles.push({file,bytes:content.length,gzipBytes:gzipSync(content).length});}
  const report={date:new Date().toISOString(),url:base,browser:await browser.version(),scenario:'Cold 390×844 Chromium; 4× CPU slowdown; 1.6 Mbps download; 150 ms latency. Lab observation, not field data or a Lighthouse score.',metrics,bundles};
  await writeFile(`${output}/performance-lab.json`,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({LCP_ms:metrics.lcp,CLS:metrics.cls,longTasks:metrics.longTasks,jsBytes:bundles.reduce((sum,b)=>sum+b.bytes,0),jsGzipBytes:bundles.reduce((sum,b)=>sum+b.gzipBytes,0)}));
  assert.equal(failures.length,0,'Fix automated accessibility violations before release.');
} finally {
  await browser.close();
}
process.exit(0);
