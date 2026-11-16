import { expect, test } from '@playwright/test';

const projects = [
  { id: 'rag-pdf', title: 'RAG-PDF' },
  { id: 'seo-sensei', title: 'SEO-Sensei' },
  { id: 'aura', title: 'AURA' },
] as const;

test('Skip to content moves keyboard focus to the main landmark', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    if (viewport.width <= 390) {
      await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    }

    const skip = page.getByRole('link', { name: 'Skip to content' });
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator('main#main')).toBeFocused();
    await expect(page.locator('.portfolio__scene')).toHaveCSS('outline-width', '3px');
    await expect(page.locator('.portfolio__scene')).toHaveCSS('outline-color', 'rgb(255, 112, 103)');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test('poster labels are concise and project-specific in the Work field', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.portfolio__poster--rag-pdf')).toHaveAccessibleName('Explore Work through RAG-PDF artwork');
  await page.locator('.portfolio__poster--rag-pdf').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');

  for (const project of projects) {
    await page.goto(`/?project=${project.id}#work-index`);
    const poster = page.locator(`.portfolio__poster--${project.id}`);

    await expect(poster).toHaveAccessibleName(`Open ${project.title} project introduction`);
  }
});

test('Work entry focuses its trigger and does not steal a later focus choice', async ({ page }) => {
  await page.addInitScript(() => {
    const heldFrames: Array<FrameRequestCallback | null> = [];
    Object.assign(window, { __m8dHeldFrames: heldFrames });
    window.requestAnimationFrame = (callback) => {
      heldFrames.push(callback);
      return heldFrames.length;
    };
    window.cancelAnimationFrame = (handle) => {
      heldFrames[handle - 1] = null;
    };
  });

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.locator('.portfolio__poster--rag-pdf').evaluate((element) => (element as HTMLAnchorElement).click());
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(page.locator('.portfolio__poster--rag-pdf')).toBeFocused();

  const seoPoster = page.locator('.portfolio__poster--seo-sensei');
  await seoPoster.focus();
  await page.evaluate(() => {
    const heldFrames = (window as unknown as Window & { __m8dHeldFrames: Array<FrameRequestCallback | null> }).__m8dHeldFrames;
    for (const callback of heldFrames.splice(0)) callback?.(performance.now());
  });

  await expect(seoPoster).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await expect(seoPoster).toHaveAttribute('data-current', 'true');
});

test('Escape returns keyboard focus to the project selection trigger', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  for (const project of projects) {
    await page.goto(`/?project=${project.id}#work-index`);
    const poster = page.locator(`.portfolio__poster--${project.id}`);

    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await poster.focus();
    await expect(poster).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
    await expect(page.locator('.portfolio__focus')).toBeFocused();
    await expect(poster).toHaveAttribute('aria-disabled', 'true');
    await expect(poster).toHaveAttribute('tabindex', '-1');

    await page.keyboard.press('Escape');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(poster).toBeFocused();
    await expect(poster).toBeInViewport();

    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.keyboard.press('Escape');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'identity');
    const aperture = page.locator('.portfolio__poster--rag-pdf');
    await expect(aperture).toBeFocused();
    await expect(aperture).toBeInViewport();
  }
});
