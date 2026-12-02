import { ribbonPaths } from './ribbon';
import { eyeShape } from './eye-shape';

const root = document.documentElement;
const motionButton = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
const motionLabel = document.querySelector<HTMLElement>('[data-motion-label]');
const blinkButton = document.querySelector<HTMLButtonElement>('[data-blink]');
const dialog = document.querySelector<HTMLDialogElement>('#index-panel');
const indexButton = document.querySelector<HTMLButtonElement>('[data-open-index]');
let indexDestination: HTMLElement | null = null;
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
let fullMotion = root.dataset.motion === 'full';
let motionChoice: string | null = null;
try { motionChoice = localStorage.getItem('rylix:motion'); } catch { /* Session preference still works. */ }
let eyeVisible = true;
let frame = 0;
let blinkTimer = 0;
// Once the CSS fallback could be visible, enhance the already open art in place.
if (performance.now() > 1600) root.dataset.intro = 'return';
let openingStart = root.dataset.intro === 'first' && fullMotion ? performance.now() : -1;
let blinkStart = -1;
let departure = 0;
let currentX = 0, currentY = 0, targetX = 0, targetY = 0;

function save(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* Private/blocked storage still gets a complete page. */ } }

indexButton?.addEventListener('click', () => { dialog?.showModal(); root.style.overflow = 'hidden'; });
document.querySelector('[data-close-index]')?.addEventListener('click', () => dialog?.close());
dialog?.addEventListener('close', () => {
  root.style.overflow = '';
  (indexDestination ?? indexButton)?.focus({ preventScroll: true });
  indexDestination = null;
});
dialog?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  const destination = new URL(link.href);
  if (destination.origin === location.origin && destination.pathname === location.pathname && destination.hash) {
    const section = document.getElementById(destination.hash.slice(1));
    indexDestination = section?.querySelector<HTMLElement>('h1,h2') ?? section;
    indexDestination?.setAttribute('tabindex', '-1');
  }
  dialog.close();
}));
dialog?.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});

const eyeSvg = document.querySelector<SVGSVGElement>('[data-eyes]');
const hero = document.querySelector<HTMLElement>('.awakening');
const eyeField = document.querySelector<HTMLElement>('.eyefield');
const afterimage = document.querySelector<HTMLElement>('.afterimage');
const eyes = ['left', 'right'].map(side => ({
  side,
  clip: document.querySelector<SVGPathElement>(`#${side}-aperture [data-lid]`),
  top: document.querySelector<SVGPathElement>(`[data-eye="${side}"] [data-upper]`),
  bottom: document.querySelector<SVGPathElement>(`[data-eye="${side}"] [data-lower]`),
  gaze: document.querySelector<SVGGElement>(`[data-eye="${side}"] [data-gaze]`),
}));

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const easeOut = (value: number) => 1 - Math.pow(1 - clamp(value), 3);

function setEye(index: number, open: number) {
  const shape = eyeShape(index, open);
  if (eyes[index].clip?.getAttribute('d') === shape.aperture) return;
  eyes[index].clip?.setAttribute('d', shape.aperture);
  eyes[index].top?.setAttribute('d', shape.top);
  eyes[index].bottom?.setAttribute('d', shape.bottom);
}

function blinkFactor(elapsed: number) {
  if (elapsed < 0) return 1;
  if (elapsed < 85) return 1 - Math.pow(elapsed / 85, 1.6);
  if (elapsed < 115) return .008;
  return easeOut((elapsed - 115) / 225);
}

function render(now: number) {
  frame = 0;
  if (!fullMotion || !eyeVisible || document.hidden) return;
  currentX += (targetX - currentX) * .12;
  currentY += (targetY - currentY) * .12;
  const opening = openingStart >= 0 && now - openingStart < 1240;
  const blinking = blinkStart >= 0 && now - blinkStart < 370;
  eyes.forEach((eye, i) => {
    const opened = opening ? easeOut((now - openingStart - i * 85) / 1120) : 1;
    const blink = blinking ? blinkFactor(now - blinkStart - i * 19) : 1;
    setEye(i, opened * blink * (1 - departure * .67));
    eye.gaze?.setAttribute('transform', `translate(${((i ? -1 : 1) * currentX).toFixed(2)} ${currentY.toFixed(2)})`);
  });
  if (!opening) openingStart = -1;
  if (!blinking) blinkStart = -1;
  if (opening || blinking || Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > .025) frame = requestAnimationFrame(render);
}

function wake() { if (eyeSvg && fullMotion && eyeVisible && !document.hidden && !frame) frame = requestAnimationFrame(render); }
function scheduleBlink() {
  clearTimeout(blinkTimer);
  if (!eyeSvg || !fullMotion || !eyeVisible || document.hidden) return;
  blinkTimer = window.setTimeout(() => { blinkStart = performance.now(); wake(); scheduleBlink(); }, 5100 + Math.random() * 4300);
}
function stop() { cancelAnimationFrame(frame); frame = 0; clearTimeout(blinkTimer); }
function setMotion(enabled: boolean, persist = true) {
  fullMotion = enabled;
  root.dataset.motion = enabled ? 'full' : 'reduced';
  motionButton?.setAttribute('aria-label', enabled ? 'Pause motion' : 'Enable motion');
  if (motionLabel) motionLabel.textContent = enabled ? 'Pause motion' : 'Enable motion';
  if (blinkButton) blinkButton.disabled = !enabled;
  if (persist) { motionChoice = enabled ? 'full' : 'reduced'; save('rylix:motion', motionChoice); }
  if (!enabled) {
    stop(); openingStart = -1; blinkStart = -1;
    currentX = currentY = targetX = targetY = 0;
    eyes.forEach((eye, index) => { setEye(index, 1); eye.gaze?.setAttribute('transform', 'translate(0 0)'); });
  } else { wake(); scheduleBlink(); }
}

motionButton?.addEventListener('click', () => setMotion(!fullMotion));
systemMotion.addEventListener('change', event => setMotion(!event.matches && motionChoice !== 'reduced', false));
blinkButton?.addEventListener('click', () => { if (!fullMotion || !eyeVisible) return; openingStart = -1; blinkStart = performance.now(); wake(); scheduleBlink(); });

function aim(event: PointerEvent) {
  if (!fullMotion || !eyeVisible || !eyeSvg) return;
  const box = eyeSvg.getBoundingClientRect();
  targetX = clamp((event.clientX - box.left - box.width / 2) / (box.width / 2), -1, 1) * 15;
  targetY = clamp((event.clientY - box.top - box.height / 2) / (innerHeight / 2), -1, 1) * 9;
  wake();
}
window.addEventListener('pointermove', aim, { passive: true });
window.addEventListener('pointerdown', aim, { passive: true });
document.addEventListener('pointerleave', () => { targetX = targetY = 0; wake(); });

let scrollFrame = 0;
function updateScroll() {
  scrollFrame = 0;
  if (hero) {
    const box = hero.getBoundingClientRect();
    departure = clamp(-box.top / Math.max(innerHeight * .55, box.height - innerHeight));
    hero.style.setProperty('--departure', fullMotion ? departure.toFixed(3) : '0');
  }
  if (afterimage) {
    const box = afterimage.getBoundingClientRect();
    afterimage.style.setProperty('--ribbon-shift', fullMotion ? clamp((innerHeight / 2 - box.top - box.height / 2) / innerHeight, -1, 1).toFixed(3) : '0');
  }
  wake();
}
function queueScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }
window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll, { passive: true });

if (eyeField) {
  const observer = new IntersectionObserver(entries => {
    eyeVisible = entries[0].isIntersecting;
    if (eyeVisible) { wake(); scheduleBlink(); } else { stop(); openingStart = -1; blinkStart = -1; }
  }, { threshold: .01 });
  observer.observe(eyeField);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { wake(); scheduleBlink(); } });
window.addEventListener('pagehide', () => { stop(); cancelAnimationFrame(scrollFrame); });
window.addEventListener('pageshow', () => { updateScroll(); wake(); scheduleBlink(); });

const focusControl = document.querySelector<HTMLInputElement>('#focus');
const ribbon = document.querySelector<SVGSVGElement>('[data-ribbon]');
let focusFrame = 0;
focusControl?.addEventListener('input', () => {
  cancelAnimationFrame(focusFrame);
  focusFrame = requestAnimationFrame(() => {
    const paths = ribbonPaths(Number(focusControl.value));
    ribbon?.querySelectorAll('g>path').forEach((path, index) => path.setAttribute('d', paths[index]));
  });
});

setMotion(fullMotion, false);
root.dataset.ready = 'true';
save('rylix:visited', '1');
updateScroll();
if (openingStart >= 0) eyes.forEach((_, index) => setEye(index, .008));
wake();
