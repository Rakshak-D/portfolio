import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const outputDirectory = path.resolve('docs/portfolio/evidence/m3a');
const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'portfolio-m3a-video-'));
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch();

try {
  const videoDirectory = path.join(temporaryDirectory, 'homepage');
  await mkdir(videoDirectory, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: videoDirectory, size: { width: 960, height: 600 } },
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const video = page.video();

  try {
    await page.goto('http://127.0.0.1:4321/');
    await page.waitForFunction(() => document.documentElement.dataset.portfolioHydrated === 'true');
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const aperture = page.locator('.portfolio__poster--rag-pdf');
    await aperture.click();
    await page.locator('.portfolio__scene[data-state="work"]').waitFor();
    await page.waitForTimeout(900);
    await page.locator('.portfolio__work-index').getByRole('link', { name: /Sentinel/ }).click();
    await page.locator('.portfolio__scene[data-state="project"]').waitFor();
    await page.waitForTimeout(900);
    await page.keyboard.press('Escape');
    await page.locator('.portfolio__scene[data-state="work"]').waitFor();
    await page.waitForTimeout(600);
    await page.keyboard.press('Escape');
    await page.locator('.portfolio__scene[data-state="identity"]').waitFor();
    await page.waitForTimeout(550);

    await aperture.evaluate((element) => element.focus());
    await page.keyboard.press('Enter');
    await page.locator('.portfolio__scene[data-state="work"]').waitFor();
    await page.waitForTimeout(800);
    await page.keyboard.press('Tab');
    await page.waitForFunction(() => document.activeElement?.classList.contains('portfolio__poster--sentinel'));
    await page.keyboard.press('Enter');
    await page.locator('.portfolio__scene[data-state="project"]').waitFor();
    await page.waitForTimeout(850);
    await page.keyboard.press('Escape');
    await page.locator('.portfolio__scene[data-state="work"]').waitFor();
    await page.waitForTimeout(550);
    await page.keyboard.press('Escape');
    await page.locator('.portfolio__scene[data-state="identity"]').waitFor();
    await page.waitForTimeout(450);

    await page.locator('.portfolio__navigation').getByRole('link', { name: 'About' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'About' }).waitFor();
  } finally {
    await context.close();
  }

  if (errors.length) throw new Error(`Browser errors during M3A recording: ${errors.join('; ')}`);
  if (!video) throw new Error('Playwright did not create the M3A homepage recording.');
  const outputFile = path.join(outputDirectory, 'homepage-interaction.webm');
  await video.saveAs(outputFile);
  const details = await stat(outputFile);
  console.log(`Saved ${outputFile} (${details.size} bytes).`);
} finally {
  await browser.close();
  await rm(temporaryDirectory, { recursive: true, force: true });
}
