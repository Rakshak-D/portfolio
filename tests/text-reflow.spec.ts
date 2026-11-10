import { expect, test, type Page } from '@playwright/test';

const enlargedWidths = [320, 390] as const;

async function enlargeRootText(page: Page) {
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function expectTextGeometry(page: Page, selector: string) {
  const failures = await page.locator(selector).evaluateAll((elements) => {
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

async function expectNavigationUsable(page: Page, viewportWidth: number) {
  const navigation = page.getByRole('navigation').first();
  const links = navigation.getByRole('link');
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box, await link.innerText()).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewportWidth + 1);
    await expectTextGeometry(page, `nav a[href="${await link.getAttribute('href')}"]`);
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

async function expectNoGeometryOverlap(page: Page, firstSelector: string, secondSelector: string) {
  const first = await page.locator(firstSelector).boundingBox();
  const second = await page.locator(secondSelector).boundingBox();
  expect(first && second).toBeTruthy();
  const overlaps = first!.x < second!.x + second!.width - 1
    && first!.x + first!.width > second!.x + 1
    && first!.y < second!.y + second!.height - 1
    && first!.y + first!.height > second!.y + 1;
  expect(overlaps, `${firstSelector} should not overlap ${secondSelector}`).toBe(false);
}

test('homepage navigation, identity, work and personal sections reflow at 200% root text', async ({ page }) => {
  for (const width of enlargedWidths) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await enlargeRootText(page);

    const mainNavigation = page.getByRole('navigation', { name: 'Main navigation' });
    await expectNavigationUsable(page, width);
    for (const label of ['Home', 'Work', 'About', 'Contact']) {
      const link = mainNavigation.getByRole('link', { name: label });
      await expect(link).toBeVisible();
      await link.focus();
      await expect(link).toBeFocused();
      await expectTextGeometry(page, `.portfolio__navigation a[href="#${label.toLowerCase()}"]`);
    }

    await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
    await expect(page.locator('.portfolio__descriptor')).toBeVisible();
    await expect(page.locator('.portfolio__identity-statement')).toBeVisible();
    await expectTextGeometry(page, '.portfolio__name, .portfolio__descriptor, .portfolio__identity-statement, .portfolio__aperture-cue');
    await expectWordsStayIntact(page.locator('.portfolio__name'), ['Rakshak']);
    const scene = await page.locator('.portfolio__scene').boundingBox();
    const identity = await page.locator('.portfolio__name').boundingBox();
    const descriptor = await page.locator('.portfolio__descriptor').boundingBox();
    const aperture = await page.locator('.portfolio__poster--rag-pdf').boundingBox();
    expect(scene && identity && descriptor && aperture).toBeTruthy();
    expect(identity!.x).toBeGreaterThanOrEqual(scene!.x);
    expect(identity!.x + identity!.width).toBeLessThanOrEqual(scene!.x + scene!.width + 1);
    expect(descriptor!.x + descriptor!.width).toBeLessThanOrEqual(scene!.x + scene!.width + 1);
    expect(aperture!.width).toBeGreaterThan(100);
    await expectNoGeometryOverlap(page, '.portfolio__descriptor', '.portfolio__poster--rag-pdf');
    await expectNoGeometryOverlap(page, '.portfolio__identity-statement', '.portfolio__poster--rag-pdf');

    const apertureLink = page.locator('.portfolio__poster--rag-pdf');
    await apertureLink.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expectNoGeometryOverlap(page, '.portfolio__name', '.portfolio__descriptor');
    await expectTextGeometry(page, '.portfolio__work-index a');
    for (const title of ['RAG-PDF', 'SEO-Sensei', 'AURA']) {
      await expect(page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(title) })).toBeVisible();
    }

    const secondaryWork = page.locator('#secondary-work');
    await secondaryWork.scrollIntoViewIfNeeded();
    await expect(secondaryWork.getByRole('heading', { name: 'Other engineering work' })).toBeVisible();
    await expect(secondaryWork.getByRole('heading', { name: 'Sentinel' })).toBeVisible();
    await expectTextGeometry(page, '#secondary-work h2, #secondary-work h3, #secondary-work p, #secondary-work a');
    await expectWordsStayIntact(secondaryWork.getByRole('heading', { name: 'Other engineering work' }), ['engineering']);
    const sentinelCaseStudyLink = secondaryWork.getByRole('link', { name: /Sentinel.*case study/i });
    const sentinelLinkBounds = await sentinelCaseStudyLink.boundingBox();
    expect(sentinelLinkBounds).toBeTruthy();
    expect(sentinelLinkBounds!.x).toBeGreaterThanOrEqual(0);
    expect(sentinelLinkBounds!.x + sentinelLinkBounds!.width).toBeLessThanOrEqual(width + 1);
    expect(sentinelLinkBounds!.height).toBeGreaterThanOrEqual(44);

    const about = mainNavigation.getByRole('link', { name: 'About' });
    await about.click();
    await expect(page).toHaveURL(/#about$/);
    await expect(page.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
    await expectTextGeometry(page, '.portfolio__about h2, .portfolio__about h3, .portfolio__about p, .portfolio__about a');
    await expectWordsStayIntact(page.locator('.portfolio__about-name'), ['Rakshak']);

    const contact = mainNavigation.getByRole('link', { name: 'Contact' });
    await contact.click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Contact' })).toBeVisible();
    const contactLinks = page.getByRole('navigation', { name: 'Professional contact links' }).getByRole('link');
    await expect(contactLinks).toHaveCount(3);
    await expect(contactLinks.nth(0)).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
    await expect(contactLinks.nth(1)).toHaveAttribute('href', 'https://www.linkedin.com/in/rakshak-d');
    await expect(contactLinks.nth(2)).toHaveAttribute('href', 'https://github.com/Rakshak-D');
    await expectTextGeometry(page, '.portfolio__contact h2, .portfolio__contact p, .portfolio__contact a, .portfolio__contact-destination');
    for (const link of await contactLinks.all()) {
      const box = await link.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    }
  }
});

const studyCases = [
  {
    path: '/work/seo-sensei',
    selectors: '.seo-study__header nav a, .seo-study__hero h1, .seo-study__lead, .seo-study__hero-links a, .seo-study__section-heading h2, .seo-study__limits-copy p',
    heading: /SEO– Sensei/,
    required: ['.seo-study__lead', '.seo-study__hero-links a', '.seo-study__flow-steps li', '.seo-study__limits-copy p'],
  },
  {
    path: '/work/rag-pdf',
    selectors: '.rag-study__header nav a, .rag-study__opening h1, .rag-study__deck, .rag-study__lead, .rag-study__opening-links a, .rag-study__section-heading h2, .rag-study__map-notes li',
    heading: /RAG PDF/,
    required: ['.rag-study__deck', '.rag-study__lead', '.rag-study__opening-links a', '.rag-study__map-notes li'],
  },
  {
    path: '/work/sentinel',
    selectors: '.sentinel-study__header nav a, .sentinel-study__cover h1, .sentinel-study__deck, .sentinel-study__lead, .sentinel-study__scope, .sentinel-study__cover-links a, .sentinel-study__section-head h2, .sentinel-study__map-equivalent li, .sentinel-study__closing a',
    heading: /^Sentinel$/,
    required: ['.sentinel-study__deck', '.sentinel-study__lead', '.sentinel-study__scope', '.sentinel-study__cover-links a', '.sentinel-study__map-equivalent li'],
  },
  {
    path: '/work/aura',
    selectors: '.aura-study__header nav a, .aura-study__cover-rail span, .aura-study__cover h1, .aura-study__deck, .aura-study__lead, .aura-study__scope, .aura-study__cover-links a, .aura-study__cover-index strong, .aura-study__cover-index span, .aura-study__overview h2, .aura-study__section-heading h2, .aura-study__map-equivalent li, .aura-study__limits-heading h2, .aura-study__limits li, .aura-study__authorship-note, .aura-study__references h2, .aura-study__closing a',
    heading: /^AURA$/,
    required: ['.aura-study__deck', '.aura-study__lead', '.aura-study__scope', '.aura-study__cover-links a', '.aura-study__map-equivalent li'],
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
      await expectNavigationUsable(page, width);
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

test('touch selection and reduced motion remain usable at 200% root text', async ({ browser }) => {
  for (const width of enlargedWidths) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await enlargeRootText(page);

    const aperture = page.locator('.portfolio__poster--rag-pdf');
    await aperture.tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(aperture).toHaveCSS('transition-duration', '0s');
    await expectTextGeometry(page, '.portfolio__work-index a');

    const aura = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
    await aura.tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
    await expect(page.getByRole('heading', { level: 2, name: 'AURA' })).toBeVisible();
    await expect(page.locator('.portfolio__poster--aura')).toBeInViewport({ ratio: 0.25 });
    await expect(page.getByRole('button', { name: /Back to Work/ })).toBeInViewport();
    await expectWordsStayIntact(page.locator('.portfolio__focus-band h2'), ['AURA']);
    await expectNoGeometryOverlap(page, '.portfolio__name', '.portfolio__descriptor');
    await expectNoGeometryOverlap(page, '.portfolio__art-field', '.portfolio__focus-band');
    const header = await page.locator('.portfolio__header').boundingBox();
    const focusBand = await page.locator('.portfolio__focus-band').boundingBox();
    expect(header && focusBand).toBeTruthy();
    expect(focusBand!.y).toBeGreaterThanOrEqual(header!.y + header!.height + 4);
    await page.getByRole('button', { name: /Back to Work/ }).tap();
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(aura).toBeFocused();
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
      const expectedWorkUrl = study.path === '/work/sentinel' ? /#secondary-work$/ : /\?project=.*#work-index$/;
      await expect(page.getByRole('navigation').first().getByRole('link', { name: 'Work' })).toHaveAttribute('href', expectedWorkUrl);
    const technicalSummary = page.locator('details > summary').filter({ hasText: 'Technical evidence:' });
    if (await technicalSummary.count()) await technicalSummary.click();
    for (const selector of study.required) await expect(page.locator(selector).first()).toBeVisible();
  }

  await page.goto('/');
  await page.waitForLoadState('load');
  await page.waitForTimeout(150);
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
  const about = page.locator('#about');
  await expect(about.getByText(/Malnad College of Engineering in Hassan/)).toBeVisible();
  await expect(about.getByText(/retrieval systems, local language-model applications and practical AI tools/)).toBeVisible();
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
    const introduction = page.locator(`#project-${project.id}`);
    await expect(introduction.getByRole('heading', { name: project.title })).toBeVisible();
    await expect(introduction.locator('.portfolio__project-summary')).toBeVisible();
    await expect(introduction.getByRole('link', { name: /View source on GitHub/ })).toHaveCount(0);
    await expect(introduction.getByRole('link', { name: /View case study/ })).toBeVisible();
  }
  const secondary = page.locator('#secondary-work');
  await expect(secondary.getByRole('heading', { name: 'Sentinel' })).toBeVisible();
  await expect(secondary.getByRole('link', { name: /Sentinel.*case study/i })).toHaveAttribute('href', '/work/sentinel');
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');

  await context.close();
});
