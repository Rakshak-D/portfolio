import { expect, test, type Page } from '@playwright/test';

const sourceUrl = 'https://github.com/Rakshak-D/SEO-Sensei';
const viewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '320x844', width: 320, height: 844 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

function collectBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('SEO-Sensei case study is direct-loadable, source-linked, and readable at review widths', async ({ page }) => {
  const errors = collectBrowserErrors(page);

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto('/work/seo-sensei');
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole('heading', { level: 1, name: /SEO– Sensei/ })).toBeVisible();
    const mainNavigation = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(mainNavigation.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    await expect(mainNavigation.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/#work-seo-sensei');
    for (const label of ['Home', 'Work', 'About', 'Contact']) await expect(mainNavigation.getByRole('link', { name: label })).toBeVisible();
    await expect(page.locator('[data-case-study-section="overview"] h2')).toHaveText('Overview');
    await expect(page.locator('[data-case-study-section="overview"] [data-approved-copy]')).toBeVisible();
    await expect(page.locator('.seo-study__details')).not.toHaveAttribute('open', '');
    await expect(page.locator('#limits [data-approved-copy]')).toContainText('not a Google ranking or a prediction of traffic');
    await page.locator('.seo-study__details > summary').click();
    await expect(page.getByRole('heading', { name: 'From URL to an inspectable result.' })).toBeVisible();
    await expect(page.locator('.seo-study__artwork svg')).toHaveCount(1);
    await expect(page.locator('#seo-study-artwork-caption')).toHaveText(/Title-inspired SEO-Sensei artwork.*not an application screenshot/);
    await expect(page.locator('.seo-study__flow-steps > li')).toHaveCount(4);
    await expect(page.locator('.seo-study__weight-table tbody tr')).toHaveCount(8);
    await expect(page.getByText(/not a search-ranking prediction/i)).toBeVisible();
    await expect(page.getByText(/93 tests across these areas/)).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');

    const links = page.locator('.seo-study a[href^="https://github.com/Rakshak-D/SEO-Sensei"]');
    expect(await links.count()).toBeGreaterThanOrEqual(10);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener noreferrer/);
    }

    const headings = await page.locator('h1').count();
    expect(headings).toBe(1);
    await expectNoHorizontalOverflow(page);
    if (viewport.width <= 600) {
      await expect(page.locator('#seo-study-artwork-caption')).toHaveCSS('background-color', 'rgb(36, 22, 46)');
      const mobileCover = await page.evaluate(() => {
        const lead = document.querySelector('.seo-study__lead')!.getBoundingClientRect();
        const artwork = document.querySelector('.seo-study__artwork')!.getBoundingClientRect();
        const links = document.querySelector('.seo-study__hero-links')!.getBoundingClientRect();
        return { leadWidth: lead.width, leadBottom: lead.bottom, artworkWidth: artwork.width, artworkTop: artwork.top, artworkBottom: artwork.bottom, linksTop: links.top, linksBottom: links.bottom };
      });
      expect(mobileCover.leadWidth).toBeGreaterThanOrEqual(viewport.width - 40);
      expect(mobileCover.artworkWidth).toBeGreaterThanOrEqual(170);
      expect(mobileCover.artworkWidth).toBeLessThanOrEqual(220);
      expect(mobileCover.leadBottom).toBeLessThan(mobileCover.linksTop);
      expect(mobileCover.linksBottom).toBeLessThan(mobileCover.artworkTop);
    }
    const headingEdges = await page.locator('.seo-study__section-heading h2').evaluateAll((items) => items.map((item) => {
      const rect = item.getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    }));
    expect(headingEdges.every(({ left, right }) => left >= 0 && right <= viewport.width)).toBe(true);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work/seo-sensei');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /SEO– Sensei/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('SEO-Sensei case-study link is real, and Work navigation returns to its index entry', async ({ page }) => {
  await page.goto('/');
  const caseStudyLink = page.locator('#work-seo-sensei').getByRole('link', { name: 'Read case study' });
  await expect(caseStudyLink).toHaveAttribute('href', '/work/seo-sensei');
  await caseStudyLink.click();
  await expect(page).toHaveURL(/\/work\/seo-sensei$/);
  await expect(page.getByRole('heading', { level: 1, name: /SEO– Sensei/ })).toBeVisible();

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/#work-seo-sensei$/);
  await expect(page.locator('#work-seo-sensei')).toBeInViewport();
  await expect(page.locator('#work-seo-sensei').getByRole('heading', { level: 3, name: 'SEO-Sensei' })).toBeVisible();
});

test('technical excerpts and relationships expose their intended group names', async ({ page }) => {
  await page.goto('/work/seo-sensei');
  await page.locator('.seo-study__details > summary').click();
  await expect(page.getByRole('group', { name: 'Excerpt from the basic HTML test fixture' })).toContainText('Basic SEO fixture');

  await page.goto('/work/rag-pdf');
  await page.locator('.rag-study__details > summary').click();
  await expect(page.getByRole('group', { name: 'Text and image candidates are brought into one context' })).toContainText('Context formatter');
});

test('case-study content and navigation remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/work/seo-sensei');
  await expect(page.getByRole('heading', { level: 1, name: /SEO– Sensei/ })).toBeVisible();
  await expect(page.locator('[data-case-study-section="overview"] h2')).toHaveText('Overview');
  await page.locator('.seo-study__details > summary').click();
  await expect(page.getByRole('heading', { name: 'The fetcher is narrow on purpose.' })).toBeVisible();
  await expect(page.getByRole('table', { name: /Category weights/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Work', exact: true })).toHaveAttribute('href', '/#work-seo-sensei');
  await expect(page.getByRole('link', { name: 'Open source repository' })).toHaveAttribute('href', sourceUrl);
  await expectNoHorizontalOverflow(page);
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/\/#work-seo-sensei$/);
  await expect(page.locator('#work-seo-sensei')).toBeInViewport();

  const home = await context.newPage();
  await home.goto('/');
  const staticSeo = home.locator('#work-seo-sensei');
  await expect(staticSeo.getByRole('link', { name: 'Read case study' })).toHaveAttribute('href', '/work/seo-sensei');
  await staticSeo.getByRole('link', { name: 'Read case study' }).click();
  await expect(home).toHaveURL(/\/work\/seo-sensei$/);
  await expect(home.getByRole('heading', { level: 1, name: /SEO– Sensei/ })).toBeVisible();
  await context.close();
});

test('reduced motion keeps the editorial artwork and document readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/seo-sensei');
  const artwork = page.locator('.seo-study__artwork');
  await expect(artwork).toHaveCSS('transform', 'none');
  await expect(page.getByRole('heading', { level: 1, name: /SEO– Sensei/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('the homepage opens the SEO-Sensei case study from its separate primary action', async ({ page }) => {
  await page.goto('/');
  const row = page.locator('#work-seo-sensei');
  const caseStudy = row.getByRole('link', { name: 'Read case study' });
  const source = row.getByRole('link', { name: 'View source' });
  await expect(caseStudy).toHaveAttribute('href', '/work/seo-sensei');
  await expect(source).toHaveAttribute('href', sourceUrl);
  await caseStudy.click();
  await expect(page).toHaveURL(/\/work\/seo-sensei$/);
  await expect(page.getByRole('heading', { level: 1, name: /SEO– Sensei/ })).toBeVisible();
});
