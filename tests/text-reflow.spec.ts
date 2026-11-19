import { expect, test, type Locator, type Page } from '@playwright/test';
import { getMainChapterNavigation } from './press-room-navigation';

const enlargedWidths = [320, 390] as const;

async function enlargeRootText(page: Page) {
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function expectTextGeometry(page: Page, target: string | Locator) {
  const selector = typeof target === 'string' ? target : 'selected navigation link';
  const locator = typeof target === 'string' ? page.locator(target) : target;
  const failures = await locator.evaluateAll((elements) => {
    const viewportWidth = document.documentElement.clientWidth;
    const issues: string[] = [];

    for (const element of elements) {
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;

      const elementRect = element.getBoundingClientRect();
      const label = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}.${(element as HTMLElement).className.toString().replaceAll(' ', '.')}`;
      const textRects: DOMRect[] = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        textRects.push(...Array.from(range.getClientRects()));
      }

      if (elementRect.width > 0 && element.scrollWidth > element.clientWidth + 2) {
        issues.push(`${label}: content width ${element.scrollWidth}px exceeds box ${element.clientWidth}px`);
      }

      for (const rect of textRects) {
        if (rect.left < -1 || rect.right > viewportWidth + 1) {
          issues.push(`${label}: text range ${rect.left.toFixed(1)}–${rect.right.toFixed(1)}px crosses the ${viewportWidth}px viewport`);
        }
        if (rect.left < elementRect.left - 2 || rect.right > elementRect.right + 2) {
          issues.push(`${label}: text range ${rect.left.toFixed(1)}–${rect.right.toFixed(1)}px escapes its ${elementRect.left.toFixed(1)}–${elementRect.right.toFixed(1)}px box`);
        }

        for (let ancestor = element.parentElement; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
          const ancestorStyle = getComputedStyle(ancestor);
          if (!['hidden', 'clip', 'auto', 'scroll'].includes(ancestorStyle.overflowX)) continue;
          const clipRect = ancestor.getBoundingClientRect();
          if (rect.left < clipRect.left - 2 || rect.right > clipRect.right + 2) {
            issues.push(`${label}: text crosses clipped ancestor ${ancestor.tagName.toLowerCase()}.${(ancestor as HTMLElement).className.toString().replaceAll(' ', '.')}`);
          }
        }
      }
    }

    return issues;
  });

  expect(failures, `${selector} should remain readable inside its rendered boxes`).toEqual([]);
}

async function expectNavigationUsable(page: Page, viewportWidth: number, navigation: Locator) {
  const links = navigation.getByRole('link');
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box, await link.innerText()).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewportWidth + 1);
    await expectTextGeometry(page, link);
  }
}

async function expectWordsStayIntact(locator: ReturnType<Page['locator']>, words: string[]) {
  const lineCounts = await locator.evaluate((element, searchWords) => searchWords.map((word) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const offset = node.textContent?.indexOf(word) ?? -1;
      if (offset < 0) continue;
      const range = document.createRange();
      range.setStart(node, offset);
      range.setEnd(node, offset + word.length);
      return range.getClientRects().length;
    }
    return 0;
  }), words);
  expect(lineCounts, `${words.join(', ')} should not break inside a word`).toEqual(words.map(() => 1));
}

test('homepage chapters, project links and personal sections reflow at 200% root text', async ({ page }) => {
  for (const width of enlargedWidths) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await enlargeRootText(page);

    const mainNavigation = (await getMainChapterNavigation(page));
    await expectNavigationUsable(page, width, mainNavigation);
    for (const label of ['Hero', 'Statement', 'Work', 'Also built', 'Toolbox', 'About', 'Contact']) {
      const link = mainNavigation.getByRole('link', { name: label });
      await expect(link).toBeVisible();
      await link.focus();
      await expect(link).toBeFocused();
      await expectTextGeometry(page, mainNavigation.getByRole('link', { name: label }));
    }

    await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
    await expect(page.locator('.press-room__hero-introduction')).toBeVisible();
    await expect(page.locator('#statement').getByRole('heading', { name: 'Statement' })).toBeVisible();
    await expectTextGeometry(page, '.press-room__hero h1, .press-room__hero-introduction, .press-room__hero-action, #statement h2, #statement > p');
    await expectWordsStayIntact(page.locator('.press-room__hero h1'), ['Rakshak']);

    const rows = page.locator('#work article');
    await expect(rows).toHaveCount(3);
    await expectTextGeometry(page, '#work article h3, #work article p, #work article a');
    for (const title of ['RAG-PDF', 'SEO-Sensei', 'AURA']) {
      const row = rows.filter({ has: page.getByRole('heading', { name: title, exact: true }) });
      await expect(row.getByRole('heading', { name: title, exact: true })).toBeVisible();
      await expect(row.getByRole('link', { name: 'Read case study' })).toBeVisible();
      await expect(row.getByRole('link', { name: 'View source' })).toBeVisible();
    }

    const secondary = page.locator('#also-built');
    await secondary.scrollIntoViewIfNeeded();
    await expect(secondary.getByRole('heading', { name: 'Also built' })).toBeVisible();
    await expect(secondary.getByRole('heading', { name: 'Sentinel' })).toBeVisible();
    await expectTextGeometry(page, '#also-built h2, #also-built h3, #also-built p, #also-built a');
    await expectWordsStayIntact(secondary.getByRole('heading', { name: 'Sentinel' }), ['Sentinel']);
    const sentinelCaseStudyLink = secondary.getByRole('link', { name: /Read the Sentinel case study/ });
    const sentinelLinkBounds = await sentinelCaseStudyLink.boundingBox();
    expect(sentinelLinkBounds).toBeTruthy();
    expect(sentinelLinkBounds!.x).toBeGreaterThanOrEqual(0);
    expect(sentinelLinkBounds!.x + sentinelLinkBounds!.width).toBeLessThanOrEqual(width + 1);
    expect(sentinelLinkBounds!.height).toBeGreaterThanOrEqual(44);

    const about = mainNavigation.getByRole('link', { name: 'About' });
    await about.click();
    await expect(page).toHaveURL(/#about$/);
    await expect(page.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
    await expectTextGeometry(page, '#about h2, #about dt, #about dd');

    const contactNavigation = await getMainChapterNavigation(page);
    const contact = contactNavigation.getByRole('link', { name: 'Contact' });
    await contact.click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Get in touch' })).toBeVisible();
    const contactLinks = page.locator('#contact a');
    await expect(contactLinks).toHaveCount(3);
    await expect(contactLinks.nth(0)).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
    await expect(contactLinks.nth(1)).toHaveAttribute('href', 'https://github.com/Rakshak-D');
    await expect(contactLinks.nth(2)).toHaveAttribute('href', 'https://www.linkedin.com/in/rakshak-d');
    await expectTextGeometry(page, '#contact h2, #contact p, #contact a');
    for (const link of await contactLinks.all()) {
      const box = await link.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    }
  }
});

test('RAG-PDF image retrieval note remains visible at enlarged root text', async ({ browser }) => {
  for (const { width, scale } of [
    { width: 320, scale: 200 },
    { width: 390, scale: 200 },
    { width: 320, scale: 400 },
    { width: 390, scale: 400 },
  ]) {
    const context = await browser.newContext({
      baseURL: test.info().project.use.baseURL as string,
      viewport: { width, height: 844 },
      reducedMotion: 'reduce',
    });
    try {
      const page = await context.newPage();
      await page.goto('/work/rag-pdf');

      const details = page.locator('details.rag-study__details');
      const summary = details.locator(':scope > summary');
      await summary.focus();
      await expect(summary).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(details).toHaveJSProperty('open', true);

      const paragraph = page.locator('.rag-study__retrieval-note--image p:not(.rag-study__note-index)');
      await expect(paragraph).toBeVisible();
      await page.addStyleTag({ content: `html { font-size: ${scale}% !important; }` });
      await page.evaluate(() => document.fonts.ready);
      // FontFaceSet readiness can precede layout applying the root-size override.
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

      const textMetrics = await paragraph.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return {
          lineCount: range.getClientRects().length,
          fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
          rootFontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
          documentWidth: document.documentElement.scrollWidth,
        };
      });
      expect(textMetrics.rootFontSize, `${width}px at ${scale}% root text`).toBeGreaterThanOrEqual(16 * scale / 100);
      expect(textMetrics.fontSize, `${width}px at ${scale}% root text`).toBeGreaterThanOrEqual(16 * scale / 100);
      expect(textMetrics.lineCount).toBeGreaterThan(1);
      expect(textMetrics.documentWidth).toBeLessThanOrEqual(width);
      await expectTextGeometry(page, '.rag-study__retrieval-note--image p:not(.rag-study__note-index)');
    } finally {
      await context.close();
    }
  }
});

test('RAG-PDF technical-evidence fragments open the native disclosure', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  for (const fragment of ['technical-details', 'retrieval']) {
    await page.goto(`/work/rag-pdf#${fragment}`);
    await expect(page).toHaveURL(new RegExp(`#${fragment}$`));
    await expect(page.locator('details.rag-study__details')).toHaveJSProperty('open', true);
    await expect(page.locator(`#${fragment}`)).toBeInViewport();
  }
});

const studyCases = [
  {
    path: '/work/seo-sensei',
    selectors: '.seo-study__header nav a, .seo-study__hero h1, .seo-study__lead, .seo-study__hero-links a, .seo-study__section-heading h2, .seo-study [data-approved-copy]',
    heading: /SEO– Sensei/,
    required: ['.seo-study__lead', '.seo-study__hero-links a', '.seo-study__flow-steps li', '#limits [data-approved-copy]'],
  },
  {
    path: '/work/rag-pdf',
    selectors: '.rag-study__header nav a, .rag-study__opening h1, .rag-study__deck, .rag-study__opening-links a, .rag-study__section-heading h2, .rag-study [data-approved-copy], .rag-study__map-notes li',
    heading: /RAG PDF/,
    required: ['.rag-study__deck', '.rag-study__opening-links a', '.rag-study__map-notes li', '#limits [data-approved-copy]'],
  },
  {
    path: '/work/sentinel',
    selectors: '.sentinel-study__header nav a, .sentinel-study__cover h1, .sentinel-study__deck, .sentinel-study__lead, .sentinel-study__scope, .sentinel-study__cover-links a, .sentinel-study__section-head h2, .sentinel-study__map-equivalent li, .sentinel-study__closing a',
    heading: /^Sentinel$/,
    required: ['.sentinel-study__deck', '.sentinel-study__lead', '.sentinel-study__scope', '.sentinel-study__cover-links a', '.sentinel-study__map-equivalent li'],
  },
  {
    path: '/work/aura',
    selectors: '.aura-study__header nav a, .aura-study__cover-rail span, .aura-study__cover h1, .aura-study__deck, .aura-study__cover-links a, .aura-study__cover-index strong, .aura-study__cover-index span, .aura-study__overview h2, .aura-study__section-heading h2, .aura-study [data-approved-copy], .aura-study__map-equivalent li, .aura-study__limits-heading h2, .aura-study__closing a',
    heading: /^AURA$/,
    required: ['.aura-study__deck', '.aura-study__overview [data-approved-copy]', '.aura-study__cover-links a', '.aura-study__map-equivalent li', '#limits [data-approved-copy]'],
  },
] as const;

test('case study navigation, titles, reading content and diagrams reflow at 200% root text', async ({ page }) => {
  for (const width of enlargedWidths) {
    for (const study of studyCases) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(study.path);
      await enlargeRootText(page);
      const nav = page.getByRole('navigation').first();
      const workLink = nav.getByRole('link', { name: 'Work' });
      await page.keyboard.press('Tab'); // Skip link.
      await page.keyboard.press('Tab'); // RD home link.
      await page.keyboard.press('Tab'); // Home navigation link.
      await page.keyboard.press('Tab'); // Work navigation link.
      await expect(workLink).toBeFocused();
      expect(await workLink.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
      const technicalSummary = page.locator('details > summary').filter({ hasText: 'Technical evidence:' });
      if (await technicalSummary.count()) await technicalSummary.click();

      await expect(page.getByRole('heading', { level: 1, name: study.heading })).toBeVisible();
      await expectNavigationUsable(page, width, nav);
      await expect(workLink).toBeVisible();
      const workBounds = await workLink.boundingBox();
      expect(workBounds).toBeTruthy();
      expect(workBounds!.x).toBeGreaterThanOrEqual(0);
      expect(workBounds!.x + workBounds!.width).toBeLessThanOrEqual(width + 1);

      await expectTextGeometry(page, study.selectors);
      for (const selector of study.required) {
        await expect(page.locator(selector).first()).toBeVisible();
      }
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');

    }
  }
});

test('touch anchor navigation, native scrolling and reduced motion remain usable at 200% root text', async ({ browser }) => {
  for (const width of enlargedWidths) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await enlargeRootText(page);

    await page.locator('.press-room__hero-action').tap();
    await expect(page).toHaveURL(/#work-rag-pdf$/);
    await expect(page.locator('#work-rag-pdf h3')).toBeInViewport();
    await expectTextGeometry(page, '#work article h3, #work article p, #work article a');

    const beforeScroll = await page.evaluate(() => window.scrollY);
    const client = await context.newCDPSession(page);
    const x = Math.min(width - 20, 280);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: 720, id: 1 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 330, id: 1 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(beforeScroll);
    await client.detach();
    await context.close();
  }
});

test('enlarged technical reading and navigation remain present without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  await context.route('**/*', async (route) => {
    if (!route.request().isNavigationRequest()) {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({ response, body: html.replace('</head>', '<style>html { font-size: 200% !important; }</style></head>') });
  });
  const page = await context.newPage();

  for (const study of studyCases) {
    await page.goto(study.path);
    await page.waitForLoadState('load');
    await page.waitForTimeout(150);
    await expect(page.getByRole('heading', { level: 1, name: study.heading })).toBeVisible();
    const projectId = study.path.split('/').at(-1);
    const expectedWorkUrl = projectId === 'sentinel' ? /#secondary-work$/ : new RegExp(`/#work-${projectId}$`);
    await expect(page.getByRole('navigation').first().getByRole('link', { name: 'Work' })).toHaveAttribute('href', expectedWorkUrl);
    const technicalSummary = page.locator('details > summary').filter({ hasText: 'Technical evidence:' });
    if (await technicalSummary.count()) await technicalSummary.click();
    for (const selector of study.required) await expect(page.locator(selector).first()).toBeVisible();
  }

  await page.goto('/');
  await page.waitForLoadState('load');
  await page.waitForTimeout(150);
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expect((await getMainChapterNavigation(page)).getByRole('link')).toHaveText([
    'Hero', 'Statement', 'Work', 'Also built', 'Toolbox', 'About', 'Contact',
  ]);
  await expect(page.locator('#statement')).toContainText("RAG-PDF searches a PDF's text and images and keeps the page and position of every passage it finds.");
  const about = page.locator('#about');
  await expect(about.getByText("I'm pursuing a B.E. in Artificial Intelligence & Machine Learning at Malnad College of Engineering, with graduation expected in 2027.", { exact: true })).toBeVisible();
  await expect(about.getByText("I'm looking for AI/ML internships and entry-level roles focused on LLMs, retrieval systems, and AI agents.", { exact: true })).toBeVisible();
  await expect(about.getByText('Open to opportunities in Bengaluru and remote roles.', { exact: true })).toBeVisible();
  await expectTextGeometry(page, '#about h2, #about h3, #about p, #about a');
  const contact = page.locator('#contact');
  for (const href of ['mailto:rakshakmce@gmail.com', 'https://www.linkedin.com/in/rakshak-d', 'https://github.com/Rakshak-D']) {
    await expect(contact.locator(`a[href="${href}"]`)).toBeVisible();
  }
  for (const project of [
    { id: 'rag-pdf', title: 'RAG-PDF' },
    { id: 'seo-sensei', title: 'SEO-Sensei' },
    { id: 'aura', title: 'AURA' },
  ]) {
    const introduction = page.locator(`#work-${project.id}`);
    await expect(introduction.getByRole('heading', { name: project.title })).toBeVisible();
    await expect(introduction.locator('.press-room__project-summary')).toBeVisible();
    await expect(introduction.getByRole('link', { name: 'View source' })).toBeVisible();
    await expect(introduction.getByRole('link', { name: 'Read case study' })).toBeVisible();
  }
  const secondary = page.locator('#secondary-work');
  await expect(secondary.getByRole('heading', { name: 'Sentinel' })).toBeVisible();
  await expect(secondary.getByRole('link', { name: /Read the Sentinel case study/i })).toHaveAttribute('href', '/work/sentinel');
  await expect((await getMainChapterNavigation(page)).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');

  await context.close();
});
