import { expect, test, type Page } from '@playwright/test';

const studies = [
  {
    route: '/work/rag-pdf',
    cover: '.rag-study__opening-links',
    header: '.rag-study__header',
    overview: '.rag-study__overview',
    details: '.rag-study__details',
    overviewTarget: '#how-it-works',
    target: '#how-it-works',
    limits: '.rag-study__limits',
    limitsLink: '#limits',
  },
  {
    route: '/work/sentinel',
    cover: '.sentinel-study__cover-links',
    header: '.sentinel-study__header',
    overview: '.sentinel-study__overview',
    details: '.sentinel-study__details',
    overviewTarget: '#technical-details',
    target: '#technical-details',
    limits: '.sentinel-study__limits',
    limitsLink: '#boundaries',
  },
  {
    route: '/work/seo-sensei',
    cover: '.seo-study__hero-links',
    header: '.seo-study__header',
    overview: '.seo-study__overview',
    details: '.seo-study__details',
    overviewTarget: '#how-it-works',
    target: '#how-it-works',
    limits: '.seo-study__limits',
    limitsLink: '#limits',
  },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

async function expectAnchorClearOfStickyHeader(page: Page, target: string, header: string) {
  const [targetBox, headerBox] = await Promise.all([
    page.locator(target).boundingBox(),
    page.locator(header).boundingBox(),
  ]);
  expect(targetBox).not.toBeNull();
  expect(headerBox).not.toBeNull();
  expect(targetBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1);
}

test('case-study cover and section links reach visible reading targets', async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });

    for (const study of studies) {
      await page.goto(study.route);
      const coverAction = page.locator(`${study.cover} a`).first();
      await expect(coverAction).toHaveAttribute('href', '#at-a-glance');
      await coverAction.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`${study.route.replaceAll('/', '\\/')}#at-a-glance$`));
      await expect(page.locator(study.overview)).toBeInViewport();
      await expectAnchorClearOfStickyHeader(page, study.overview, study.header);

      const sectionLink = page.locator(`${study.overview} a[href="${study.overviewTarget}"]`);
      await expect(sectionLink).toBeVisible();
      await sectionLink.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`${study.route.replaceAll('/', '\\/')}\\${study.target}$`));
      await expect(page.locator(study.target)).toBeInViewport();
      await expectAnchorClearOfStickyHeader(page, study.target, study.header);
      if (study.target === '#technical-details') await expect(page.locator(study.details)).toHaveAttribute('open', '');

      const limitationsLink = page.locator(`${study.overview} a[href="${study.limitsLink}"]`);
      await limitationsLink.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`${study.route.replaceAll('/', '\\/')}\\${study.limitsLink}$`));
      await expect(page.locator(study.limits)).toBeInViewport();
      await expectAnchorClearOfStickyHeader(page, study.limits, study.header);
    }
  }
});

test('cover, overview and native technical disclosure remain navigable without JavaScript', async ({ browser }) => {
  for (const width of [390, 320]) {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 844 },
    });
    const page = await context.newPage();

    for (const study of studies) {
      await page.goto(study.route);
      const coverAction = page.locator(`${study.cover} a`).first();
      await expect(coverAction).toHaveAttribute('href', '#at-a-glance');
      await coverAction.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator(study.overview)).toBeInViewport();
      await expectAnchorClearOfStickyHeader(page, study.overview, study.header);

      const sectionLink = page.locator(`${study.overview} a[href="${study.overviewTarget}"]`);
      await sectionLink.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`${study.route.replaceAll('/', '\\/')}\\${study.target}$`));
      await expect(page.locator(study.target)).toBeInViewport();
      await expectAnchorClearOfStickyHeader(page, study.target, study.header);
      if (study.target === '#technical-details') await expect(page.locator(study.details)).toHaveAttribute('open', '');

      const limitationsLink = page.locator(`${study.overview} a[href="${study.limitsLink}"]`);
      await limitationsLink.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`${study.route.replaceAll('/', '\\/')}\\${study.limitsLink}$`));
      await expect(page.locator(study.limits)).toBeInViewport();
      await expectAnchorClearOfStickyHeader(page, study.limits, study.header);
    }

    await context.close();
  }
});

test('SEO-Sensei mobile puts overview navigation before a bounded, recognizable poster', async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844, maxArtworkWidth: 220 },
    { width: 320, height: 844, maxArtworkWidth: 214 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/work/seo-sensei');

    const action = page.locator('.seo-study__hero-links a').first();
    const artwork = page.locator('.seo-study__artwork');
    const [actionBox, artworkBox] = await Promise.all([action.boundingBox(), artwork.boundingBox()]);
    expect(actionBox).not.toBeNull();
    expect(artworkBox).not.toBeNull();
    expect(actionBox!.y + actionBox!.height).toBeLessThan(artworkBox!.y);
    expect(artworkBox!.width).toBeLessThanOrEqual(viewport.maxArtworkWidth);
    expect(artworkBox!.width).toBeGreaterThan(170);
    expect(actionBox!.y + actionBox!.height).toBeLessThan(viewport.height);
    await expectNoHorizontalOverflow(page);

    await action.click();
    await expect(page.locator('.seo-study__overview')).toBeInViewport();
  }
});

test('Sentinel summary, visible capability boundaries and limitations heading reflow at review widths', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/work/sentinel');

    await expect(page.locator('.sentinel-study__lead')).toContainText('operators manage local task records');
    await expect(page.locator('.sentinel-study__lead')).toContainText('separate briefing reads packaged synthetic sources');
    await expect(page.locator('.sentinel-study__scope')).toContainText('remain unimplemented');
    await expect(page.locator('.sentinel-study__overview')).toContainText('checks citation spans against exact bytes');
    await expect(page.locator('.sentinel-study__overview-limit')).toContainText('does not evaluate those changes');

    const limits = page.locator('.sentinel-study__limits');
    await expect(limits).toContainText('live Gmail, Calendar or GitHub integrations');
    await expect(limits).toContainText('production authorization');
    await expect(limits).toContainText('external-action approval workflow');
    await expect(limits).toContainText('autonomous external actions');
    await expect(limits).toContainText('trust labels and hashes do not authenticate an owner or source');
    await expect(limits.locator('.sentinel-study__evidence-details')).not.toHaveAttribute('open', '');

    const heading = page.locator('#limits-title');
    const headingBox = await heading.boundingBox();
    expect(headingBox).not.toBeNull();
    expect(headingBox!.x).toBeGreaterThanOrEqual(0);
    expect(headingBox!.x + headingBox!.width).toBeLessThanOrEqual(viewport.width);
    const type = await heading.evaluate((element) => {
      const style = getComputedStyle(element);
      return { fontSize: Number.parseFloat(style.fontSize), lineHeight: Number.parseFloat(style.lineHeight) };
    });
    if (viewport.width <= 700) expect(type.lineHeight).toBeGreaterThan(type.fontSize);
    await expectNoHorizontalOverflow(page);
  }
});

test('direct technical appendix links open from a fresh load with JavaScript enabled or disabled', async ({ browser, page }) => {
  for (const study of studies) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${study.route}#technical-details`);
    await expect(page.locator(study.details)).toHaveAttribute('open', '');
    await expect(page.locator('#technical-details')).toBeInViewport();

    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const noJsPage = await context.newPage();
    await noJsPage.goto(`${study.route}#technical-details`);
    await expect(noJsPage.locator(study.details)).toHaveAttribute('open', '');
    await expect(noJsPage.locator('#technical-details')).toBeInViewport();
    await context.close();
  }
});
