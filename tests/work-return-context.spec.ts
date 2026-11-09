import { expect, test } from '@playwright/test';

const projects = [
  { id: 'rag-pdf', title: 'RAG-PDF', route: '/work/rag-pdf', navigation: 'RAG-PDF case study navigation' },
  { id: 'sentinel', title: 'Sentinel', route: '/work/sentinel', navigation: 'Sentinel case study navigation' },
  { id: 'seo-sensei', title: 'SEO-Sensei', route: '/work/seo-sensei', navigation: 'Case study navigation' },
] as const;

test('case-study Work links restore the matching field selection through browser history', async ({ page }) => {
  for (const project of projects) {
    const returnUrl = `/?project=${project.id}#work-index`;
    await page.goto(project.route);

    const workLink = page.getByRole('navigation', { name: project.navigation }).getByRole('link', { name: 'Work' });
    await expect(workLink).toHaveAttribute('href', returnUrl);
    await workLink.click();

    await expect(page).toHaveURL(new RegExp(`\\?project=${project.id}#work-index$`));
    await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(page.locator('.portfolio__focus')).toHaveCount(0);
    await expect(page.locator(`.portfolio__poster--${project.id}`)).toBeVisible();
    const selectedIndex = page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(project.title) });
    await expect(selectedIndex).toHaveAttribute('aria-current', 'true');
    await expect(selectedIndex).toBeFocused();

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${project.route}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`\\?project=${project.id}#work-index$`));
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    const restoredIndex = page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(project.title) });
    await expect(restoredIndex).toHaveAttribute('aria-current', 'true');
    await expect(restoredIndex).toBeFocused();
  }
});

test('direct Work URLs validate project IDs and keep keyboard return behavior', async ({ page }) => {
  for (const project of projects) {
    await page.goto(`/?project=${project.id}#work-index`);
    await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
    await expect(page.locator(`.portfolio__poster--${project.id}`)).toHaveAttribute('aria-current', 'true');
    const selectedIndex = page.locator('.portfolio__work-index').getByRole('link', { name: new RegExp(project.title) });
    await expect(selectedIndex).toBeInViewport();
  }

  await page.goto('/?project=unknown-project#work-index');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(page.locator('.portfolio__poster--rag-pdf')).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.portfolio__focus')).toHaveCount(0);

  await page.goto('/?project=sentinel#work-index');
  const selectedPoster = page.locator('.portfolio__poster--sentinel');
  const selectedIndex = page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ });
  await expect(selectedIndex).toBeFocused();
  await selectedPoster.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'project');
  await page.keyboard.press('Escape');
  await expect(page.locator('.portfolio__scene')).toHaveAttribute('data-state', 'work');
  await expect(selectedPoster).toBeFocused();
});
