import { mkdir } from 'node:fs/promises';
import { getMainChapterNavigation } from './press-room-navigation';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { homepageContent } from '../src/data/homepage';

const evidenceDirectory = path.join(process.cwd(), 'docs/portfolio/evidence/m10-a');
const viewports = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '1024x768', width: 1024, height: 768 },
  { label: '768x1024', width: 768, height: 1024 },
  { label: '390x844', width: 390, height: 844 },
  { label: '320x844', width: 320, height: 844 },
] as const;

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(Math.max(widths.document, widths.body)).toBeLessThanOrEqual(widths.viewport);
}

test('About contains only the approved education, career interests, and work preference', async ({ page }) => {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('/#about');

    const about = page.locator('#about');
    await expect(about.getByRole('heading', { level: 2, name: 'About' })).toBeVisible();
    await expect(about.getByText(homepageContent.education, { exact: true })).toBeVisible();
    await expect(about.getByText(homepageContent.careerInterests, { exact: true })).toBeVisible();
    await expect(about.getByText(homepageContent.workPreference, { exact: true })).toBeVisible();
    await expect(about).not.toContainText(/CGPA|semester|Hassan|GATE|photograph|coursework/i);
    await expectNoHorizontalOverflow(page);
  }
});

test('Contact exposes only the approved email, LinkedIn, and GitHub destinations', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#contact');

  const contact = page.locator('#contact');
  await expect(contact.getByRole('heading', { level: 2, name: 'Get in touch' })).toBeVisible();

  const email = contact.getByRole('link', { name: homepageContent.emailAddress });
  await expect(email).toHaveAttribute('href', homepageContent.emailUrl);
  await expect(email).not.toHaveAttribute('target');

  const linkedin = contact.getByRole('link', { name: 'LinkedIn' });
  await expect(linkedin).toHaveAttribute('href', homepageContent.linkedinUrl);
  await expect(linkedin).toHaveAttribute('target', '_blank');
  await expect(linkedin).toHaveAttribute('rel', 'noopener noreferrer');

  const github = contact.getByRole('link', { name: 'GitHub' });
  await expect(github).toHaveAttribute('href', homepageContent.githubUrl);
  await expect(github).toHaveAttribute('target', '_blank');
  await expect(github).toHaveAttribute('rel', 'noopener noreferrer');

  await expect(contact.locator('a[href*="resume" i], a[href*="cv" i], a[href^="tel:"]')).toHaveCount(0);
  expect(await contact.innerText()).not.toMatch(/\+?\d[\d\s().-]{7,}/);
});

test('About, Contact, and project links work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
  const page = await context.newPage();
  await page.goto('/');

  const nav = (await getMainChapterNavigation(page));
  await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about');
  await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expect(page.locator('#work article')).toHaveCount(3);
  await expect(page.locator('#also-built').getByRole('link', { name: 'Read the Sentinel case study' })).toHaveAttribute('href', '/work/sentinel');
  const contact = page.locator('#contact');
  await expect(contact.getByRole('link', { name: homepageContent.emailAddress })).toHaveAttribute('href', homepageContent.emailUrl);
  await expect(contact.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', homepageContent.linkedinUrl);
  await expect(contact.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', homepageContent.githubUrl);
  await expect(page.getByRole('button', { name: 'Copy email' })).toBeDisabled();

  await nav.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#about')).toBeInViewport();
  await nav.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator('#contact')).toBeInViewport();
  await context.close();
});

test('contact links retain visible keyboard focus and a real touch path', async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const email = page.locator('#contact').getByRole('link', { name: homepageContent.emailAddress });
  const contactLink = (await getMainChapterNavigation(page)).getByRole('link', { name: 'Contact' });
  await contactLink.focus();
  await expect(contactLink).toBeFocused();
  await expect(contactLink).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#contact$/);
  await email.focus();
  await expect(email).toBeFocused();
  await expect(email).toHaveCSS('outline-style', 'solid');
  const emailBounds = await email.boundingBox();
  expect(emailBounds && emailBounds.height).toBeGreaterThanOrEqual(44);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const touchPage = await context.newPage();
  await touchPage.goto('http://127.0.0.1:4321/');
  const touchWorkLink = (await getMainChapterNavigation(touchPage)).getByRole('link', { name: 'Work' });
  await touchWorkLink.tap();
  await expect(touchPage).toHaveURL(/#work$/);
  await expect(touchPage.locator('#work')).toBeInViewport();
  const ragLink = touchPage.locator('#work-rag-pdf').getByRole('link', { name: 'Read case study' });
  await ragLink.tap();
  await expect(touchPage).toHaveURL(/\/work\/rag-pdf$/);
  await context.close();
});

test('keyboard navigation reaches all chapter anchors without forced focus movement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await expect(page.locator('main#main')).toBeFocused();

  const nav = (await getMainChapterNavigation(page));
  for (const label of ['Hero', 'Statement', 'Work', 'Also built', 'Toolbox', 'About', 'Contact']) {
    const link = nav.getByRole('link', { name: label });
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`#${label.toLowerCase().replaceAll(' ', '-')}$`));
    await expect(page.locator(`#${label.toLowerCase().replaceAll(' ', '-')}`)).toBeInViewport();
    const activeHref = await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'));
    expect(activeHref === null || activeHref === `#${label.toLowerCase().replaceAll(' ', '-')}`).toBe(true);
  }
});

test('captures the approved homepage shell for design review', async ({ page }) => {
  test.setTimeout(90_000);
  await mkdir(evidenceDirectory, { recursive: true });

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({ path: path.join(evidenceDirectory, 'desktop-hero-1440x900.png') });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.locator('#statement').screenshot({ path: path.join(evidenceDirectory, 'desktop-statement.png') });
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    (document.activeElement as HTMLElement | null)?.blur();
    document.querySelector('#work')?.scrollIntoView({ block: 'start' });
  });
  await page.locator('#work').screenshot({ path: path.join(evidenceDirectory, 'desktop-work-index.png') });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({ path: path.join(evidenceDirectory, 'mobile-hero-390x844.png') });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.locator('#statement').screenshot({ path: path.join(evidenceDirectory, 'mobile-statement-390x844.png') });
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    (document.activeElement as HTMLElement | null)?.blur();
  });
  await page.locator('#work').screenshot({ path: path.join(evidenceDirectory, 'mobile-work-index-390x844.png') });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.locator('#also-built').screenshot({ path: path.join(evidenceDirectory, 'mobile-also-built-390x844.png') });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.locator('#about').screenshot({ path: path.join(evidenceDirectory, 'mobile-about-390x844.png') });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.locator('#contact').screenshot({ path: path.join(evidenceDirectory, 'mobile-contact-390x844.png') });

  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({ path: path.join(evidenceDirectory, 'mobile-hero-320x844.png') });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#statement');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.locator('#statement').screenshot({ path: path.join(evidenceDirectory, 'reduced-motion-statement-390x844.png') });
});

test('keyboard chapter navigation closes its disclosure after choosing an anchor', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');

  const disclosure = page.locator('.press-room__mobile-navigation');
  const summary = disclosure.locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(disclosure).toHaveAttribute('open', '');

  const links = disclosure.getByRole('navigation', { name: 'Main chapter navigation' }).getByRole('link');
  for (let index = 0; index < 6; index += 1) {
    await page.keyboard.press('Tab');
    await expect(links.nth(index)).toBeFocused();
  }
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#about')).toBeInViewport();
  await expect(disclosure).not.toHaveAttribute('open', '');
});

test('touch chapter navigation closes its disclosure after choosing an anchor', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4321/');

  const disclosure = page.locator('.press-room__mobile-navigation');
  await disclosure.locator('summary').tap();
  await expect(disclosure).toHaveAttribute('open', '');
  await disclosure.getByRole('link', { name: 'About' }).tap();

  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#about')).toBeInViewport();
  await expect(disclosure).not.toHaveAttribute('open', '');
  await context.close();
});

test('Copy email keeps its action name after success followed by clipboard failure', async ({ page }) => {
  await page.addInitScript(() => {
    let attempts = 0;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          attempts += 1;
          if (attempts === 1) {
            (window as Window & { copiedEmail?: string }).copiedEmail = value;
            return;
          }
          throw new Error('clipboard blocked');
        },
      },
    });
  });

  await page.goto('/#contact');
  const copyButton = page.locator('[data-copy-email]');
  await copyButton.focus();
  await expect(copyButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Copied');
  await expect(copyButton).toHaveAccessibleName('Copy email');
  expect(await page.evaluate(() => (window as Window & { copiedEmail?: string }).copiedEmail)).toBe('rakshakmce@gmail.com');

  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Copy unavailable. Use the email link.');
  await expect(copyButton).toHaveAccessibleName('Copy email');
  await expect(page.locator('#contact').getByRole('link', { name: 'rakshakmce@gmail.com' })).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
});

test('Copy email reports an unavailable clipboard API while keeping the mail link', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
  });

  await page.goto('/#contact');
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.getByRole('status')).toHaveText('Copy unavailable. Use the email link.');
  await expect(page.locator('#contact').getByRole('link', { name: 'rakshakmce@gmail.com' })).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
});

test('Copy email is available to touch users with a full-size target', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => undefined },
    });
  });
  await page.goto('http://127.0.0.1:4321/#contact');

  const copyButton = page.getByRole('button', { name: 'Copy email' });
  const box = await copyButton.boundingBox();
  expect(box && box.height).toBeGreaterThanOrEqual(44);
  await copyButton.tap();
  await expect(page.getByRole('status')).toHaveText('Copied');
  await expect(copyButton).toHaveAccessibleName('Copy email');
  await context.close();
});
