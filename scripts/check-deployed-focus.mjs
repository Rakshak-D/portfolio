import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
const results=[];
try {
 for(const [width,height] of [[1366,768],[1024,768],[390,844]]) {
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500});
  const page=await context.newPage();
  await page.goto(process.env.PORTFOLIO_BASE_URL,{waitUntil:'networkidle'});
  await page.waitForSelector('html[data-ready]');
  await page.getByRole('link',{name:'Explore',exact:true}).click();
  await page.waitForTimeout(800);
  const slider=page.locator('#focus');
  assert(await slider.isVisible(),'Focus must exist and be visible.');
  const initial=await slider.boundingBox();
  const anchorVisible=Boolean(initial&&initial.y>=0&&initial.y+initial.height<=height);
  await slider.scrollIntoViewIfNeeded();
  const before=await page.locator('[data-ribbon] g>path').first().getAttribute('d');
  await slider.focus();
  await page.keyboard.press('End');
  await page.waitForTimeout(120);
  const after=await page.locator('[data-ribbon] g>path').first().getAttribute('d');
  assert.notEqual(after,before,'Focus must change the actual drawing.');
  const visible=await slider.boundingBox();
  assert(visible&&visible.y>=0&&visible.y+visible.height<=height,'Focused control must be inside the viewport.');
  await page.screenshot({path:'docs/evidence/rylix/focus-live-'+width+'x'+height+'.png'});
  results.push({width,height,initial,visibleAfterScroll:visible,visibleAtExploreAnchor:anchorVisible,drawingChanged:before!==after,value:await slider.inputValue()});
  await context.close();
 }
 await writeFile('docs/evidence/rylix/focus-viewport-report.json',JSON.stringify({url:process.env.PORTFOLIO_BASE_URL,date:new Date().toISOString(),results},null,2)+'\n');
 console.log(JSON.stringify(results));
}finally{await browser.close();}
