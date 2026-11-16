import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { getMotionPreference, setMotionPreference, subscribeMotionPreference } from '../src/lib/motion-preference.ts';
import { observeIdleVisibility } from '../src/lib/idle-visibility.ts';
import { countFeaturedCaseStudies, homepageProjects } from '../src/data/homepage.ts';

const serverDefault = getMotionPreference();

class TrackedEventTarget extends EventTarget {
  readonly additions = new Map<string, number>();
  readonly removals = new Map<string, number>();

  override addEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions) {
    this.additions.set(type, (this.additions.get(type) ?? 0) + 1);
    super.addEventListener(type, callback, options);
  }

  override removeEventListener(type: string, callback: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions) {
    this.removals.set(type, (this.removals.get(type) ?? 0) + 1);
    super.removeEventListener(type, callback, options);
  }
}

class FakeMediaQueryList extends TrackedEventTarget {
  matches = false;
  media = '(prefers-reduced-motion: reduce)';
  change(matches: boolean) {
    this.matches = matches;
    this.dispatchEvent(new Event('change'));
  }
}

class FakeIntersectionObserver {
  static instance: FakeIntersectionObserver;
  static readonly instances: FakeIntersectionObserver[] = [];
  readonly observed = new Set<Element>();
  readonly observeCalls: Element[] = [];
  readonly unobserveCalls: Element[] = [];
  disconnected = false;
  disconnectCalls = 0;
  private readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    FakeIntersectionObserver.instance = this;
    FakeIntersectionObserver.instances.push(this);
  }

  observe(element: Element) { this.observeCalls.push(element); this.observed.add(element); }
  unobserve(element: Element) { this.unobserveCalls.push(element); this.observed.delete(element); }
  disconnect() { this.disconnectCalls += 1; this.disconnected = true; this.observed.clear(); }
  emit(element: Element, isIntersecting: boolean) {
    this.callback([{ target: element, isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

const media = new FakeMediaQueryList();
const fakeDocument = new TrackedEventTarget() as Document & { hidden: boolean };
fakeDocument.hidden = false;
const memory = new Map<string, string>();
let storageThrows = false;
const fakeStorage = {
  getItem(key: string) { if (storageThrows) throw new Error('storage blocked'); return memory.get(key) ?? null; },
  setItem(key: string, value: string) { if (storageThrows) throw new Error('storage blocked'); memory.set(key, value); },
  removeItem(key: string) { if (storageThrows) throw new Error('storage blocked'); memory.delete(key); },
};
const fakeWindow = {
  matchMedia: () => media,
  localStorage: fakeStorage,
};
const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
const oldIntersectionObserver = Object.getOwnPropertyDescriptor(globalThis, 'IntersectionObserver');

before(() => {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: fakeWindow });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: fakeDocument });
  Object.defineProperty(globalThis, 'IntersectionObserver', { configurable: true, value: FakeIntersectionObserver });
});

after(() => {
  for (const [key, descriptor] of [['window', oldWindow], ['document', oldDocument], ['IntersectionObserver', oldIntersectionObserver]] as const) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

test('motion preference imports and reads safely during server rendering', () => {
  assert.deepEqual(serverDefault, { mode: 'still', source: 'system' });
});

test('featured case-study count follows its data instead of a second project list', () => {
  assert.equal(countFeaturedCaseStudies(homepageProjects), 3);
  assert.equal(countFeaturedCaseStudies(homepageProjects.slice(0, 2)), 2);
});

test('shared token source defines the required duration bounds exactly', async () => {
  const tokenPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/styles/tokens.css');
  const tokens = await readFile(tokenPath, 'utf8');
  for (const declaration of [
    '--duration-micro: 150ms;',
    '--duration-ui: 240ms;',
    '--duration-scene: 780ms;',
    '--duration-handoff: 860ms;',
    '--duration-arrival-max: 1400ms;',
    '--duration-idle-loop-min: 24000ms;',
    '--duration-reduced-fade-max: 120ms;',
  ]) assert.ok(tokens.includes(declaration), `Missing token declaration: ${declaration}`);
});

test('SVG artwork consumes shared color and typography tokens', async () => {
  const artworkPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/components/ProjectPosterArtwork.tsx');
  const artwork = await readFile(artworkPath, 'utf8');
  for (const paletteValue of ['#24162e', '#f1ece4', '#ff7067', '#cab0fa', '#b6e7cc']) {
    assert.equal(artwork.includes(paletteValue), false, `SVG artwork duplicates shared palette value ${paletteValue}`);
  }
  for (const family of ['Bricolage Grotesque, sans-serif', 'Fraunces, Georgia, serif', 'IBM Plex Sans, sans-serif']) {
    assert.equal(artwork.includes(family), false, `SVG artwork duplicates font-family value ${family}`);
  }
  for (const token of ['var(--site-ink)', 'var(--site-paper)', 'var(--site-coral)', 'var(--site-lilac)', 'var(--site-mint)', 'var(--font-display)', 'var(--font-accent)', 'var(--font-body)']) {
    assert.equal(artwork.includes(token), true, `SVG artwork does not consume ${token}`);
  }
});

test('Still mode follows the OS by default and explicit choices persist safely', () => {
  setMotionPreference('system');
  media.change(true);
  assert.equal(getMotionPreference().mode, 'still');
  assert.equal(getMotionPreference().source, 'system');

  const observed: string[] = [];
  const unsubscribe = subscribeMotionPreference((preference) => observed.push(`${preference.source}:${preference.mode}`));
  media.change(false);
  assert.equal(getMotionPreference().mode, 'motion');
  setMotionPreference('still');
  assert.equal(memory.get('portfolio-motion-mode'), 'still');
  media.change(false);
  assert.equal(getMotionPreference().mode, 'still');
  assert.equal(observed.filter((entry) => entry === 'system:motion').length, 1);
  assert.equal(observed.at(-1), 'user:still');
  unsubscribe();

  storageThrows = true;
  setMotionPreference('motion');
  assert.equal(getMotionPreference().mode, 'motion');
  storageThrows = false;
  setMotionPreference('system');
});

test('idle activity requires intersection, visible document, and motion preference', () => {
  media.change(false);
  setMotionPreference('system');
  const element = {} as Element;
  const states: boolean[] = [];
  const cleanup = observeIdleVisibility(element, (allowed) => states.push(allowed));
  const observer = FakeIntersectionObserver.instance;

  assert.equal(states.at(-1), false);
  assert.equal(observer.observed.has(element), true);
  observer.emit(element, true);
  assert.equal(states.at(-1), true);

  fakeDocument.hidden = true;
  fakeDocument.dispatchEvent(new Event('visibilitychange'));
  assert.equal(states.at(-1), false);
  fakeDocument.hidden = false;
  fakeDocument.dispatchEvent(new Event('visibilitychange'));
  assert.equal(states.at(-1), true);

  media.change(true);
  assert.equal(states.at(-1), false);
  media.change(false);
  assert.equal(states.at(-1), true);
  cleanup();
  assert.equal(states.at(-1), false);
  assert.equal(observer.disconnected, true);
  assert.equal(observer.observed.size, 0);
});

test('idle observation fails closed when IntersectionObserver is unavailable', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'IntersectionObserver');
  Reflect.deleteProperty(globalThis, 'IntersectionObserver');
  const states: boolean[] = [];
  const cleanup = observeIdleVisibility({} as Element, (allowed) => states.push(allowed));
  assert.deepEqual(states, [false]);
  cleanup();
  if (original) Object.defineProperty(globalThis, 'IntersectionObserver', original);
});

test('two idle subscribers on one element receive false, true, and false transitions', () => {
  fakeDocument.hidden = false;
  media.change(false);
  setMotionPreference('system');
  const element = {} as Element;
  const first: boolean[] = [];
  const second: boolean[] = [];
  const firstCleanup = observeIdleVisibility(element, (allowed) => first.push(allowed));
  const observer = FakeIntersectionObserver.instance;
  const secondCleanup = observeIdleVisibility(element, (allowed) => second.push(allowed));

  try {
    assert.deepEqual(first, [false]);
    assert.deepEqual(second, [false]);
    assert.equal(observer.observeCalls.filter((observed) => observed === element).length, 1);
    observer.emit(element, true);
    assert.deepEqual(first, [false, true]);
    assert.deepEqual(second, [false, true]);
    observer.emit(element, false);
    assert.deepEqual(first, [false, true, false]);
    assert.deepEqual(second, [false, true, false]);
  } finally {
    firstCleanup();
    secondCleanup();
  }
});

test('cleaning one subscriber leaves the other and its element observation active', () => {
  fakeDocument.hidden = false;
  media.change(false);
  setMotionPreference('system');
  const element = {} as Element;
  const first: boolean[] = [];
  const second: boolean[] = [];
  const firstCleanup = observeIdleVisibility(element, (allowed) => first.push(allowed));
  const observer = FakeIntersectionObserver.instance;
  const secondCleanup = observeIdleVisibility(element, (allowed) => second.push(allowed));

  try {
    observer.emit(element, true);
    firstCleanup();
    assert.deepEqual(first, [false, true, false]);
    assert.deepEqual(second, [false, true]);
    assert.equal(observer.observed.has(element), true);
    assert.equal(observer.unobserveCalls.includes(element), false);

    observer.emit(element, false);
    assert.deepEqual(first, [false, true, false]);
    assert.deepEqual(second, [false, true, false]);
    assert.equal(observer.unobserveCalls.filter((observed) => observed === element).length, 0);
  } finally {
    firstCleanup();
    secondCleanup();
  }
  assert.equal(observer.unobserveCalls.filter((observed) => observed === element).length, 1);
  assert.equal(observer.disconnectCalls, 1);
});

test('one shared observer tracks separate elements independently', () => {
  fakeDocument.hidden = false;
  media.change(false);
  setMotionPreference('system');
  const before = FakeIntersectionObserver.instances.length;
  const firstElement = {} as Element;
  const secondElement = {} as Element;
  const first: boolean[] = [];
  const second: boolean[] = [];
  const firstCleanup = observeIdleVisibility(firstElement, (allowed) => first.push(allowed));
  const observer = FakeIntersectionObserver.instance;
  const secondCleanup = observeIdleVisibility(secondElement, (allowed) => second.push(allowed));

  try {
    assert.equal(FakeIntersectionObserver.instances.length, before + 1);
    assert.deepEqual(observer.observeCalls, [firstElement, secondElement]);
    observer.emit(firstElement, true);
    assert.deepEqual(first, [false, true]);
    assert.deepEqual(second, [false]);
    observer.emit(secondElement, true);
    assert.deepEqual(second, [false, true]);
    observer.emit(firstElement, false);
    assert.deepEqual(first, [false, true, false]);
    assert.deepEqual(second, [false, true]);

    firstCleanup();
    assert.equal(observer.disconnected, false);
    assert.equal(observer.observed.has(secondElement), true);
  } finally {
    firstCleanup();
    secondCleanup();
  }
  assert.equal(observer.disconnectCalls, 1);
});

test('hidden and Still states suppress every subscriber and final cleanup removes shared listeners', () => {
  fakeDocument.hidden = false;
  media.change(false);
  setMotionPreference('system');
  const documentAdds = fakeDocument.additions.get('visibilitychange') ?? 0;
  const documentRemoves = fakeDocument.removals.get('visibilitychange') ?? 0;
  const mediaAdds = media.additions.get('change') ?? 0;
  const mediaRemoves = media.removals.get('change') ?? 0;
  const firstElement = {} as Element;
  const secondElement = {} as Element;
  const first: boolean[] = [];
  const second: boolean[] = [];
  const firstCleanup = observeIdleVisibility(firstElement, (allowed) => first.push(allowed));
  const observer = FakeIntersectionObserver.instance;
  const secondCleanup = observeIdleVisibility(secondElement, (allowed) => second.push(allowed));

  try {
    assert.equal((fakeDocument.additions.get('visibilitychange') ?? 0) - documentAdds, 1);
    assert.equal((media.additions.get('change') ?? 0) - mediaAdds, 1);
    observer.emit(firstElement, true);
    observer.emit(secondElement, true);
    fakeDocument.hidden = true;
    fakeDocument.dispatchEvent(new Event('visibilitychange'));
    assert.equal(first.at(-1), false);
    assert.equal(second.at(-1), false);

    setMotionPreference('still');
    fakeDocument.hidden = false;
    fakeDocument.dispatchEvent(new Event('visibilitychange'));
    media.change(false);
    assert.equal(first.at(-1), false);
    assert.equal(second.at(-1), false);

    setMotionPreference('system');
    observer.emit(firstElement, true);
    observer.emit(secondElement, true);
    assert.equal(first.at(-1), true);
    assert.equal(second.at(-1), true);
    media.change(true);
    assert.equal(first.at(-1), false);
    assert.equal(second.at(-1), false);
    media.change(false);
    assert.equal(first.at(-1), true);
    assert.equal(second.at(-1), true);

    firstCleanup();
    assert.equal(observer.disconnected, false);
  } finally {
    firstCleanup();
    secondCleanup();
    fakeDocument.hidden = false;
    setMotionPreference('system');
    media.change(false);
  }
  assert.equal(observer.disconnectCalls, 1);
  assert.equal((fakeDocument.removals.get('visibilitychange') ?? 0) - documentRemoves, 1);
  assert.equal((media.removals.get('change') ?? 0) - mediaRemoves, 1);
  const firstCount = first.length;
  const secondCount = second.length;
  fakeDocument.hidden = true;
  fakeDocument.dispatchEvent(new Event('visibilitychange'));
  media.change(true);
  observer.emit(firstElement, false);
  observer.emit(secondElement, false);
  assert.equal(first.length, firstCount);
  assert.equal(second.length, secondCount);
});

test('repeated subscriptions and cleanup do not leak callbacks or duplicate observation', () => {
  fakeDocument.hidden = false;
  media.change(false);
  setMotionPreference('system');
  const element = {} as Element;
  const states = Array.from({ length: 6 }, () => [] as boolean[]);
  const cleanups = states.map((events) => observeIdleVisibility(element, (allowed) => events.push(allowed)));
  const observer = FakeIntersectionObserver.instance;

  try {
    assert.equal(observer.observeCalls.filter((observed) => observed === element).length, 1);
    observer.emit(element, true);
    assert.ok(states.every((events) => events.at(-1) === true));
    for (const cleanup of cleanups.slice(0, -1)) cleanup();
    assert.equal(observer.observed.has(element), true);
    observer.emit(element, false);
    assert.ok(states.slice(0, -1).every((events) => events.at(-1) === false));
    assert.deepEqual(states.at(-1), [false, true, false]);
    const lastCleanup = cleanups.at(-1)!;
    lastCleanup();
    lastCleanup();
    observer.emit(element, true);
    assert.equal(observer.unobserveCalls.filter((observed) => observed === element).length, 1);
    assert.equal(observer.disconnectCalls, 1);
    assert.equal(states.some((events) => events.at(-1) === true && events.length > 2), false);
  } finally {
    for (const cleanup of cleanups) cleanup();
    fakeDocument.hidden = false;
    setMotionPreference('system');
    media.change(false);
  }
});
