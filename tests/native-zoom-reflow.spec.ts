import { expect, test } from '@playwright/test';

const viewports = [280, 300, 310, 314, 320, 390] as const;
const routes = [
  '/',
  '/work/rag-pdf',
  '/work/seo-sensei',
  '/work/aura',
  '/work/sentinel',
] as const;

async function expandNativeDisclosures(page: import('@playwright/test').Page) {
  for (const details of await page.locator('details').all()) {
    if (await details.evaluate((element) => (element as HTMLDetailsElement).open)) continue;

    const summary = details.locator(':scope > summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(details).toHaveJSProperty('open', true);
  }
}

async function collectReflowIssues(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const issues: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent?.trim()) continue;
      const element = node.parentElement;
      if (!element || element.closest('svg, script, style, [hidden], [aria-hidden="true"], .sr-only, .visually-hidden')) continue;

      let hidden = false;
      for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
        const style = getComputedStyle(ancestor);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
          hidden = true;
          break;
        }
      }
      if (hidden) continue;

      const range = document.createRange();
      range.selectNodeContents(node);
      const text = node.textContent.trim().replace(/\s+/g, ' ').slice(0, 48);
      for (const rect of Array.from(range.getClientRects())) {
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (rect.left < -1 || rect.right > viewportWidth + 1) {
          issues.push(`text "${text}" reaches ${rect.left.toFixed(1)}–${rect.right.toFixed(1)}px outside ${viewportWidth}px viewport`);
        }

        for (let ancestor = element.parentElement; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
          const style = getComputedStyle(ancestor);
          if (!['hidden', 'clip', 'auto', 'scroll'].includes(style.overflowX)) continue;
          const clip = ancestor.getBoundingClientRect();
          if (rect.left < clip.left - 1 || rect.right > clip.right + 1) {
            const name = `${ancestor.tagName.toLowerCase()}${ancestor.id ? `#${ancestor.id}` : ''}.${ancestor.className.toString().trim().replace(/\s+/g, '.')}`;
            issues.push(`text "${text}" crosses ${name} horizontal clip at ${clip.left.toFixed(1)}–${clip.right.toFixed(1)}px`);
          }
        }
      }
    }

    for (const control of Array.from(document.querySelectorAll<HTMLElement>('a[href], button, summary, [tabindex]:not([tabindex="-1"])'))) {
      if (control.closest('svg, [hidden], [aria-hidden="true"]')) continue;
      const style = getComputedStyle(control);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      const rect = control.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.left < -1 || rect.right > viewportWidth + 1) {
        issues.push(`${control.tagName.toLowerCase()} control "${control.innerText.trim().slice(0, 48)}" reaches ${rect.left.toFixed(1)}–${rect.right.toFixed(1)}px outside ${viewportWidth}px viewport`);
      }
    }

    return {
      viewportWidth,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      bodyFontSize: Number.parseFloat(getComputedStyle(document.body).fontSize),
      issues,
    };
  });
}

test('all routes reflow below and above 320 CSS pixels without clipped text or controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  for (const route of routes) {
    for (const width of viewports) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(route);

      const firstTabTarget = page.locator('a[href], button, summary, [tabindex]:not([tabindex="-1"])').first();
      await page.keyboard.press('Tab');
      await expect(firstTabTarget).toBeFocused();
      const focusStyle = await firstTabTarget.evaluate((element) => {
        const style = getComputedStyle(element);
        return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
      });
      expect(focusStyle.outlineStyle).not.toBe('none');
      expect(Number.parseFloat(focusStyle.outlineWidth)).toBeGreaterThan(0);

      await expandNativeDisclosures(page);
      const metrics = await collectReflowIssues(page);
      expect(metrics.clientWidth).toBeLessThanOrEqual(width);
      expect(metrics.scrollWidth, `${route} at ${width}px should not scroll horizontally`).toBeLessThanOrEqual(metrics.clientWidth);
      expect(metrics.bodyFontSize, `${route} at ${width}px should retain normal body text size`).toBeGreaterThanOrEqual(16);
      expect(metrics.issues, `${route} at ${width}px: ${metrics.issues.join('; ')}`).toEqual([]);
    }
  }
});
