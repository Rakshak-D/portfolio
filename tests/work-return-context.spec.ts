import { expect, test } from '@playwright/test';

const projects = [
  { id: 'rag-pdf', route: '/work/rag-pdf', title: 'RAG-PDF' },
  { id: 'seo-sensei', route: '/work/seo-sensei', title: 'SEO-Sensei' },
  { id: 'aura', route: '/work/aura', title: 'AURA' },
] as const;

test('case-study Work links return to the matching index entry through browser history', async ({ page }) => {
  for (const project of projects) {
    await page.goto(project.route);
    const workLink = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' });
    await expect(workLink).toHaveAttribute('href', `/?project=${project.id}#work-index`);
    await workLink.click();
    await expect(page).toHaveURL(new RegExp(`#work-${project.id}$`));
    const entry = page.locator(`#work-${project.id}`);
    await expect(entry).toBeInViewport();
    await expect(entry.getByRole('heading', { level: 3, name: project.title })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${project.route}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`#work-${project.id}$`));
    await expect(entry).toBeInViewport();
  }
});

test('direct Work URLs select an explicit entry and preserve the legacy Sentinel destination', async ({ page }) => {
  for (const project of projects) {
    await page.goto(`/?project=${project.id}#work-index`);
    await expect(page).toHaveURL(new RegExp(`#work-${project.id}$`));
    await expect(page.locator(`#work-${project.id}`)).toBeInViewport();
    await expect(page.locator(`#work-${project.id} h3`)).toHaveText(project.title);
  }

  await page.goto('/?project=unknown-project#work-index');
  await expect(page).toHaveURL(/\?project=unknown-project#work-index$/);
  await expect(page.locator('#work-index')).toBeInViewport();
  await expect(page.locator('#work h3')).toHaveText(['RAG-PDF', 'SEO-Sensei', 'AURA']);

  await page.goto('/?project=sentinel#work-index');
  await expect(page).toHaveURL(/\/work\/sentinel$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sentinel' })).toBeVisible();
});
