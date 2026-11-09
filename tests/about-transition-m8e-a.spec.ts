import { expect, test, type Page } from '@playwright/test';

async function waitForHydration(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
}

async function waitForAboutRegistration(page: Page) {
  const about = page.locator('#about');
  await about.scrollIntoViewIfNeeded();
  await expect(about).toHaveAttribute('data-about-entered', 'true');
  await about.evaluate(async (section) => {
    const registrationAnimations = section.getAnimations({ subtree: true }).filter((animation) => {
      const name = (animation as CSSAnimation).animationName;
      return name === 'about-rule-register' || name === 'about-name-register';
    });
    await Promise.all(registrationAnimations.map((animation) => animation.finished));
  });
  return about;
}

test('the About chapter registers its rule and name without changing layout, then stays settled', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);

  const about = page.locator('#about');
  const before = await about.evaluate((section) => ({
    height: section.getBoundingClientRect().height,
    width: section.getBoundingClientRect().width,
    documentHeight: document.documentElement.scrollHeight,
    paragraphs: [...section.querySelectorAll('p')].map((paragraph) => getComputedStyle(paragraph).visibility),
  }));
  expect(before.paragraphs.every((visibility) => visibility === 'visible')).toBe(true);

  await waitForAboutRegistration(page);
  const after = await about.evaluate((section) => {
    const rule = new DOMMatrixReadOnly(getComputedStyle(section, '::before').transform);
    const name = new DOMMatrixReadOnly(getComputedStyle(section.querySelector('.portfolio__about-name')!).transform);
    return {
      height: section.getBoundingClientRect().height,
      width: section.getBoundingClientRect().width,
      documentHeight: document.documentElement.scrollHeight,
      ruleScaleX: rule.a,
      nameTranslationX: name.e,
      nameSkew: name.c,
    };
  });

  expect(after.ruleScaleX).toBeCloseTo(1, 3);
  expect(after.nameTranslationX).toBeCloseTo(0, 2);
  expect(after.nameSkew).toBeCloseTo(0, 3);
  expect(after.height).toBe(before.height);
  expect(after.width).toBe(before.width);
  expect(after.documentHeight).toBe(before.documentHeight);
  await expect(about.getByRole('heading', { name: 'About' })).toBeVisible();
  await expect(about.getByRole('navigation', { name: 'Engineering case studies' }).getByRole('link')).toHaveCount(3);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.locator('.portfolio__scene').waitFor();
  await about.evaluate((section) => {
    (window as typeof window & { aboutAnimationRestarts?: number }).aboutAnimationRestarts = 0;
    section.addEventListener('animationstart', (event) => {
      if (['about-rule-register', 'about-name-register'].includes((event as AnimationEvent).animationName)) {
        (window as typeof window & { aboutAnimationRestarts?: number }).aboutAnimationRestarts! += 1;
      }
    });
  });
  await page.locator('#about').scrollIntoViewIfNeeded();
  await expect(about).toHaveAttribute('data-about-entered', 'true');
  expect(await page.evaluate(() => (window as typeof window & { aboutAnimationRestarts?: number }).aboutAnimationRestarts)).toBe(0);
});

test('direct About anchor navigation reaches readable content and triggers the one-time handoff', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/#about');
  await waitForHydration(page);

  const about = await waitForAboutRegistration(page);
  await expect(page).toHaveURL(/#about$/);
  await expect(about.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
  await expect(about.getByText(/retrieval systems/)).toBeVisible();
  await expect(about.getByRole('navigation', { name: 'Engineering case studies' }).getByRole('link', { name: /RAG-PDF/ })).toBeVisible();
  await expect(about).toBeInViewport();
});

test('reduced motion presents the finished rule and type without running the handoff', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#about');
  await waitForHydration(page);
  const about = await waitForAboutRegistration(page);

  const state = await about.evaluate((section) => ({
    ruleTransform: getComputedStyle(section, '::before').transform,
    nameTransform: getComputedStyle(section.querySelector('.portfolio__about-name')!).transform,
    relevantAnimations: section.getAnimations({ subtree: true }).filter((animation) => ['about-rule-register', 'about-name-register'].includes((animation as CSSAnimation).animationName)).length,
  }));
  expect(state.ruleTransform).not.toBe('matrix(0, 0, 0, 1, 0, 0)');
  expect(state.nameTransform).toBe('none');
  expect(state.relevantAnimations).toBe(0);
  await expect(about.getByRole('heading', { name: 'About' })).toBeVisible();
  await expect(about.getByRole('navigation', { name: 'Engineering case studies' }).getByRole('link')).toHaveCount(3);
});

test('About and its case-study links remain readable through direct anchors without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/#about');

  const about = page.locator('#about');
  await expect(page).toHaveURL(/#about$/);
  await expect(about.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
  await expect(about.getByText(/retrieval systems/)).toBeVisible();
  await expect(about.getByRole('navigation', { name: 'Engineering case studies' }).getByRole('link')).toHaveCount(3);
  const geometry = await page.evaluate(() => ({
    about: (() => { const rect = document.querySelector('#about')!.getBoundingClientRect(); return { left: rect.left, right: rect.right }; })(),
    name: (() => { const rect = document.querySelector('.portfolio__about-name')!.getBoundingClientRect(); return { left: rect.left, right: rect.right }; })(),
    documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(geometry.name.left).toBeGreaterThanOrEqual(geometry.about.left - 1);
  expect(geometry.name.right).toBeLessThanOrEqual(geometry.about.right + 1);
  expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
  await context.close();
});

test('the Work poster and Escape path still work before navigating into About', async ({ page }) => {
  await page.goto('/');
  await waitForHydration(page);

  const aperture = page.getByRole('link', { name: 'Explore Work through RAG-PDF artwork' });
  await aperture.focus();
  await page.keyboard.press('Enter');
  const scene = page.locator('.portfolio__scene');
  await expect(scene).toHaveAttribute('data-state', 'work');

  const sentinel = page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ });
  await sentinel.click();
  await expect(scene).toHaveAttribute('data-state', 'project');
  await page.keyboard.press('Escape');
  await expect(scene).toHaveAttribute('data-state', 'work');
  await expect(sentinel).toBeFocused();

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/#about$/);
  await page.mouse.wheel(0, 500);
  await expect(page.locator('#about')).toHaveAttribute('data-about-entered', 'true');
  await expect(page.locator('#about').getByRole('heading', { name: 'About' })).toBeVisible();
});

test('the About chapter stays inside the viewport and text frame at all review widths', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/#about');
    await waitForHydration(page);
    const about = page.locator('#about');
    await expect(about.getByRole('heading', { name: 'About' })).toBeVisible();
    const bounds = await page.evaluate(() => {
      const aboutRect = document.querySelector('#about')!.getBoundingClientRect();
      const nameRect = document.querySelector('.portfolio__about-name')!.getBoundingClientRect();
      return {
        about: { left: aboutRect.left, right: aboutRect.right },
        name: { left: nameRect.left, right: nameRect.right },
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      };
    });
    expect(bounds.name.left).toBeGreaterThanOrEqual(bounds.about.left - 1);
    expect(bounds.name.right).toBeLessThanOrEqual(bounds.about.right + 1);
    expect(bounds.documentWidth).toBeLessThanOrEqual(bounds.viewportWidth);
  }
});
