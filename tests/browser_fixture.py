"""Offline Chromium fixture: render exact generated HTML/CSS/JS; no external navigation."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
site=root/'dist'
html=(site/'index.html').read_text().replace('<link rel="icon" href="/favicon.svg" type="image/svg+xml">','').replace('<link rel="stylesheet" href="/style.css">','<style>'+(site/'style.css').read_text()+'</style>').replace('<script type="module" src="/motion.js"></script>','')
js=(site/'motion.js').read_text()
report=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);
 def open_page(w,h,reduced='no-preference',mobile=False,seen=False,nojs=False):
  page=browser.new_page(viewport={'width':w,'height':h},reduced_motion=reduced,has_touch=mobile,is_mobile=mobile);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);page.set_content(html)
  if not nojs:
   # Explicit in-memory sessionStorage test double, because external and loopback URLs are blocked.
   page.evaluate("seen=>{const map=new Map(seen?[['rylix-seen','1']]:[]);Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v))}})}",seen)
   page.add_script_tag(content=js,type='module');page.wait_for_function("document.querySelector('#fibers').childElementCount===520")
  return page,errors
 def ok(name,condition):
  assert condition,name;report.append(name);print('PASS',name)
 def layout(page,w):return page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 for w,h in [(320,844),(390,844),(768,1024),(1024,768),(1440,900),(1920,1080)]:
  page,err=open_page(w,h,'reduce',mobile=w<600);ok(f'{w}x{h} no horizontal overflow',layout(page,w));ok(f'{w}x{h} two open eyes, no error',page.locator('#aperture-left').get_attribute('d')!='' and page.locator('#aperture-right').count()==1 and not err);page.screenshot(path=root/f'evidence/final-{w}.png');
  if w in (390,1440):page.screenshot(path=root/f'evidence/full-{w}.png',full_page=True)
  page.close()
 page,err=open_page(1440,900);initial=page.locator('#aperture-left').get_attribute('d');page.screenshot(path=root/'evidence/opening.png');page.wait_for_timeout(1250);opened=page.locator('#aperture-left').get_attribute('d');ok('first visit opening progresses',initial!=opened and '100 44' in opened);ok('session flag set after entrance',page.evaluate("sessionStorage.getItem('rylix-seen')==='1'"));page.mouse.move(1300,300);page.wait_for_timeout(650);ok('pointer tracks',page.locator('#iris-left').get_attribute('transform')!='translate(234 128)');page.screenshot(path=root/'evidence/pointer.png');
 # Observe the scheduled blink using actual time and sample its aperture.
 blink=False
 for _ in range(90):
  if page.locator('#aperture-left').get_attribute('d')!=opened:blink=True;break
  page.wait_for_timeout(100)
 ok('idle blink observed',blink);page.screenshot(path=root/'evidence/blink.png');page.locator('#motion').click();ok('pause settles eyes and stops motion',page.locator('html').get_attribute('data-motion')=='off' and page.locator('#aperture-left').get_attribute('d')==opened);page.mouse.move(70,400);page.wait_for_timeout(250);ok('paused pointer unchanged',page.locator('#iris-left').get_attribute('transform')=='translate(234 128)');page.locator('#motion').click();ok('motion resumes',page.locator('html').get_attribute('data-motion')=='on');
 page.locator('nav a[href="#archive"]').click();page.wait_for_timeout(950);ok('native scroll to archive',page.evaluate('Math.abs(document.querySelector("#archive").getBoundingClientRect().top)<3'));page.screenshot(path=root/'evidence/archive.png');page.locator('footer .back').click();page.wait_for_timeout(950);ok('back to top',page.evaluate('scrollY<3'));print('CONSOLE',err);ok('no runtime console errors',not err);page.close()
 page,err=open_page(1440,900,seen=True);page.wait_for_timeout(100);ok('returning visitor bypasses entrance (storage fixture)', '100 44' in page.locator('#aperture-left').get_attribute('d'));page.close()
 page,err=open_page(390,844,'reduce',mobile=True);ok('system reduced motion',page.locator('html').get_attribute('data-motion')=='off' and not page.locator('#motion').is_visible());page.locator('.descend').tap();ok('touch archive navigation',page.evaluate('Math.abs(document.querySelector("#archive").getBoundingClientRect().top)<3'));page.close()
 page,err=open_page(320,844,'reduce');page.keyboard.press('Tab');ok('skip link keyboard focus',page.evaluate('document.activeElement.classList.contains("skip")'));page.keyboard.press('Enter');ok('skip link navigates',page.evaluate('Math.abs(document.querySelector("#archive").getBoundingClientRect().top)<3'));page.close()
 page,err=open_page(390,844,'reduce',nojs=True);ok('no-JS identity and archive visible',page.locator('h1').is_visible() and page.locator('#archive-title').is_visible());ok('no-JS motion button hidden',not page.locator('#motion').is_visible());page.screenshot(path=root/'evidence/no-js.png');page.close()
 browser.close()
(root/'evidence/browser-report.json').write_text(json.dumps({'fixture':'offline Chromium, generated HTML/CSS/JS inlined; mocked sessionStorage for returning visitor; no deployed HTTP verification','passed':report},indent=2))
