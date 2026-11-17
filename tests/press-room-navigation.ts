import type { Locator, Page } from '@playwright/test';

export async function getMainChapterNavigation(page: Page): Promise<Locator> {
  const mobileNavigation = page.locator('.press-room__mobile-navigation');
  if (await mobileNavigation.isVisible()) {
    const isOpen = await mobileNavigation.evaluate((element) => (element as HTMLDetailsElement).open);
    if (!isOpen) {
      const summary = mobileNavigation.locator('summary');
      await summary.focus();
      await page.keyboard.press('Enter');
    }
    return mobileNavigation.getByRole('navigation', { name: 'Main chapter navigation' });
  }

  return page.locator('.press-room__desktop-navigation');
}
