import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const outputDirectory = path.resolve('docs/portfolio/evidence/m1');
const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'portfolio-m1-video-'));
await mkdir(outputDirectory, { recursive: true });
const outputFile = path.join(outputDirectory, 'interaction-demo.webm');
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: temporaryDirectory, size: { width: 960, height: 540 } },
});
const page = await context.newPage();
const video = page.video();

try {
  await page.goto('http://127.0.0.1:4321/lab/framebreak');
  await page.locator('html').waitFor({ state: 'attached' });
  await page.waitForFunction(() => document.documentElement.dataset.framebreakHydrated === 'true');
  await page.getByRole('link', { name: /Open the cut to inspect RAG-PDF/ }).click();
  await page.waitForTimeout(760);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(420);
  await page.goto('http://127.0.0.1:4321/lab/atlas');
  await page.waitForFunction(() => document.documentElement.dataset.atlasHydrated === 'true');
  await page.locator('.atlas__index').getByRole('link', { name: /Sentinel/ }).click();
  await page.waitForTimeout(560);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(420);
  await context.close();
  if (!video) throw new Error('Playwright did not create a video recording.');
  await video.saveAs(outputFile);
  const details = await stat(outputFile);
  console.log(`Saved ${outputFile} (${details.size} bytes).`);
} finally {
  await browser.close();
  await rm(temporaryDirectory, { recursive: true, force: true });
}
