import { expect, test, type Locator, type Page } from '@playwright/test';
import { getMainChapterNavigation } from './press-room-navigation';

type RGB = [number, number, number];

function luminance(color: RGB): number {
  const channels = color.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first: RGB, second: RGB): number {
  const firstLuminance = luminance(first);
  const secondLuminance = luminance(second);
  return (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05);
}

async function expectNoFocusableContentInsideHiddenRegions(page: Page) {
  await expect(page.locator('[aria-hidden="true"] a[href], [aria-hidden="true"] button, [aria-hidden="true"] input, [aria-hidden="true"] select, [aria-hidden="true"] textarea, [aria-hidden="true"] [tabindex]:not([tabindex="-1"])')).toHaveCount(0);
}

async function effectiveBackdrop(locator: Locator): Promise<RGB> {
  return locator.evaluate((element) => {
    const parse = (color: string) => {
      const values = color.match(/[\d.]+/g)?.map(Number);
      if (!values || values.length < 3) throw new Error(`Unsupported browser color value: ${color}`);
      return [values[0], values[1], values[2], values[3] ?? 1] as const;
    };
    const nodes: Element[] = [];
    for (let node = element.parentElement; node; node = node.parentElement) nodes.unshift(node);
    let background = [255, 255, 255];
    for (const node of nodes) {
      const layer = parse(getComputedStyle(node).backgroundColor);
      background = background.map((channel, index) => channel * (1 - layer[3]) + layer[index] * layer[3]);
    }
    return background as RGB;
  });
}

async function renderedForeground(locator: Locator): Promise<RGB> {
  return locator.evaluate((element) => {
    const values = getComputedStyle(element).color.match(/[\d.]+/g)?.map(Number);
    if (!values || values.length < 3) throw new Error('Unsupported browser text color');
    return [values[0], values[1], values[2]] as RGB;
  });
}

async function expectFocusRing(locator: Locator, coralDropShadowFallback = false) {
  await expect(locator).toBeFocused();
  const style = await locator.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      focusVisible: element.matches(':focus-visible'),
      outlineStyle: computed.outlineStyle,
      outlineColor: computed.outlineColor,
      outlineWidth: computed.outlineWidth,
      boxShadow: computed.boxShadow,
      filter: computed.filter,
    };
  });

  expect(style.focusVisible).toBe(true);
  const backdrop = await effectiveBackdrop(locator);
  const paper = [241, 236, 228] as RGB;
  const ink = [36, 22, 46] as RGB;
  if (coralDropShadowFallback) {
    expect(style.outlineStyle).toBe('none');
    expect(style.filter).toContain('drop-shadow');
    expect(style.filter).toContain('rgb(255, 112, 103)');
    expect(Math.max(contrastRatio([255, 112, 103], backdrop), contrastRatio(paper, backdrop))).toBeGreaterThanOrEqual(3);
    return;
  }

  expect(style.boxShadow).toContain('rgb(241, 236, 228)');
  if (style.outlineStyle !== 'none') {
    expect(style.outlineStyle).toBe('solid');
    expect(['3px', '5px']).toContain(style.outlineWidth);
    expect(style.outlineColor).toBe('rgb(36, 22, 46)');
  }

  expect(Math.max(contrastRatio(ink, backdrop), contrastRatio(paper, backdrop))).toBeGreaterThanOrEqual(3);
}

test('focus indicators retain a 3:1 palette edge on light and dark surfaces at desktop and mobile widths', async ({ page }) => {
  test.setTimeout(60_000);
  const cases = [
    { route: '/#about', selector: '.press-room__chapter-link[href="#about"]' },
    { route: '/#contact', selector: '.press-room__email-link' },
    { route: '/#work', selector: '#work-rag-pdf a[href="/work/rag-pdf"]' },
    { route: '/work/rag-pdf', selector: '.rag-study__opening-links a[href="#at-a-glance"]' },
    { route: '/work/sentinel', selector: '.sentinel-study__operations a' },
    { route: '/work/seo-sensei', selector: '.seo-study__reference' },
  ];

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const scenario of cases) {
      await page.goto(scenario.route);
      if (scenario.route.startsWith('/#')) await page.evaluate(() => document.fonts.ready.then(() => true));
      if (scenario.route.startsWith('/work/')) {
        const technicalSummary = page.locator('details > summary').filter({ hasText: 'Technical evidence:' });
        if (await technicalSummary.count()) await technicalSummary.click();
      }
      await page.keyboard.press('Tab');
      const target = scenario.selector === '.press-room__chapter-link[href="#about"]' && viewport.width <= 600
        ? (await getMainChapterNavigation(page)).getByRole('link', { name: 'About' })
        : page.locator(scenario.selector).first();
      await target.focus();
      await expectFocusRing(target);
    }

    await page.goto('/');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const chapterLink = (await getMainChapterNavigation(page)).getByRole('link', { name: 'Statement' });
    await chapterLink.focus();
    await expectFocusRing(chapterLink);
  }
});

test('representative body and secondary text meet WCAG AA after foreground compositing', async ({ page }) => {
  const samples = [
    { route: '/', selector: '#about dd' },
    { route: '/', selector: '#contact .press-room__email-link' },
    { route: '/work/rag-pdf', selector: '.rag-study__title-cut' },
    { route: '/work/rag-pdf', selector: '.rag-study__opening-foot span' },
    { route: '/work/rag-pdf', selector: '.rag-study__retrieval-join span:nth-child(2)' },
    { route: '/work/rag-pdf', selector: '.rag-study__evidence-rule span' },
    { route: '/work/rag-pdf', selector: '#limits [data-approved-copy]' },
    { route: '/work/sentinel', selector: '.sentinel-study__authorship-note' },
    { route: '/work/seo-sensei', selector: '.seo-study__verification-note' },
  ];

  for (const sample of samples) {
    await page.goto(sample.route);
    if (sample.route.startsWith('/work/')) {
      const detailsSummary = page.locator('summary').filter({ hasText: 'Technical evidence:' });
      if (await detailsSummary.count()) await detailsSummary.click();
      const nestedEvidenceSummary = page.locator('.sentinel-study__evidence-details > summary');
      if (sample.selector === '.sentinel-study__authorship-note' && await nestedEvidenceSummary.count()) {
        await nestedEvidenceSummary.click();
      }
    }
    const locator = page.locator(sample.selector).first();
    await expect(locator).toBeVisible();
    const text = await locator.evaluate((element) => {
      const parse = (color: string) => {
        const values = color.match(/[\d.]+/g)?.map(Number);
        if (!values || values.length < 3) throw new Error(`Unsupported browser color value: ${color}`);
        return [values[0], values[1], values[2], values[3] ?? 1] as const;
      };
      const layers: Element[] = [];
      for (let node: Element | null = element; node; node = node.parentElement) layers.unshift(node);
      let background: RGB = [255, 255, 255];
      for (const layer of layers) {
        const layerColor = parse(getComputedStyle(layer).backgroundColor);
        background = background.map((channel, index) => channel * (1 - layerColor[3]) + layerColor[index] * layerColor[3]) as RGB;
      }
      const style = getComputedStyle(element);
      const foreground = parse(style.color);
      const composited = foreground.slice(0, 3).map((channel, index) => channel * foreground[3] + background[index] * (1 - foreground[3])) as RGB;
      const size = Number.parseFloat(style.fontSize);
      const weight = Number.parseInt(style.fontWeight, 10);
      return {
        background,
        foreground: composited,
        minimum: size >= 24 || (size >= 18.67 && weight >= 700) ? 3 : 4.5,
        color: style.color,
        backgroundLayers: layers.map((layer) => getComputedStyle(layer).backgroundColor),
      };
    });

    const ratio = contrastRatio(text.foreground, text.background);
    expect(ratio, `${sample.route} ${sample.selector}; ${text.color} on ${text.backgroundLayers.join(' → ')}`).toBeGreaterThanOrEqual(text.minimum);
  }
});

test('SEO-Sensei dark-section kickers retain readable contrast at desktop, mobile, and 200% text', async ({ page }) => {
  const labels = [
    { id: 'my-contribution', name: 'My contribution' },
    { id: 'how-it-works', name: 'How it works' },
  ];
  const scenarios = [
    { width: 390, height: 844, enlarged: false },
    { width: 1440, height: 900, enlarged: false },
    { width: 390, height: 844, enlarged: true },
  ];

  for (const scenario of scenarios) {
    await page.setViewportSize({ width: scenario.width, height: scenario.height });
    await page.goto('/work/seo-sensei');
    if (scenario.enlarged) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });

    for (const label of labels) {
      const kicker = page.locator(`#${label.id} .seo-study__section-heading > .seo-study__kicker`);
      await expect(kicker).toHaveText(label.name);
      await expect(kicker).toBeVisible();

      const foreground = await renderedForeground(kicker);
      const background = await effectiveBackdrop(kicker);
      const ratio = contrastRatio(foreground, background);
      expect.soft(
        ratio,
        `${label.name} at ${scenario.width}px${scenario.enlarged ? ' with 200% root text' : ''}: ${foreground.join(',')} on ${background.join(',')}`,
      ).toBeGreaterThanOrEqual(4.5);

      if (scenario.enlarged) {
        const bounds = await kicker.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          return { left: rect.left, right: rect.right, scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
        });
        expect(bounds.left, `${label.name} should remain within the left viewport edge`).toBeGreaterThanOrEqual(0);
        expect(bounds.right, `${label.name} should remain within the right viewport edge`).toBeLessThanOrEqual(scenario.width);
        expect(bounds.scrollWidth, `${label.name} should wrap without clipping`).toBeLessThanOrEqual(bounds.clientWidth);
      }
    }
  }
});

test('generated RAG-PDF diagram counters retain readable text contrast on paper', async ({ page }) => {
  await page.goto('/work/rag-pdf');
  await page.locator('.rag-study__details > summary').click();
  const items = page.locator('.rag-study__map-notes li');
  await expect(items).toHaveCount(4);

  for (const item of await items.all()) {
    const color = await item.evaluate((element) => getComputedStyle(element, '::before').color);
    const values = color.match(/[\d.]+/g)?.map(Number);
    expect(values, `Unsupported generated counter color: ${color}`).toBeDefined();
    const foreground = values!.slice(0, 3) as RGB;
    expect(contrastRatio(foreground, await effectiveBackdrop(item)), `${color} generated counter on paper`).toBeGreaterThanOrEqual(4.5);
  }
});

test('diagram connectors and SEO weight bars retain non-text contrast against their actual fields', async ({ page }) => {
  const diagrams = [
    {
      route: '/work/rag-pdf',
      selectors: ['.rag-study__map-art .diagram__flow', '.rag-study__map-art .diagram__boundary'],
      surfaces: [[228, 220, 209], [241, 236, 228]] as RGB[],
    },
    {
      route: '/work/sentinel',
      selectors: ['.sentinel-study__map-art .diagram__flow', '.sentinel-study__map-art .diagram__separation'],
      surfaces: [[228, 220, 209], [241, 236, 228]] as RGB[],
    },
  ];

  for (const diagram of diagrams) {
    await page.goto(diagram.route);
    await page.locator('summary').filter({ hasText: 'Technical evidence:' }).click();
    for (const selector of diagram.selectors) {
      const shapes = await page.locator(selector).evaluateAll((elements) => elements.map((element) => {
        const shape = element as SVGElement;
        const color = shape.getAttribute('stroke') && shape.getAttribute('stroke') !== 'none'
          ? shape.getAttribute('stroke')!
          : shape.getAttribute('fill')!;
        const hex = color.match(/^#([\da-f]{6})$/i)?.[1];
        if (hex) return [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16)) as RGB;
        const values = color.match(/[\d.]+/g)?.map(Number);
        if (!values || values.length < 3) throw new Error(`Unsupported SVG paint value: ${color}`);
        return [values[0], values[1], values[2]] as RGB;
      }));
      expect(shapes.length, `${diagram.route} ${selector} should exist`).toBeGreaterThan(0);
      for (const color of shapes) {
        for (const surface of diagram.surfaces) expect(contrastRatio(color, surface)).toBeGreaterThanOrEqual(3);
      }
    }
  }

  await page.goto('/work/seo-sensei');
  await page.locator('.seo-study__details > summary').click();
  const bars = await page.locator('.seo-study__weight-bar > span').evaluateAll((elements) => elements.map((element) => {
    const bar = element as HTMLElement;
    const track = bar.parentElement!;
    const parse = (color: string) => color.match(/[\d.]+/g)!.map(Number);
    const fill = parse(getComputedStyle(bar).backgroundColor);
    const trackColor = parse(getComputedStyle(track).backgroundColor);
    const pagePaper = [241, 236, 228];
    const compositeTrack = trackColor.slice(0, 3).map((channel, index) => channel * (trackColor[3] ?? 1) + pagePaper[index] * (1 - (trackColor[3] ?? 1)));
    return { fill, track: compositeTrack as RGB, hidden: track.getAttribute('aria-hidden') };
  }));
  expect(bars.length).toBeGreaterThan(0);
  for (const bar of bars) {
    expect(bar.hidden).toBe('true');
    expect(contrastRatio(bar.fill as RGB, bar.track)).toBeGreaterThanOrEqual(3);
  }
});

test('project lettering and labels on coral poster plates meet text contrast', async ({ page }) => {
  const posters = [
    {
      route: '/work/rag-pdf',
      title: 'PDF',
      textSelector: '[data-ink-plate="rag-pdf"] text',
      plateSelector: '[data-ink-plate="rag-coral"] path:first-child',
    },
    {
      route: '/work/aura',
      title: 'MANAGED TASK',
      textSelector: '[data-ink-plate="aura-task"] text',
      plateSelector: '[data-ink-plate="aura-task"] rect',
    },
    {
      route: '/work/sentinel',
      title: 'TI',
      textSelector: '[data-ink-plate="sentinel-coral"] text',
      plateSelector: '[data-ink-plate="sentinel-coral"] path',
    },
  ];

  for (const poster of posters) {
    await page.goto(poster.route);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const letters = page.locator(poster.textSelector).first();
    const plate = page.locator(poster.plateSelector).first();
    await expect(letters).toHaveText(poster.title);
    const [foreground, background] = await Promise.all([
      letters.evaluate((element) => getComputedStyle(element).fill),
      plate.evaluate((element) => getComputedStyle(element).fill),
    ]);
    const color = (value: string): RGB => {
      const channels = value.match(/[\d.]+/g)?.map(Number);
      if (!channels || channels.length < 3) throw new Error(`Unsupported SVG color: ${value}`);
      return [channels[0], channels[1], channels[2]];
    };

    expect(contrastRatio(color(foreground), color(background)), `${poster.title} on ${background}`).toBeGreaterThanOrEqual(4.5);
  }

  await page.goto('/work/rag-pdf');
  const pdfTitle = page.locator('[data-ink-plate="rag-pdf"] text').first();
  const darkCut = page.locator('[data-ink-plate="rag-coral"] path:nth-child(2)').first();
  const [titleBounds, cutBounds] = await Promise.all([
    pdfTitle.evaluate((element) => {
      const { x, width } = (element as SVGGraphicsElement).getBBox();
      return { right: x + width };
    }),
    darkCut.evaluate((element) => {
      const { x } = (element as SVGGraphicsElement).getBBox();
      return { left: x };
    }),
  ]);
  expect(titleBounds.right, 'The ink title should not disappear into the overlapping ink cut').toBeLessThanOrEqual(cutBounds.left);
});

test('paper-surface source links keep readable text contrast when hovered', async ({ page }) => {
  const cases = [
    { route: '/#work', selector: '#work-rag-pdf a[href="/work/rag-pdf"]' },
    { route: '/work/sentinel', selector: '.sentinel-study__entries .sentinel-study__references a' },
    { route: '/work/seo-sensei', selector: '.seo-study__reference' },
    { route: '/work/seo-sensei', selector: '.seo-study__verification-grid a' },
  ];

  for (const sample of cases) {
    await page.goto(sample.route);
    if (sample.route.startsWith('/work/')) await page.locator('summary').filter({ hasText: 'Technical evidence:' }).click();
    const link = page.locator(sample.selector).first();
    await expect(link).toBeVisible();
    await link.hover();
    const foreground = await renderedForeground(link);
    expect(contrastRatio(foreground, await effectiveBackdrop(link))).toBeGreaterThanOrEqual(4.5);
  }

  await page.goto('/work/seo-sensei');
  const darkLink = page.locator('.seo-study__hero-links a').first();
  await darkLink.hover();
  expect(contrastRatio(await renderedForeground(darkLink), await effectiveBackdrop(darkLink))).toBeGreaterThanOrEqual(4.5);
});

test('the homepage exposes semantic chapter names and keeps essential links out of hidden regions', async ({ page }) => {
  await page.goto('/');
  await expectNoFocusableContentInsideHiddenRegions(page);
  await expect((await getMainChapterNavigation(page))).toBeVisible();
  for (const label of ['Rakshak D', 'Statement', 'Work', 'Also built', 'Toolbox', 'About', 'Get in touch']) {
    await expect(page.getByRole('region', { name: label, exact: true })).toBeVisible();
  }
  await expect(page.locator('#work article')).toHaveCount(3);
  await expect(page.locator('#also-built').getByRole('heading', { level: 3, name: 'Sentinel' })).toBeVisible();
  await expectNoFocusableContentInsideHiddenRegions(page);
});
