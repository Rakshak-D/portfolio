import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const outputDirectory = path.resolve('docs/portfolio/evidence/m1c');
const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'portfolio-m1c-video-'));
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch();

async function recordProof({ name, route, hydrated, activate }) {
  const videoDirectory = path.join(temporaryDirectory, name);
  await mkdir(videoDirectory, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: videoDirectory, size: { width: 960, height: 600 } },
  });
  const page = await context.newPage();
  const video = page.video();

  try {
    await page.goto(`http://127.0.0.1:4321${route}`);
    await page.waitForFunction((key) => document.documentElement.dataset[key] === 'true', hydrated);
    await page.waitForTimeout(650);
    await activate(page);
    await page.waitForTimeout(850);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  } finally {
    await context.close();
  }

  if (!video) throw new Error(`Playwright did not create the ${name} recording.`);
  const outputFile = path.join(outputDirectory, `${name}-interaction.webm`);
  await video.saveAs(outputFile);
  const details = await stat(outputFile);
  console.log(`Saved ${outputFile} (${details.size} bytes).`);
}

try {
  await recordProof({
    name: 'bridge',
    route: '/lab/bridge',
    hydrated: 'bridgeHydrated',
    activate: async (page) => {
      await page.locator('.bridge__poster--rag-pdf').click();
      await page.waitForTimeout(760);
      await page.locator('.bridge__index').getByRole('link', { name: 'Sentinel' }).click();
    },
  });
} finally {
  await browser.close();
  await rm(temporaryDirectory, { recursive: true, force: true });
}
