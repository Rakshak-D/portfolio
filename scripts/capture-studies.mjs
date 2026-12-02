import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ reducedMotion:'reduce' });
  const page = await context.newPage();
  for (const [label,width,height] of [['desktop',1440,900],['mobile',390,844]]) {
    await page.setViewportSize({width,height});
    for (const name of ['afterimage','stereoscope','palimpsest']) {
      await page.goto(pathToFileURL(resolve('docs/studies/studies.html')).href + '#study-' + name);
      await page.locator('button[data-study="' + name + '"]').click();
      await page.waitForTimeout(450);
      await page.screenshot({path:'docs/studies/' + name + '-' + label + '.png'});
    }
  }
} finally { await browser.close(); }
