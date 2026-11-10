import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { homepageContent, homepageProjects } from '../src/data/homepage';

const evidenceDirectory = path.join(process.cwd(), 'test-results', 'evidence', 'personal-sections');
const viewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '320x844', width: 320, height: 844 },
] as const;

async function waitForHydration(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-portfolio-hydrated', 'true');
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

function collectBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('About distinguishes verified identity, interests, and the three evidence-backed case studies', async ({ page }) => {
  const errors = collectBrowserErrors(page);
  const expectedCaseStudies = homepageProjects.filter((project) => project.caseStudyUrl);

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const response = await page.goto('/');
    expect(response?.ok()).toBeTruthy();
    await waitForHydration(page);

    const about = page.locator('#about');
    await expect(about.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
    await expect(about.getByText(homepageContent.name, { exact: true })).toBeVisible();
    await expect(about.getByText(homepageContent.descriptor, { exact: true })).toBeVisible();
    await expect(about.getByRole('heading', { level: 3, name: 'Questions I return to' })).toBeVisible();
    await expect(about.getByText(homepageContent.about, { exact: true })).toBeVisible();

    const caseStudyNav = about.getByRole('navigation', { name: 'Engineering case studies' });
    await expect(caseStudyNav.getByRole('link')).toHaveCount(expectedCaseStudies.length);
    for (const project of expectedCaseStudies) {
      const link = caseStudyNav.getByRole('link', { name: new RegExp(`${project.title}.*Read case study`) });
      await expect(link).toHaveAttribute('href', project.caseStudyUrl!);
      const route = await page.request.get(project.caseStudyUrl!);
      expect(route.ok(), `${project.caseStudyUrl} should resolve`).toBeTruthy();
    }
    await expectNoHorizontalOverflow(page);
  }

  expect(errors).toEqual([]);
});

test('Contact exposes only the verified email, LinkedIn, and GitHub destinations', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);

  const contact = page.locator('#contact');
  await expect(contact.getByRole('heading', { level: 2, name: 'Contact' })).toBeVisible();
  await expect(contact.getByText('Email is the most direct way to reach me.')).toBeVisible();

  const email = contact.getByRole('link', { name: /Email.*rakshakmce@gmail\.com.*Send an email/ });
  await expect(email).toHaveAttribute('href', homepageContent.emailUrl);
  await expect(email).not.toHaveAttribute('target');

  const linkedin = contact.getByRole('link', { name: /LinkedIn.*linkedin\.com\/in\/rakshak-d/ });
  await expect(linkedin).toHaveAttribute('href', homepageContent.linkedinUrl);
  await expect(linkedin).toHaveAttribute('target', '_blank');
  await expect(linkedin).toHaveAttribute('rel', 'noopener noreferrer');

  const github = contact.getByRole('link', { name: /GitHub.*github\.com\/Rakshak-D/ });
  await expect(github).toHaveAttribute('href', homepageContent.githubUrl);
  await expect(github).toHaveAttribute('target', '_blank');
  await expect(github).toHaveAttribute('rel', 'noopener noreferrer');

  await expect(contact.locator('a[href*="resume" i], a[href*="cv" i], a[href^="tel:"]')).toHaveCount(0);
  expect(await contact.innerText()).not.toMatch(/\+?\d[\d\s().-]{7,}/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow, noarchive');
});

test('About, Contact and case-study links work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/');

  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about');
  await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
  await expect(page.locator('#about')).toBeVisible();
  await expect(page.locator('#contact')).toBeVisible();
  await expect(page.locator('#about').getByRole('navigation', { name: 'Engineering case studies' }).getByRole('link')).toHaveCount(3);
  const contact = page.locator('#contact');
  await expect(contact.getByRole('link', { name: /Email.*rakshakmce@gmail\.com/ })).toHaveAttribute('href', homepageContent.emailUrl);
  await expect(contact.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', homepageContent.linkedinUrl);
  await expect(contact.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', homepageContent.githubUrl);

  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
  await expect(page.locator('#about')).toBeInViewport();
  await nav.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Contact' })).toBeVisible();
  await expect(page.locator('#contact')).toBeInViewport();
  await expectNoHorizontalOverflow(page);
  await context.close();
});

test('contact links retain visible keyboard focus and a real touch path', async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForHydration(page);

  const email = page.locator('#contact').getByRole('link', { name: /Email.*rakshakmce@gmail\.com/ });
  const contactNavigation = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Contact' });
  await contactNavigation.focus();
  let emailReachedByKeyboard = false;
  for (let index = 0; index < 16; index += 1) {
    await page.keyboard.press('Tab');
    if (await email.evaluate((element) => document.activeElement === element)) {
      emailReachedByKeyboard = true;
      break;
    }
  }
  expect(emailReachedByKeyboard).toBe(true);
  await expect(email).toBeFocused();
  await expect(email).toHaveCSS('outline-style', 'solid');
  await expect(email).toHaveCSS('outline-width', '3px');
  const emailBounds = await email.boundingBox();
  expect(emailBounds && emailBounds.height).toBeGreaterThanOrEqual(44);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const touchPage = await context.newPage();
  await touchPage.goto('http://127.0.0.1:4321/');
  const linkedIn = touchPage.locator('#contact').getByRole('link', { name: /LinkedIn/ });
  const [popup] = await Promise.all([
    touchPage.waitForEvent('popup'),
    linkedIn.tap(),
  ]);
  expect(popup.url()).toBe(homepageContent.linkedinUrl);
  await popup.close();
  await context.close();
});

test('keyboard navigation has visible focus and anchors reach the real sections', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await waitForHydration(page);

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const aboutLink = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About' });
  await expect(aboutLink).toBeFocused();
  await expect(aboutLink).toHaveCSS('outline-style', 'solid');
  await expect(aboutLink).toHaveCSS('outline-width', '3px');
  await page.screenshot({ path: path.join(evidenceDirectory, 'navigation-focus-1440x900.png') });
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#about')).toBeInViewport();
});

test('captures About and Contact at desktop, tablet, mobile, and narrow mobile sizes', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = collectBrowserErrors(page);
  await mkdir(evidenceDirectory, { recursive: true });

  for (const viewport of viewports) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await waitForHydration(page);
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await nav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/#about$/);
    await expect(page.locator('#about')).toBeInViewport();
    await page.locator('#about').screenshot({ path: path.join(evidenceDirectory, `about-${viewport.label}.png`) });
    await nav.getByRole('link', { name: 'Contact' }).click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator('#contact')).toBeInViewport();
    await page.locator('#contact').screenshot({ path: path.join(evidenceDirectory, `contact-${viewport.label}.png`) });
    await expectNoHorizontalOverflow(page);

    if (viewport.width === 1440 || viewport.width === 390) {
      await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      await page.screenshot({ path: path.join(evidenceDirectory, `homepage-${viewport.label}-full.png`), fullPage: true });
    }
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForHydration(page);
  await expect(page.locator('#about')).toBeVisible();
  await expect(page.locator('#contact')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
  await page.screenshot({ path: path.join(evidenceDirectory, 'homepage-reduced-motion-390x844.png'), fullPage: true });
  expect(errors).toEqual([]);
});
