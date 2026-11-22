import { expect, test } from '@playwright/test';
import { getMainChapterNavigation } from './press-room-navigation';
import { homepageContent, homepageProjects, secondaryProjects } from '../src/data/homepage';

const chapterOrder = ['hero', 'statement', 'work', 'also-built', 'toolbox', 'about', 'contact'] as const;
const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 844 },
] as const;

async function expectNoOverflow(page: import('@playwright/test').Page) {
  const dimensions = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(dimensions.document, dimensions.body)).toBeLessThanOrEqual(dimensions.client);
}

test('homepage identity, approved introduction, navigation, and robots policy hold at all review sizes', async ({ page }) => {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: homepageContent.name })).toBeVisible();
    await expect(page.locator('#hero').getByText(homepageContent.professionalDesignation, { exact: true })).toBeVisible();
    await expect(page.locator('.press-room__hero-introduction')).toHaveText(homepageContent.heroIntroduction);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await expectNoOverflow(page);
  }
});

test('the approved Statement is large, readable, and not repeated elsewhere', async ({ page }) => {
  await page.goto('/');
  const statement = page.locator('#statement');
  await expect(statement.getByRole('heading', { level: 2, name: 'Statement' })).toBeVisible();
  await expect(statement.locator('p')).toHaveText(homepageContent.statement);
  await expect(page.getByText(homepageContent.statement, { exact: true })).toHaveCount(1);
  const style = await statement.locator('p').evaluate((element) => ({
    fontFamily: getComputedStyle(element).fontFamily,
    fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
    lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight),
  }));
  expect(style.fontFamily).toContain('Bricolage Grotesque');
  expect(style.fontSize).toBeGreaterThanOrEqual(40);
  expect(style.lineHeight).toBeGreaterThan(0);
});

test('mobile Work fragment keeps its document position while Bricolage loads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  let releaseFont!: () => void;
  let resolveFontResponse!: () => void;
  const fontResponseReady = new Promise<void>((resolve) => {
    resolveFontResponse = resolve;
  });
  const fontRelease = new Promise<void>((resolve) => {
    releaseFont = resolve;
  });
  const fontUrl = '**/fonts/bricolage-grotesque-latin.woff2';

  await page.route(fontUrl, async (route) => {
    const response = await route.fetch();
    resolveFontResponse();
    await fontRelease;
    await route.fulfill({ response });
  });

  try {
    await page.goto('/#work', { waitUntil: 'domcontentloaded' });
    await fontResponseReady;
    await page.evaluate(async () => {
      await Promise.all([
        document.fonts.load('400 16px "IBM Plex Sans"'),
        document.fonts.load('italic 24px Fraunces'),
      ]);
    });

    const measureGeometry = () => page.evaluate(() => {
      const statement = document.querySelector<HTMLElement>('#statement > p')!;
      const work = document.querySelector<HTMLElement>('#work')!;
      const range = document.createRange();
      range.selectNodeContents(statement);
      return {
        workDocumentTop: work.getBoundingClientRect().top + window.scrollY,
        statementLines: range.getClientRects().length,
      };
    });
    const beforeFontLoad = await measureGeometry();

    releaseFont();
    await page.evaluate(async () => {
      await document.fonts.load('700 28.08px "Bricolage Grotesque"');
    });
    const afterFontLoad = await measureGeometry();

    expect(afterFontLoad.statementLines).toBe(beforeFontLoad.statementLines);
    expect(Math.abs(afterFontLoad.workDocumentTop - beforeFontLoad.workDocumentTop)).toBeLessThanOrEqual(2);
  } finally {
    releaseFont();
    await page.unroute(fontUrl);
  }
});

test('the seven primary chapters retain their approved order and stable anchors', async ({ page }) => {
  await page.goto('/');
  const links = (await getMainChapterNavigation(page)).getByRole('link');
  await expect(links).toHaveText(['Hero', 'Statement', 'Work', 'Also built', 'Toolbox', 'About', 'Contact']);
  for (let index = 0; index < chapterOrder.length; index += 1) {
    await expect(links.nth(index)).toHaveAttribute('href', `#${chapterOrder[index]}`);
    await expect(page.locator(`#${chapterOrder[index]}`)).toHaveCount(1);
  }
});

test('See the work uses native anchor navigation to the first Work entry', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /See the work/ }).click();
  await expect(page).toHaveURL(/#work-rag-pdf$/);
  await expect(page.locator('#work-rag-pdf')).toBeInViewport();
  await expect(page.locator('#work-rag-pdf h3')).toHaveText('RAG-PDF');
});

test('featured Work entries appear exactly once in the approved order', async ({ page }) => {
  await page.goto('/#work');
  const entries = page.locator('#work > ol > li > article');
  await expect(entries).toHaveCount(3);
  await expect(entries.locator('h3')).toHaveText(['RAG-PDF', 'SEO-Sensei', 'AURA']);
  await expect(page.locator('#also-built h3')).toHaveText(['Sentinel']);
  for (const [index, project] of homepageProjects.entries()) {
    await expect(entries.nth(index)).toHaveAttribute('id', `work-${project.id}`);
  }
});

test('each featured project has one nonempty, data-owned status line', async ({ page }) => {
  await page.goto('/');
  expect(homepageProjects).toHaveLength(3);
  for (const project of homepageProjects) {
    expect(project.statusLine?.trim(), `${project.id} must have a status line`).toBeTruthy();
    const statusFields = Object.keys(project).filter((field) => field === 'statusLine');
    expect(statusFields).toHaveLength(1);
    const statusElements = page.locator(`#work-${project.id} [data-project-status]`);
    await expect(statusElements).toHaveCount(1);
    await expect(statusElements).toHaveText(project.statusLine!);
  }
});

test('Work actions keep case-study and source destinations separate with no demo link', async ({ page }) => {
  await page.goto('/');
  for (const project of homepageProjects) {
    const row = page.locator(`#work-${project.id}`);
    const caseStudy = row.getByRole('link', { name: 'Read case study' });
    const source = row.getByRole('link', { name: 'View source' });
    await expect(caseStudy).toHaveAttribute('href', project.caseStudyUrl!);
    await expect(source).toHaveAttribute('href', project.sourceUrl);
    await expect(row.getByRole('link', { name: /Live demo/i })).toHaveCount(0);
    await expect(caseStudy).not.toHaveAttribute('target');
    await expect(source).toHaveAttribute('target', '_blank');
  }
});

test('Sentinel is the sole secondary project and retains its direct case-study path', async ({ page }) => {
  await page.goto('/');
  expect(secondaryProjects.map((project) => project.id)).toEqual(['sentinel']);
  await expect(page.locator('#also-built article')).toHaveCount(1);
  await expect(page.locator('#also-built article h3')).toHaveText('Sentinel');
  await expect(page.locator('#work h3')).toHaveText(['RAG-PDF', 'SEO-Sensei', 'AURA']);
  await page.locator('#secondary-work').getByRole('link', { name: 'Read the Sentinel case study' }).click();
  await expect(page).toHaveURL(/\/work\/sentinel$/);
});

test('the server-rendered homepage exposes its sections and links without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expect(page.locator('main#main')).toBeVisible();
  await expect(page.locator('#work article')).toHaveCount(3);
  await (await getMainChapterNavigation(page)).getByRole('link', { name: 'Toolbox' }).click();
  await expect(page).toHaveURL(/#toolbox$/);
  await expect(page.locator('#toolbox')).toBeInViewport();
  await page.locator('#work-aura').getByRole('link', { name: 'Read case study' }).click();
  await expect(page).toHaveURL(/\/work\/aura$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await context.close();
});

test('reduced motion keeps all chapters, links, and native anchors usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const id of chapterOrder) await expect(page.locator(`#${id}`)).toBeVisible();
  await (await getMainChapterNavigation(page)).getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#work')).toBeInViewport();
});

test('all primary chapters remain in bounds across desktop, tablet, and narrow phones', async ({ page }) => {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expectNoOverflow(page);
    const navigation = await getMainChapterNavigation(page);
    const targetHeights = await navigation.getByRole('link').evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
    const sizes = await page.evaluate(() => ({
      heroBody: Number.parseFloat(getComputedStyle(document.querySelector('.press-room__hero-introduction')!).fontSize),
      statement: Number.parseFloat(getComputedStyle(document.querySelector('#statement p')!).fontSize),
    }));
    if (viewport.width <= 390) expect(sizes.heroBody).toBeGreaterThanOrEqual(16);
    expect(sizes.statement).toBeGreaterThanOrEqual(16);
    expect(targetHeights.every((height) => height >= 44)).toBe(true);
  }
});

test('touch users can reach Work and open the AURA case study without a drag interaction', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4321/');
  await (await getMainChapterNavigation(page)).getByRole('link', { name: 'Work' }).tap();
  await expect(page).toHaveURL(/#work$/);
  await page.locator('#work-aura').getByRole('link', { name: 'Read case study' }).tap();
  await expect(page).toHaveURL(/\/work\/aura$/);
  await expect(page.getByRole('heading', { level: 1, name: 'AURA' })).toBeVisible();
  await context.close();
});

test('keyboard navigation skips to main content and can reach project links', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await expect(page.locator('main#main')).toBeFocused();
  const projectLink = page.locator('#work-rag-pdf').getByRole('link', { name: 'Read case study' });
  await projectLink.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/work\/rag-pdf$/);
});

test('native hash navigation records and restores Work and Contact history', async ({ page }) => {
  await page.goto('/');
  const nav = (await getMainChapterNavigation(page));
  await nav.getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/#work$/);
  await nav.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/#contact$/);
  await page.goBack();
  await expect(page).toHaveURL(/#work$/);
  await page.goForward();
  await expect(page).toHaveURL(/#contact$/);
});

test('legacy featured project links resolve to the matching Work entry and Sentinel stays explicit', async ({ page }) => {
  await page.goto('/?project=aura#work-index');
  await expect(page).toHaveURL(/#work-aura$/);
  await expect(page.locator('#work-aura')).toBeInViewport();
  await page.goto('/?project=sentinel#work-index');
  await expect(page).toHaveURL(/\/work\/sentinel$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();
});

test('homepage scripts do not create hidden Work states or focusable offscreen scenes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expect(page.locator('#work [data-scene], #work [data-testid="project-poster"]')).toHaveCount(0);
  await expect(page.locator('#work article a')).toHaveCount(6);
  await expect(page.locator('#also-built article a')).toHaveCount(2);
});
