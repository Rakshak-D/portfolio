import { expect, test } from '@playwright/test';
import { homepageProjects } from '../src/data/homepage';

const approvedStatement = "RAG-PDF searches a PDF's text and images and keeps the page and position of every passage it finds.";

test('the seven primary destinations are ordered and point to real chapters', async ({ page }) => {
  await page.goto('/');
  const links = page.getByRole('navigation', { name: 'Main chapter navigation' }).getByRole('link');
  await expect(links).toHaveText(['Hero', 'Statement', 'Work', 'Also built', 'Toolbox', 'About', 'Contact']);

  const hrefs = await links.evaluateAll((items) => items.map((item) => item.getAttribute('href')));
  for (const href of hrefs) {
    expect(href).toMatch(/^#[a-z][a-z-]*$/);
    await expect(page.locator(href!)).toHaveCount(1);
  }
});

test('the hero contains the exact approved name, designation, introduction, and Work action', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('#hero');
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Rakshak D');
  await expect(hero.getByText('AI/ML Developer', { exact: true })).toBeVisible();
  await expect(hero.getByText('AI/ML student interested in retrieval and local language models. I build small tools to try them out.', { exact: true })).toBeVisible();
  await expect(hero.getByRole('link', { name: /See the work/ })).toHaveAttribute('href', '#work-rag-pdf');
  await expect(hero.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
});

test('the Statement proof line is exact and appears only once in the homepage', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#statement').getByText(approvedStatement, { exact: true })).toBeVisible();
  await expect(page.getByText(approvedStatement, { exact: true })).toHaveCount(1);
});

test('featured project order, source links, case-study routes, and one status line stay data-backed', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('#work article');
  await expect(rows).toHaveCount(3);
  await expect(rows.locator('h3')).toHaveText(['RAG-PDF', 'SEO-Sensei', 'AURA']);
  for (const [index, project] of homepageProjects.entries()) {
    const row = rows.nth(index);
    expect(typeof project.statusLine).toBe('string');
    expect(project.statusLine?.trim()).not.toBe('');
    expect(Object.keys(project).filter((key) => key === 'statusLine')).toHaveLength(1);
    await expect(row.locator('[data-project-status]')).toHaveText(project.statusLine!);
    await expect(row.locator('.press-room__project-summary')).toHaveText(project.summary);
    await expect(row.getByRole('link', { name: 'Read case study' })).toHaveAttribute('href', project.caseStudyUrl!);
    await expect(row.getByRole('link', { name: 'View source' })).toHaveAttribute('href', project.sourceUrl);
    expect(await row.evaluate((element) => element.tagName.toLowerCase())).toBe('article');
  }
});

test('Sentinel appears only in Also built with an in-progress label and working links', async ({ page }) => {
  await page.goto('/');
  const secondary = page.locator('#also-built');
  await expect(secondary.getByRole('heading', { level: 2, name: 'Also built' })).toBeVisible();
  await expect(secondary.getByRole('heading', { level: 3, name: 'Sentinel' })).toBeVisible();
  await expect(secondary.getByText('In progress.', { exact: true })).toBeVisible();
  await expect(secondary.getByRole('link', { name: 'Read the Sentinel case study' })).toHaveAttribute('href', '/work/sentinel');
  await expect(secondary.getByRole('link', { name: 'View Sentinel source' })).toHaveAttribute('href', 'https://github.com/Rakshak-D/sentinel');
  expect(await page.locator('#work h3').allTextContents()).not.toContain('Sentinel');
});

test('Toolbox lists only the supplied technologies under their project groups', async ({ page }) => {
  await page.goto('/');
  const toolbox = page.locator('#toolbox');
  for (const label of [
    'RAG-PDF — Retrieval',
    'RAG-PDF — Language models',
    'AURA — Language models / backend',
    'SEO-Sensei — Backend / optional language models',
  ]) {
    await expect(toolbox.getByRole('heading', { level: 3, name: label })).toBeVisible();
  }
  await expect(toolbox.getByText('PyMuPDF', { exact: true })).toBeVisible();
  await expect(toolbox.getByText('Cross-encoder reranking', { exact: true })).toBeVisible();
  await expect(toolbox.getByText('llama.cpp with Phi-3 Mini', { exact: true })).toBeVisible();
  await expect(toolbox.getByText('Gemini API (optional)', { exact: true })).toBeVisible();
  await expect(toolbox).not.toContainText(/LangChain|Hugging Face|LoRA|TensorFlow|scikit-learn|OpenCV|n8n|Docker|SQL/);
});

test('About contains only the approved education, career interests, and work preference', async ({ page }) => {
  await page.goto('/');
  const about = page.locator('#about');
  await expect(about.getByText("I'm pursuing a B.E. in Artificial Intelligence & Machine Learning at Malnad College of Engineering, with graduation expected in 2027.", { exact: true })).toBeVisible();
  await expect(about.getByText("I'm looking for AI/ML internships and entry-level roles focused on LLMs, retrieval systems, and AI agents.", { exact: true })).toBeVisible();
  await expect(about.getByText('Open to opportunities in Bengaluru and remote roles.', { exact: true })).toBeVisible();
  await expect(about).not.toContainText(/CGPA|semester|Hassan|GATE|photograph|coursework/i);
});

test('Contact keeps the approved links and a usable copy control', async ({ page }) => {
  await page.goto('/');
  const contact = page.locator('#contact');
  await expect(contact.getByRole('heading', { level: 2, name: 'Get in touch' })).toBeVisible();
  await expect(contact.getByRole('link', { name: /rakshakmce@gmail\.com/ })).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
  await expect(contact.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/Rakshak-D');
  await expect(contact.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', 'https://www.linkedin.com/in/rakshak-d');
  const copy = contact.getByRole('button', { name: 'Copy email' });
  await expect(copy).toBeEnabled();
  const box = await copy.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await expect(contact).not.toContainText(/Live demo|resume|phone/i);
});

test('Copy email reports success after the clipboard accepts the address', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value: string) => { (window as Window & { copiedEmail?: string }).copiedEmail = value; } },
    });
  });
  await page.goto('/#contact');
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => (window as Window & { copiedEmail?: string }).copiedEmail)).toBe('rakshakmce@gmail.com');
  await expect(page.getByRole('link', { name: /rakshakmce@gmail\.com/ })).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
});

test('Copy email explains clipboard failure without changing the mail link', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('clipboard blocked'); } },
    });
  });
  await page.goto('/#contact');
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.getByRole('status')).toHaveText('Copy unavailable. Use the email link.');
  await expect(page.getByRole('link', { name: /rakshakmce@gmail\.com/ })).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
});

test('keyboard skip navigation and chapter links use native anchors without focus stealing', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press('Tab');
  const statementLink = page.getByRole('navigation', { name: 'Main chapter navigation' }).getByRole('link', { name: 'Statement' });
  await statementLink.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#statement$/);
  const activeAfterAnchor = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    href: (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'),
  }));
  expect(activeAfterAnchor.tag === 'BODY' || activeAfterAnchor.href === '#statement').toBe(true);
});

test('chapter links update native history and return through browser Back and Forward', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main chapter navigation' });
  await nav.getByRole('link', { name: 'Work' }).click();
  await expect(page).toHaveURL(/#work$/);
  await nav.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/#contact$/);
  await page.goBack();
  await expect(page).toHaveURL(/#work$/);
  await page.goForward();
  await expect(page).toHaveURL(/#contact$/);
});

test('the homepage is server-rendered and all chapter and project links work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Rakshak D' })).toBeVisible();
  await expect(page.locator('#work article')).toHaveCount(3);
  await page.getByRole('navigation', { name: 'Main chapter navigation' }).getByRole('link', { name: 'Also built' }).click();
  await expect(page).toHaveURL(/#also-built$/);
  await expect(page.locator('#also-built')).toBeInViewport();
  await expect(page.locator('#also-built').getByRole('link', { name: 'Read the Sentinel case study' })).toHaveAttribute('href', '/work/sentinel');
  await expect(page.locator('#contact').getByRole('link', { name: /rakshakmce@gmail\.com/ })).toHaveAttribute('href', 'mailto:rakshakmce@gmail.com');
  await expect(page.getByRole('button', { name: 'Copy email' })).toBeDisabled();
  await context.close();
});

test('reduced motion keeps all chapter content and controls readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const id of ['hero', 'statement', 'work', 'also-built', 'toolbox', 'about', 'contact']) {
    await expect(page.locator(`#${id}`)).toBeVisible();
  }
  await expect(page.locator('#work article')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Copy email' })).toBeEnabled();
});

test('all chapters reflow at desktop, tablet, and narrow phone widths without clipping', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 320, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const dimensions = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
      bodySize: getComputedStyle(document.querySelector('#statement p')!).fontSize,
      navTargets: [...document.querySelectorAll<HTMLElement>('.press-room__chapter-link')]
        .map((element) => element.getBoundingClientRect().height),
    }));
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
    expect(Number.parseFloat(dimensions.bodySize)).toBeGreaterThanOrEqual(16);
    expect(dimensions.navTargets.every((height) => height >= 44)).toBe(true);
  }
});

test('the homepage contains no hydrated React island or simulated Work scene', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expect(page.locator('#work [data-scene]')).toHaveCount(0);
  await expect(page.locator('#work [data-testid="project-poster"]')).toHaveCount(0);
});
