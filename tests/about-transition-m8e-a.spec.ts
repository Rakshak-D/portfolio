import { expect, test } from '@playwright/test';
import { homepageContent } from '../src/data/homepage';

test('the About chapter is readable before and after native scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const about = page.locator('#about');
  await expect(about.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
  await expect(about.getByText(homepageContent.education, { exact: true })).toBeVisible();

  const before = await about.boundingBox();
  await page.getByRole('navigation', { name: 'Main chapter navigation' }).getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(about).toBeInViewport();
  const after = await about.boundingBox();
  expect(before && after && before.height).toBe(after!.height);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await expect(about.getByText(homepageContent.careerInterests, { exact: true })).toBeVisible();
});

test('direct About anchor navigation reaches readable education and opportunity details', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/#about');
  const about = page.locator('#about');
  await expect(page).toHaveURL(/#about$/);
  await expect(about).toBeInViewport();
  await expect(about.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
  await expect(about.getByText(homepageContent.education, { exact: true })).toBeVisible();
  await expect(about.getByText(homepageContent.careerInterests, { exact: true })).toBeVisible();
});

test('reduced motion leaves the About chapter and all content in the reading flow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#about');
  const about = page.locator('#about');
  await expect(about.getByRole('heading', { name: 'About' })).toBeVisible();
  await expect(about.getByText(homepageContent.education, { exact: true })).toBeVisible();
  await expect(about.getByText(homepageContent.careerInterests, { exact: true })).toBeVisible();
  await expect(about.getByText(homepageContent.workPreference, { exact: true })).toBeVisible();
  const activeAnimations = await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running').length);
  expect(activeAnimations).toBe(0);
});

test('About and its project references remain readable through direct anchors without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/#about');
  const about = page.locator('#about');
  await expect(page).toHaveURL(/#about$/);
  await expect(about.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
  await expect(about.getByText(homepageContent.education, { exact: true })).toBeVisible();
  await expect(page.locator('#work article')).toHaveCount(3);
  const geometry = await page.evaluate(() => ({
    documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
  await context.close();
});

test('keyboard navigation replaces the retired Work selection and Escape flow', async ({ page }) => {
  await page.goto('/#work');
  const work = page.locator('#work');
  await expect.poll(async () => work.evaluate((element) => {
    const expectedTop = Number.parseFloat(getComputedStyle(element).scrollMarginTop);
    return Math.abs(element.getBoundingClientRect().top - expectedTop);
  })).toBeLessThan(1);
  const aboutLink = page.getByRole('navigation', { name: 'Main chapter navigation' }).getByRole('link', { name: 'About' });
  await aboutLink.focus();
  await expect(aboutLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#about')).toBeInViewport();
  await expect(page.locator('#about').getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
  const activeHref = await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'));
  expect(activeHref === null || activeHref === '#about').toBe(true);
});

test('the About chapter reflows without document overflow at all review widths', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/#about');
    const about = page.locator('#about');
    await expect(about.getByRole('heading', { name: 'About' })).toBeVisible();
    const geometry = await page.evaluate(() => ({
      section: document.querySelector('#about')!.getBoundingClientRect(),
      copy: [...document.querySelectorAll('#about dd')].map((element) => element.getBoundingClientRect()),
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    }));
    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.copy.every((rect) => rect.left >= geometry.section.left - 1 && rect.right <= geometry.section.right + 1)).toBe(true);
  }
});
