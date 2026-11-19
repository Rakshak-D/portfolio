import { expect, test, type Page } from '@playwright/test';
import { getMainChapterNavigation } from './press-room-navigation';

const projects = [
  { slug: 'rag-pdf', route: '/work/rag-pdf', title: /RAG.*PDF/, repo: 'https://github.com/Rakshak-D/rag-pdf', details: '.rag-study__details', overview: '.rag-study__overview', qualifier: '.rag-study__overview [data-approved-copy]', limitations: '.rag-study__limits', limitId: 'limits' },
  { slug: 'sentinel', route: '/work/sentinel', title: 'Sentinel', repo: 'https://github.com/Rakshak-D/sentinel', details: '.sentinel-study__details', overview: '.sentinel-study__overview', qualifier: '.sentinel-study__overview-limit', limitations: '.sentinel-study__limits', limitId: 'boundaries' },
  { slug: 'seo-sensei', route: '/work/seo-sensei', title: /SEO.*Sensei/, repo: 'https://github.com/Rakshak-D/SEO-Sensei', details: '.seo-study__details', overview: '.seo-study__overview', qualifier: '.seo-study__overview [data-approved-copy]', limitations: '.seo-study__limits', limitId: 'limits' },
  { slug: 'aura', route: '/work/aura', title: 'AURA', repo: 'https://github.com/Rakshak-D/AURA', details: '.aura-study__details', overview: '.aura-study__overview', qualifier: '.aura-study__overview [data-approved-copy]', limitations: '.aura-study__limits', limitId: 'limits' },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

test('homepage presents the approved identity and Statement before the Work index', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
  await expect(page.locator('.press-room__hero').getByText('AI/ML Developer', { exact: true })).toBeVisible();
  await expect(page.locator('.press-room__hero-introduction')).toHaveText('AI/ML student interested in retrieval and local language models. I build small tools to try them out.');
  await expect(page.locator('#statement p')).toBeVisible();

  const navigation = page.getByRole('navigation', { name: 'Main chapter navigation' });
  await expect(navigation.getByRole('link')).toHaveText(['Hero', 'Statement', 'Work', 'Also built', 'Toolbox', 'About', 'Contact']);
  const order = await page.evaluate(() => ['hero', 'statement', 'work'].map((id) => document.getElementById(id)!.compareDocumentPosition(document.getElementById('work')!) & Node.DOCUMENT_POSITION_FOLLOWING));
  expect(order[0]).toBe(4);
  expect(order[1]).toBe(4);

  await navigation.getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#work')).toBeInViewport();
});

test('hero and Statement text retain readable geometry at all review widths', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const bounds = await page.evaluate(() => {
      const hero = document.querySelector('#hero')!.getBoundingClientRect();
      const title = document.querySelector('#hero h1')!.getBoundingClientRect();
      const introduction = document.querySelector('.press-room__hero-introduction')!.getBoundingClientRect();
      const statement = document.querySelector('#statement p')!;
      return {
        hero,
        title,
        introduction,
        statementScrollWidth: (statement as HTMLElement).scrollWidth,
        statementClientWidth: (statement as HTMLElement).clientWidth,
        statementFontSize: Number.parseFloat(getComputedStyle(statement).fontSize),
      };
    });
    expect(bounds.title.left).toBeGreaterThanOrEqual(bounds.hero.left);
    expect(bounds.introduction.left).toBeGreaterThanOrEqual(bounds.hero.left);
    expect(bounds.title.right).toBeLessThanOrEqual(bounds.hero.right);
    expect(bounds.introduction.right).toBeLessThanOrEqual(bounds.hero.right);
    expect(bounds.statementScrollWidth).toBeLessThanOrEqual(bounds.statementClientWidth + 1);
    if (viewport.width <= 390) expect(bounds.statementFontSize).toBeGreaterThanOrEqual(16);
    await expectNoHorizontalOverflow(page);
  }
});

test('case studies lead with a concise overview, visible limitations, and an optional technical appendix', async ({ page }) => {
  for (const project of projects) {
    await page.goto(project.route);
    await expect(page.getByRole('heading', { level: 1, name: project.title })).toBeVisible();
    await expect(page.locator(project.overview)).toBeVisible();
    await expect(page.locator(project.details)).not.toHaveAttribute('open', '');
    await expect(page.locator(project.qualifier)).toBeVisible();
    await expect(page.locator(project.limitations)).toBeVisible();

    const repositoryLink = page.locator(`a[href="${project.repo}"]`);
    await expect(repositoryLink).toHaveCount(1);
    await expect(repositoryLink).toHaveAttribute('target', '_blank');
    await expect(repositoryLink).toHaveAttribute('rel', /noopener noreferrer/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');

    await page.locator(`${project.details} > summary`).click();
    await expect(page.locator(project.details)).toHaveAttribute('open', '');
    expect(await page.locator(`${project.details} a[href*="github.com"]`).count()).toBeGreaterThan(0);
    await expectNoHorizontalOverflow(page);
  }
});

test('technical appendix fragment opens the native disclosure and limitations remain directly addressable', async ({ page }) => {
  for (const project of projects) {
    await page.goto(`${project.route}#technical-details`);
    await expect(page.locator(project.details)).toHaveAttribute('open', '');
    await expect(page.locator('#technical-details')).toBeInViewport();
    await page.goto(`${project.route}#${project.limitId}`);
    await expect(page.locator(project.limitations)).toBeVisible();
  }
});

test('project introduction keeps the internal case study as its primary action', async ({ page }) => {
  await page.goto('/');
  for (const project of projects.filter((candidate) => candidate.slug !== 'sentinel')) {
    const row = page.locator(`#work-${project.slug}`);
    const caseStudy = row.getByRole('link', { name: 'Read case study' });
    const source = row.getByRole('link', { name: 'View source' });
    await expect(caseStudy).toHaveAttribute('href', project.route);
    await expect(source).toHaveAttribute('href', project.repo);
    await expect(caseStudy).not.toHaveAttribute('target');
    await expect(source).toHaveAttribute('target', '_blank');
  }
});

test('no-JavaScript Work navigation reaches the index and native technical disclosure remains readable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const home = await context.newPage();
  await home.goto('/');
  await (await getMainChapterNavigation(home)).getByRole('link', { name: 'Work' }).click();
  await expect(home).toHaveURL(/#work$/);
  await expect(home.locator('#work')).toBeInViewport();
  await expect(home.locator('#work article')).toHaveCount(3);
  await home.locator('#work-rag-pdf').getByRole('link', { name: 'Read case study' }).click();
  await expect(home).toHaveURL(/\/work\/rag-pdf$/);
  await expect(home.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();

  const study = await context.newPage();
  await study.goto('/work/rag-pdf');
  await expect(study.locator('.rag-study__overview')).toBeVisible();
  await expect(study.locator('.rag-study__details')).not.toHaveAttribute('open', '');
  await study.locator('.rag-study__details > summary').click();
  await expect(study.locator('.rag-study__details')).toHaveAttribute('open', '');
  await expect(study.locator('.rag-study__page-model')).toBeVisible();
  await expectNoHorizontalOverflow(study);
  await context.close();
});

test('reduced-motion reading, keyboard navigation, and browser history still work', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#work')).toBeVisible();
  const aura = page.locator('#work-aura').getByRole('link', { name: 'Read case study' });
  await aura.focus();
  await expect(aura).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/work\/aura$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#work-aura$/);
  await expect(page.locator('#work-aura')).toBeInViewport();
  await page.goForward();
  await expect(page).toHaveURL(/\/work\/aura$/);
});
