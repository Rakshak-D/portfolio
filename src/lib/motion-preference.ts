export type MotionMode = 'motion' | 'still';
export type MotionPreference = Readonly<{
  mode: MotionMode;
  source: 'system' | 'user';
}>;
export type MotionChoice = MotionMode | 'system';

const storageKey = 'portfolio-motion-mode';
const listeners = new Set<(preference: MotionPreference) => void>();
let initialized = false;
let explicitMode: MotionMode | null = null;
let reducedMotionQuery: MediaQueryList | null = null;
let mediaChangeListener: (() => void) | null = null;

function inBrowser(): boolean {
  return typeof window !== 'undefined';
}

function initializePreference(): void {
  if (!inBrowser() || initialized) return;

  initialized = true;
  try {
    const stored = window.localStorage.getItem(storageKey);
    explicitMode = stored === 'motion' || stored === 'still' ? stored : null;
  } catch {
    explicitMode = null;
  }

  try {
    reducedMotionQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  } catch {
    reducedMotionQuery = null;
  }
}

function currentPreference(): MotionPreference {
  if (!inBrowser()) return { mode: 'still', source: 'system' };
  initializePreference();

  if (explicitMode) return { mode: explicitMode, source: 'user' };
  return { mode: reducedMotionQuery?.matches ? 'still' : 'motion', source: 'system' };
}

function emitPreference(): void {
  const preference = currentPreference();
  for (const listener of listeners) listener(preference);
}

function attachSystemListener(): void {
  if (!listeners.size || mediaChangeListener || !reducedMotionQuery) return;
  mediaChangeListener = () => {
    if (!explicitMode) emitPreference();
  };
  reducedMotionQuery.addEventListener('change', mediaChangeListener);
}

function detachSystemListener(): void {
  if (!mediaChangeListener || !reducedMotionQuery) return;
  reducedMotionQuery.removeEventListener('change', mediaChangeListener);
  mediaChangeListener = null;
}

export function getMotionPreference(): MotionPreference {
  return currentPreference();
}

export function setMotionPreference(choice: MotionChoice): MotionPreference {
  if (!inBrowser()) return currentPreference();
  initializePreference();
  explicitMode = choice === 'system' ? null : choice;

  try {
    if (explicitMode) window.localStorage.setItem(storageKey, explicitMode);
    else window.localStorage.removeItem(storageKey);
  } catch {
    // Keep the explicit selection in memory when browser storage is unavailable.
  }

  emitPreference();
  return currentPreference();
}

export function subscribeMotionPreference(listener: (preference: MotionPreference) => void): () => void {
  if (!inBrowser()) return () => undefined;
  initializePreference();
  listeners.add(listener);
  attachSystemListener();

  return () => {
    listeners.delete(listener);
    if (!listeners.size) detachSystemListener();
  };
}

export function getReducedMotionQuery(): MediaQueryList | null {
  if (!inBrowser()) return null;
  initializePreference();
  return reducedMotionQuery;
}

export function prefersReducedMotion(): boolean {
  return getMotionPreference().mode === 'still';
}
