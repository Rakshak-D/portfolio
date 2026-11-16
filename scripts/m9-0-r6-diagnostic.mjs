import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createEvidenceOutputRun } from './m9-0-output.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const allVariants = [
  { key: 'main', baseURL: 'http://127.0.0.1:4322' },
  { key: 'm9-local', baseURL: 'http://127.0.0.1:4321' },
];
const allScenarios = [
  { key: 'clean-home', hash: '', motion: 'no-preference' },
  { key: 'work-anchor', hash: '#work-index', motion: 'no-preference' },
  { key: 'work-anchor-reduced', hash: '#work-index', motion: 'reduce' },
];
const variants = process.env.R6_VARIANT ? allVariants.filter((variant) => variant.key === process.env.R6_VARIANT) : allVariants;
const scenarios = process.env.R6_SCENARIO ? allScenarios.filter((scenario) => scenario.key === process.env.R6_SCENARIO) : allScenarios;
const repetitions = Number(process.env.R6_REPETITIONS ?? 5);
if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 5) {
  throw new Error('R6_REPETITIONS must be an integer from 1 through 5.');
}
const outputRun = await createEvidenceOutputRun(process.env.M9_OUTPUT_DIR, root);
const outputDirectory = outputRun.directory;
const viewport = { width: 412, height: 823 };
const cpuThrottleRate = 4;
const network = { latency: 150, downloadKbps: 1600, uploadKbps: 750, type: 'cellular3g' };

const instrumentation = () => {
  const result = {
    startedAt: performance.now(),
    requestedHash: location.hash,
    events: [],
    samples: [],
    fonts: [],
    transitions: [],
    animations: [],
    scrolls: [],
    errors: [],
  };
  window.__m9r6 = result;

  const rect = (element) => {
    if (!element?.getBoundingClientRect) return null;
    const box = element.getBoundingClientRect();
    return { x: box.x, y: box.y, width: box.width, height: box.height, top: box.top, right: box.right, bottom: box.bottom, left: box.left };
  };
  const selector = (node) => {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return node?.nodeName ?? null;
    const pieces = [];
    let element = node;
    while (element && element.nodeType === Node.ELEMENT_NODE && pieces.length < 5) {
      let name = element.tagName.toLowerCase();
      if (element.id) {
        name += `#${element.id}`;
        pieces.unshift(name);
        break;
      }
      if (typeof element.className === 'string' && element.className.trim()) {
        const classes = element.className.trim().split(/\s+/).slice(0, 3).join('.');
        name += `.${classes}`;
      }
      pieces.unshift(name);
      element = element.parentElement;
    }
    return pieces.join(' > ');
  };
  const state = () => {
    const html = document.documentElement;
    const body = document.body;
    const scene = document.querySelector('.portfolio__scene');
    const art = document.querySelector('.portfolio__art-field');
    const workIndex = document.querySelector('#work-index');
    const name = document.querySelector('.portfolio__name');
    const descriptor = document.querySelector('.portfolio__descriptor');
    const statement = document.querySelector('.portfolio__identity-statement');
    const running = document.getAnimations().filter((animation) => animation.playState === 'running');
    return {
      time: performance.now(),
      readyState: document.readyState,
      hash: location.hash,
      scrollY: window.scrollY,
      hydrated: html?.dataset.portfolioHydrated === 'true',
      activeState: scene?.getAttribute('data-state') ?? null,
      scene: rect(scene),
      artField: rect(art),
      workIndex: rect(workIndex),
      name: rect(name),
      descriptor: rect(descriptor),
      statement: rect(statement),
      fontsStatus: document.fonts?.status ?? 'unsupported',
      displayFont: name ? getComputedStyle(name).fontFamily : null,
      bodyFont: body ? getComputedStyle(body).fontFamily : null,
      overflow: html ? { clientWidth: html.clientWidth, scrollWidth: html.scrollWidth } : null,
      runningAnimations: running.slice(0, 30).map((animation) => {
        const target = animation.effect?.target;
        const timing = animation.effect?.getComputedTiming?.();
        return {
          name: animation.animationName ?? animation.transitionProperty ?? null,
          playState: animation.playState,
          currentTime: animation.currentTime,
          target: selector(target),
          duration: timing?.duration ?? null,
        };
      }),
    };
  };
  const record = (type, details = {}) => result.events.push({ type, ...state(), ...details });

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        result.events.push({
          type: 'layout-shift',
          time: entry.startTime,
          value: entry.value,
          hadRecentInput: entry.hadRecentInput,
          sources: (entry.sources ?? []).map((source) => ({
            selector: selector(source.node),
            previousRect: source.previousRect,
            currentRect: source.currentRect,
            measuredRectNow: rect(source.node),
          })),
          state: state(),
        });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (error) {
    result.errors.push(`layout-shift observer: ${String(error)}`);
  }
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) result.events.push({ type: 'paint', name: entry.name, time: entry.startTime });
    }).observe({ type: 'paint', buffered: true });
  } catch (error) {
    result.errors.push(`paint observer: ${String(error)}`);
  }

  const observeDOM = () => {
    const htmlObserver = new MutationObserver((records) => {
      for (const mutation of records) {
        if (mutation.attributeName === 'data-portfolio-hydrated') record('hydration-attribute', { value: document.documentElement.dataset.portfolioHydrated ?? null });
      }
    });
    htmlObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-portfolio-hydrated'] });

    const scene = document.querySelector('.portfolio__scene');
    if (scene) {
      const sceneObserver = new MutationObserver((records) => {
        for (const mutation of records) if (mutation.attributeName === 'data-state') record('scene-state', { value: scene.getAttribute('data-state') });
      });
      sceneObserver.observe(scene, { attributes: true, attributeFilter: ['data-state'] });
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) record('resize', { target: selector(entry.target), contentRect: { width: entry.contentRect.width, height: entry.contentRect.height } });
      });
      resizeObserver.observe(scene);
      const art = scene.querySelector('.portfolio__art-field');
      if (art) resizeObserver.observe(art);
      const work = document.querySelector('#work-index');
      if (work) resizeObserver.observe(work);
    }
    record('dom-content-ready');
  };
  document.addEventListener('DOMContentLoaded', observeDOM, { once: true });
  if (document.readyState !== 'loading') observeDOM();
  window.addEventListener('load', () => record('window-load'), { once: true });
  window.addEventListener('hashchange', () => record('hashchange'));
  window.addEventListener('scroll', () => {
    if (result.scrolls.length < 80) result.scrolls.push(state());
  }, { passive: true });
  document.addEventListener('transitionrun', (event) => {
    if (!(event.target instanceof Element)) return;
    const computed = getComputedStyle(event.target);
    const properties = computed.transitionProperty.split(',').map((value) => value.trim());
    const layoutProperties = ['top', 'left', 'width', 'height', 'margin', 'font-size'];
    result.transitions.push({
      type: 'transitionrun', time: performance.now(), target: selector(event.target), property: event.propertyName,
      duration: computed.transitionDuration, configuredProperties: properties,
      layoutProperty: layoutProperties.includes(event.propertyName), rect: rect(event.target), state: state(),
    });
  }, true);
  for (const eventName of ['animationstart', 'animationend', 'animationcancel']) {
    document.addEventListener(eventName, (event) => {
      if (result.animations.length < 100) result.animations.push({ type: eventName, time: performance.now(), animationName: event.animationName, target: selector(event.target), state: state() });
    }, true);
  }
  document.fonts?.addEventListener('loading', () => result.fonts.push({ type: 'loading', time: performance.now(), status: document.fonts.status }));
  document.fonts?.addEventListener('loadingdone', (event) => result.fonts.push({ type: 'loadingdone', time: performance.now(), status: document.fonts.status, faces: [...event.fontfaces].map((face) => ({ family: face.family, status: face.status })) }));
  document.fonts?.addEventListener('loadingerror', (event) => result.fonts.push({ type: 'loadingerror', time: performance.now(), faces: [...event.fontfaces].map((face) => face.family) }));

  for (const at of [0, 100, 250, 500, 800, 1200, 2000, 3500, 5000]) {
    setTimeout(() => result.samples.push({ requestedAt: at, ...state() }), at);
  }
};

function standardizedSessionCLS(entries) {
  const eligible = entries.filter((entry) => entry.type === 'layout-shift' && !entry.hadRecentInput).sort((a, b) => a.time - b.time);
  let sessionStart = null;
  let previousTime = null;
  let sum = 0;
  let maximum = 0;
  const windows = [];
  for (const entry of eligible) {
    const gap = previousTime === null ? Infinity : entry.time - previousTime;
    const age = sessionStart === null ? Infinity : entry.time - sessionStart;
    if (sessionStart === null || gap >= 1000 || age >= 5000) {
      if (sessionStart !== null) windows.push({ start: sessionStart, end: previousTime, value: sum });
      sessionStart = entry.time;
      sum = entry.value;
    } else sum += entry.value;
    previousTime = entry.time;
    maximum = Math.max(maximum, sum);
  }
  if (sessionStart !== null) windows.push({ start: sessionStart, end: previousTime, value: sum });
  return { value: maximum, windows };
}

function compactRun(run) {
  const shifts = run.events.filter((event) => event.type === 'layout-shift');
  const cls = standardizedSessionCLS(shifts);
  const paints = Object.fromEntries(run.events.filter((event) => event.type === 'paint').map((event) => [event.name, event.time]));
  const uniqueShiftSelectors = [...new Set(shifts.flatMap((entry) => entry.sources.map((source) => source.selector).filter(Boolean)))];
  return {
    variant: run.variant,
    scenario: run.scenario,
    repetition: run.repetition,
    motion: run.motion,
    cls: cls.value,
    clsWindows: cls.windows,
    rawShiftCount: shifts.length,
    rawShiftValue: shifts.reduce((total, entry) => total + entry.value, 0),
    recentInputShiftCount: shifts.filter((entry) => entry.hadRecentInput).length,
    individualShifts: shifts.map((entry) => ({ time: entry.time, value: entry.value, hadRecentInput: entry.hadRecentInput, sources: entry.sources })),
    impactedSelectors: uniqueShiftSelectors,
    paints,
    finalState: run.finalState,
    samples: run.samples,
    events: run.events,
    transitions: run.transitions,
    animationEvents: run.animations,
    scrolls: run.scrolls,
    fontEvents: run.fonts,
    fonts: run.fontResources,
    scripts: run.scripts,
    extensionRequests: run.extensionRequests,
    pageErrors: run.pageErrors,
    consoleErrors: run.consoleErrors,
  };
}

let browser;
try {
browser = await chromium.launch({ headless: true });
const runs = [];
const screenshots = [];
try {
  for (const variant of variants) {
    for (const scenario of scenarios) {
      for (let repetition = 1; repetition <= repetitions; repetition += 1) {
        const context = await browser.newContext({
          viewport,
          deviceScaleFactor: 1,
          isMobile: true,
          hasTouch: true,
          reducedMotion: scenario.motion,
        });
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: network.latency,
          downloadThroughput: network.downloadKbps * 1024 / 8,
          uploadThroughput: network.uploadKbps * 1024 / 8,
          connectionType: network.type,
        });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuThrottleRate });
        await page.addInitScript(instrumentation);
        const pageErrors = [];
        const consoleErrors = [];
        const extensionRequests = [];
        page.on('pageerror', (error) => pageErrors.push({ message: error.message, stack: error.stack }));
        page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
        page.on('request', (request) => {
          if (/^(chrome|moz)-extension:/i.test(request.url())) extensionRequests.push(request.url());
        });
        const url = `${variant.baseURL}/${scenario.hash}`;
        const startWallTime = new Date().toISOString();
        await page.goto(url, { waitUntil: 'load', timeout: 30000 });
        await page.waitForFunction(() => document.documentElement.dataset.portfolioHydrated === 'true', null, { timeout: 8000 }).catch(() => {});
        await page.evaluate(() => document.fonts?.ready);
        await page.waitForFunction(() => performance.now() >= 5200, null, { timeout: 12000 });
        const detail = await page.evaluate(() => {
          const instrumentation = window.__m9r6;
          const resources = performance.getEntriesByType('resource');
          return {
            finalState: {
              url: location.href,
              hash: location.hash,
              scrollY: window.scrollY,
              hydrated: document.documentElement.dataset.portfolioHydrated === 'true',
              sceneState: document.querySelector('.portfolio__scene')?.getAttribute('data-state') ?? null,
              fontsStatus: document.fonts?.status ?? 'unsupported',
              overflow: { clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth },
            },
            events: instrumentation.events,
            samples: instrumentation.samples,
            transitions: instrumentation.transitions,
            animations: instrumentation.animations,
            scrolls: instrumentation.scrolls,
            fonts: instrumentation.fonts,
            errors: instrumentation.errors,
            fontResources: resources.filter((resource) => /\.woff2?(?:\?|$)/i.test(resource.name)).map((resource) => ({ name: resource.name, startTime: resource.startTime, duration: resource.duration, transferSize: resource.transferSize, responseEnd: resource.responseEnd })),
            scripts: [...document.scripts].filter((script) => script.src).map((script) => script.src),
          };
        });
        const run = {
          variant: variant.key,
          scenario: scenario.key,
          motion: scenario.motion,
          repetition,
          startWallTime,
          events: detail.events,
          samples: detail.samples,
          transitions: detail.transitions,
          animations: detail.animations,
          scrolls: detail.scrolls,
          fonts: detail.fonts,
          fontResources: detail.fontResources,
          finalState: detail.finalState,
          scripts: detail.scripts,
          extensionRequests,
          pageErrors,
          consoleErrors,
        };
        runs.push(compactRun(run));
        if (repetition === 1) {
          const filename = `${variant.key}-${scenario.key}-412x823-settled.png`;
          const screenshotPath = path.join(outputDirectory, filename);
          await page.screenshot({ path: screenshotPath, fullPage: false, animations: 'allow' });
          screenshots.push(filename);
        }
        console.log(`${variant.key} ${scenario.key} ${repetition}/${repetitions} CLS=${runs.at(-1).cls} raw=${runs.at(-1).rawShiftCount} scrollY=${detail.finalState.scrollY}`);
        await context.close();
      }
    }
  }

  const accessibilityContext = await browser.newContext({ viewport, reducedMotion: 'reduce' });
  const accessibilityPage = await accessibilityContext.newPage();
  const axSession = await accessibilityContext.newCDPSession(accessibilityPage);
  await axSession.send('DOM.enable');
  await axSession.send('Accessibility.enable');
  await accessibilityPage.goto('http://127.0.0.1:4321/#work-index', { waitUntil: 'load' });
  await accessibilityPage.waitForFunction(() => document.documentElement.dataset.portfolioHydrated === 'true');
  await accessibilityPage.waitForFunction(() => document.querySelector('.portfolio__scene')?.getAttribute('data-state') === 'work');
  const posterNames = [];
  for (const selectorText of ['.portfolio__poster--rag-pdf', '.portfolio__poster--seo-sensei', '.portfolio__poster--aura']) {
    const { nodeId } = await axSession.send('DOM.getDocument').then((rootDocument) => axSession.send('DOM.querySelector', { nodeId: rootDocument.root.nodeId, selector: selectorText }));
    const ax = await axSession.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
    const domInfo = await accessibilityPage.locator(selectorText).evaluate((element) => ({
      ariaLabel: element.getAttribute('aria-label'),
      ariaHidden: element.getAttribute('aria-hidden'),
      tabIndex: element.tabIndex,
      visible: Boolean(element.getClientRects().length),
      directVisibleText: [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent?.trim()).filter(Boolean),
      artworkText: [...element.querySelectorAll('svg text')].map((node) => node.textContent?.trim()).filter(Boolean),
      cueText: element.querySelector('.portfolio__aperture-cue')?.innerText ?? null,
    }));
    posterNames.push({ selector: selectorText, dom: domInfo, axNodes: ax.nodes.map((node) => ({ role: node.role?.value, name: node.name?.value, ignored: node.ignored, properties: node.properties?.map((property) => ({ name: property.name, value: property.value?.value })) })) });
  }
  await accessibilityContext.close();

  const groups = {};
  for (const run of runs) {
    const key = `${run.variant} / ${run.scenario}`;
    (groups[key] ??= []).push(run.cls);
  }
  const summary = Object.fromEntries(Object.entries(groups).map(([key, values]) => {
    const sorted = [...values].sort((a, b) => a - b);
    return [key, { individual: values, median: sorted[Math.floor(sorted.length / 2)], min: sorted[0], max: sorted.at(-1) }];
  }));
  const resourceSummary = [...new Set(runs.flatMap((run) => run.scripts))].map((url) => ({ url, sameOrigin: url.startsWith('http://127.0.0.1:4321') || url.startsWith('http://127.0.0.1:4322') }));
  const output = {
    createdAt: new Date().toISOString(),
    methodology: { viewport, deviceScaleFactor: 1, isMobile: true, hasTouch: true, cpuThrottleRate, network, cacheDisabled: true, repetitions, scenarios, browser: browser.version(), note: 'A clean Playwright Chromium context contains no installed browser extensions. Owner-supplied Lighthouse result remains a separate measurement.' },
    summary,
    screenshots,
    extensionRequests: [...new Set(runs.flatMap((run) => run.extensionRequests))],
    scripts: resourceSummary,
    accessibility: posterNames,
    runs,
  };
  await writeFile(path.join(outputDirectory, 'diagnostic-runs.json'), JSON.stringify(output, null, 2));
  const lines = [
    '# M9-0-R6 Playwright CLS diagnostic',
    '',
    `Captured ${output.createdAt} with Chromium ${browser.version()}.`,
    `Viewport ${viewport.width}×${viewport.height}, mobile emulation, DPR 1, CPU ${cpuThrottleRate}×, ${network.latency}ms latency / ${network.downloadKbps}kbps down / ${network.uploadKbps}kbps up; cache disabled. Five fresh-context repetitions per scenario/build.`,
    '',
    '| Build / scenario | Individual standardized CLS | Median | Range |',
    '| --- | --- | ---: | ---: |',
    ...Object.entries(summary).map(([key, value]) => `| ${key} | ${value.individual.map((number) => number.toFixed(8)).join(', ')} | ${value.median.toFixed(8)} | ${value.min.toFixed(8)}–${value.max.toFixed(8)} |`),
    '',
    `Clean Playwright Chromium extension requests: ${output.extensionRequests.length}.`,
    `Screenshots: ${screenshots.join(', ')}.`,
  ];
  await writeFile(path.join(outputDirectory, 'CLS_SUMMARY.md'), lines.join('\n') + '\n');
} finally {
  await browser?.close();
}
await outputRun.complete();
} catch (error) {
  await outputRun.discardOnFailure();
  throw error;
}
