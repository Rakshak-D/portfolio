import { expect, test, type Page } from '@playwright/test';

const projects = [
  { slug: 'rag-pdf', route: '/work/rag-pdf', title: /RAG.*PDF/, repo: 'https://github.com/Rakshak-D/rag-pdf', details: '.rag-study__details', overview: '.rag-study__overview', qualifier: '.rag-study__overview-limit', limitations: '.rag-study__limits', limitId: 'limits' },
  { slug: 'sentinel', route: '/work/sentinel', title: 'Sentinel', repo: 'https://github.com/Rakshak-D/sentinel', details: '.sentinel-study__details', overview: '.sentinel-study__overview', qualifier: '.sentinel-study__overview-limit', limitations: '.sentinel-study__limits', limitId: 'boundaries' },
  { slug: 'seo-sensei', route: '/work/seo-sensei', title: /SEO.*Sensei/, repo: 'https://github.com/Rakshak-D/SEO-Sensei', details: '.seo-study__details', overview: '.seo-study__overview', qualifier: '.seo-study__overview-evidence', limitations: '.seo-study__limits', limitId: 'limits' },
  { slug: 'aura', route: '/work/aura', title: 'AURA', repo: 'https://github.com/Rakshak-D/AURA', details: '.aura-study__details', overview: '.aura-study__overview', qualifier: '.aura-study__overview-limit', limitations: '.aura-study__limits', limitId: 'limits' },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

test('homepage identifies the person and engineering focus before the Work field', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
  await expect(page.locator('#home .portfolio__descriptor')).toHaveText('Final-year B.E. AI/ML student');
  await expect(page.locator('.portfolio__identity-statement')).toBeVisible();

  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  for (const label of ['Home', 'Work', 'About', 'Contact']) await expect(navigation.getByRole('link', { name: label })).toBeVisible();

  await navigation.getByRole('link', { name: 'Work' }).click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(page.locator('#work-index')).toBeInViewport();
  await navigation.getByRole('link', { name: 'Home' }).click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
});

test('identity copy and featured artwork retain distinct readable geometry at all review widths', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const bounds = await page.evaluate(() => {
      const copy = document.querySelector('.portfolio__identity-copy')!.getBoundingClientRect();
      const poster = document.querySelector('.portfolio__poster--rag-pdf')!.getBoundingClientRect();
      const statement = document.querySelector('.portfolio__identity-statement')!;
      return {
        copy: { left: copy.left, right: copy.right, top: copy.top, bottom: copy.bottom },
        poster: { left: poster.left, right: poster.right, top: poster.top, bottom: poster.bottom },
        statementHeight: statement.getBoundingClientRect().height,
        statementScrollWidth: (statement as HTMLElement).scrollWidth,
        statementClientWidth: (statement as HTMLElement).clientWidth,
      };
    });
    expect(bounds.copy.right).toBeLessThanOrEqual(bounds.poster.left + 1);
    expect(bounds.statementHeight).toBeGreaterThan(0);
    expect(bounds.statementScrollWidth).toBeLessThanOrEqual(bounds.statementClientWidth + 1);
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
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.locator('.portfolio__poster--rag-pdf').click();

  for (const project of projects.filter((candidate) => candidate.slug !== 'sentinel')) {
    const indexLink = page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(project.slug === 'rag-pdf' ? 'RAG-PDF' : project.slug === 'seo-sensei' ? 'SEO-Sensei' : 'AURA') });
    await indexLink.click();
    const introduction = page.locator('.portfolio__project-introduction');
    await expect(introduction.getByRole('link', { name: /View case study/ })).toHaveAttribute('href', project.route);
    await expect(introduction.getByRole('link', { name: /GitHub/ })).toHaveCount(0);
  }
});

test('no-JavaScript Work navigation reaches the index and native technical disclosure remains readable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const home = await context.newPage();
  await home.goto('/');
  await home.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }).click();
  await expect(home).toHaveURL(/#work-index$/);
  await expect(home.locator('#work-index')).toBeInViewport();
  const ragLink = home.locator('#work-index').getByRole('link', { name: /RAG-PDF/ });
  await ragLink.click();
  await expect(home).toHaveURL(/#project-rag-pdf$/);
  await expect(home.locator('.portfolio__static #project-rag-pdf')).toBeInViewport();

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

test('reduced-motion, keyboard selection, Escape restoration and browser history still work', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.portfolio__poster--rag-pdf')).toBeVisible();
  const work = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' });
  await work.focus();
  await expect(work).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');

  const aura = page.locator('.portfolio__work-index').getByRole('link', { name: /AURA/ });
  await aura.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(aura).toBeFocused();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Home' }).click();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
  await page.goBack();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await page.goForward();
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
});
