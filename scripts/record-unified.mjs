import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const outputDirectory = path.resolve('docs/portfolio/evidence/m2a');
const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'portfolio-m2a-video-'));
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch();

try {
  const videoDirectory = path.join(temporaryDirectory, 'unified');
  await mkdir(videoDirectory, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: videoDirectory, size: { width: 960, height: 600 } },
  });
  const page = await context.newPage();
  const video = page.video();

  try {
    await page.goto('http://127.0.0.1:4321/lab/unified');
    await page.waitForFunction(() => document.documentElement.dataset.unifiedHydrated === 'true');
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const aperture = page.locator('.unified__poster--rag-pdf');
    await aperture.click();
    await page.locator('.unified__stage[data-state="field"]').waitFor();
    await page.waitForTimeout(950);
    await page.locator('.unified__index').getByRole('link', { name: 'Sentinel' }).click();
    await page.getByRole('region', { name: 'Sentinel', exact: true }).waitFor();
    await page.waitForTimeout(950);
    await page.keyboard.press('Escape');
    await page.locator('.unified__stage[data-state="field"]').waitFor();
    await page.waitForTimeout(750);
    await page.keyboard.press('Escape');
    await page.locator('.unified__stage[data-state="identity"]').waitFor();
    await page.waitForTimeout(750);

    // The focus-restoration target is the aperture, so Enter and Tab demonstrate
    // that the release and poster selection also work from the keyboard.
    await aperture.evaluate((element) => element.focus());
    await page.keyboard.press('Enter');
    await page.locator('.unified__stage[data-state="field"]').waitFor();
    await page.waitForTimeout(950);
    await page.keyboard.press('Tab');
    await page.locator('.unified__poster--sentinel').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.activeElement?.classList.contains('unified__poster--sentinel'));
    await page.keyboard.press('Enter');
    await page.getByRole('region', { name: 'Sentinel', exact: true }).waitFor();
    await page.waitForTimeout(950);
    await page.keyboard.press('Escape');
    await page.locator('.unified__stage[data-state="field"]').waitFor();
    await page.waitForTimeout(650);
    await page.keyboard.press('Escape');
    await page.locator('.unified__stage[data-state="identity"]').waitFor();
    await page.waitForTimeout(700);
  } finally {
    await context.close();
  }

  if (!video) throw new Error('Playwright did not create the Unified recording.');
  const outputFile = path.join(outputDirectory, 'unified-interaction.webm');
  await video.saveAs(outputFile);
  const details = await stat(outputFile);
  console.log(`Saved ${outputFile} (${details.size} bytes).`);
} finally {
  await browser.close();
  await rm(temporaryDirectory, { recursive: true, force: true });
}
