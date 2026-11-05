import { expect, test } from '@playwright/test';

const generatedRoutes = [
  '/',
  '/lab/',
  '/lab/atlas',
  '/lab/bridge',
  '/lab/framebreak',
  '/lab/unified',
  '/work/rag-pdf',
  '/work/seo-sensei',
  '/work/sentinel',
];

test('every generated route retains the noindex release gate', async ({ page }) => {
  for (const route of generatedRoutes) {
    const response = await page.goto(route);
    expect(response?.ok(), `${route} should load directly`).toBeTruthy();
    await expect(page.locator('meta[name="robots"]'), `${route} robots directive`).toHaveAttribute('content', 'noindex, nofollow, noarchive');
    await expect(page.locator('meta[name="googlebot"]'), `${route} Googlebot directive`).toHaveAttribute('content', 'noindex, nofollow, noarchive');
  }
});
