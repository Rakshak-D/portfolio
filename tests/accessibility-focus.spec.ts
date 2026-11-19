import { expect, test } from '@playwright/test';
import { homepageProjects } from '../src/data/homepage';

test('Skip to content reaches the main landmark with a visible focus indicator', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    const main = page.locator('main#main');
    await expect(main).toBeFocused();
    const focus = await main.evaluate((element) => {
      const style = getComputedStyle(element);
      return { outlineStyle: style.outlineStyle, outlineWidth: Number.parseFloat(style.outlineWidth), boxShadow: style.boxShadow };
    });
    expect(focus.outlineStyle !== 'none' && focus.outlineWidth > 0 || focus.boxShadow !== 'none').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test('project actions have concise names and distinct case-study and source destinations', async ({ page }) => {
  await page.goto('/#work');
  const rows = page.locator('#work article');
  await expect(rows).toHaveCount(3);
  for (const [index, project] of homepageProjects.entries()) {
    const row = rows.nth(index);
    const caseStudy = row.getByRole('link', { name: 'Read case study' });
    const source = row.getByRole('link', { name: 'View source' });
    await expect(caseStudy).toHaveAttribute('href', project.caseStudyUrl!);
    await expect(source).toHaveAttribute('href', project.sourceUrl);
    await expect(caseStudy).not.toHaveAttribute('target');
    await expect(source).toHaveAttribute('target', '_blank');
    expect(await caseStudy.evaluate((link) => link.closest('article')?.tagName)).toBe('ARTICLE');
  }
});

test('chapter navigation does not move focus to an unrelated control after activation', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main chapter navigation' });
  const work = nav.getByRole('link', { name: 'Work' });
  await work.focus();
  await expect(work).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#work$/);

  const active = await page.evaluate(() => ({
    tagName: document.activeElement?.tagName,
    href: (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'),
  }));
  expect(active.tagName === 'BODY' || active.href === '#work').toBe(true);
});

test('keyboard activation opens the selected case study and browser Back returns to the Work index', async ({ page }) => {
  await page.goto('/#work');
  const link = page.locator('#work-rag-pdf').getByRole('link', { name: 'Read case study' });
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/work\/rag-pdf$/);
  await expect(page.getByRole('heading', { level: 1, name: /RAG.*PDF/ })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#work-rag-pdf$/);
  await expect(page.locator('#work')).toBeInViewport();
  await expect(page.locator('#work-rag-pdf')).toBeInViewport();
  await expect(page.locator('#work-rag-pdf').getByRole('link', { name: 'Read case study' })).toBeVisible();
});
