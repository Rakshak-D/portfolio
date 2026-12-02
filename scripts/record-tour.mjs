/** Record real interaction with the built site, without synthetic compositing. */
import { chromium } from '@playwright/test';
import { mkdir, rename } from 'node:fs/promises';
if (!process.env.PORTFOLIO_BASE_URL) await import('./serve.mjs');
const output = 'docs/evidence/rylix';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless:true,
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH} : {}),
  args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote'],
});
const context = await browser.newContext({ viewport:{width:1366,height:900}, recordVideo:{dir:'test-results/tour',size:{width:1366,height:900}} });
const page = await context.newPage();
const video = page.video();
await page.goto(process.env.PORTFOLIO_BASE_URL ?? 'http://127.0.0.1:4321/');
await page.waitForTimeout(2100);
for (let i=0;i<=18;i++) { await page.mouse.move(180+i*54,360+Math.sin(i/4)*70); await page.waitForTimeout(40); }
await page.getByRole('button',{name:'Blink',exact:true}).click();
await page.waitForTimeout(550);
for(let i=0;i<5;i++){await page.mouse.wheel(0,235);await page.waitForTimeout(230);}
const slider=page.locator('#focus');
await slider.scrollIntoViewIfNeeded();
const box=await slider.boundingBox();
if(box){await page.mouse.move(box.x+box.width*.34,box.y+box.height/2);await page.mouse.down();for(let i=0;i<22;i++){await page.mouse.move(box.x+box.width*(.34+i*.025),box.y+box.height/2);await page.waitForTimeout(30);}await page.mouse.up();}
await page.waitForTimeout(550);
for(let i=0;i<3;i++){await page.mouse.wheel(0,240);await page.waitForTimeout(240);}
await page.waitForTimeout(650);
await page.getByRole('link',{name:'Back to the eyes',exact:true}).click();
await page.waitForTimeout(900);
await page.getByRole('button',{name:'Index',exact:true}).click();
await page.waitForTimeout(750);
await page.keyboard.press('Escape');
await page.waitForTimeout(650);
await context.close();
await rename(await video.path(),`${output}/world-tour.webm`);
await browser.close();
console.log(`Recorded ${output}/world-tour.webm`);
process.exit(0);
