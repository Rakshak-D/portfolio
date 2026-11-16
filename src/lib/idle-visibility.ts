import { getMotionPreference, subscribeMotionPreference } from './motion-preference.ts';

type IdleVisibilityListener = (allowed: boolean) => void;
type Subscription = {
  listener: IdleVisibilityListener;
  active: boolean;
};
type Observation = {
  element: Element;
  subscriptions: Set<Subscription>;
  inView: boolean;
  allowed: boolean | null;
};

const observations = new Map<Element, Observation>();
let intersectionObserver: IntersectionObserver | null = null;
let visibilityDocument: Document | null = null;
let motionUnsubscribe: (() => void) | null = null;
let visibilityListener: (() => void) | null = null;

function updateObservation(observation: Observation): void {
  const nextAllowed = Boolean(
    intersectionObserver
    && observation.inView
    && visibilityDocument
    && !visibilityDocument.hidden
    && getMotionPreference().mode === 'motion',
  );
  if (observation.allowed === nextAllowed) return;
  observation.allowed = nextAllowed;
  for (const subscription of [...observation.subscriptions]) {
    if (subscription.active) subscription.listener(nextAllowed);
  }
}

function refreshObservations(): void {
  for (const observation of observations.values()) updateObservation(observation);
}

function startController(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  visibilityDocument = document;
  try {
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const observation = observations.get(entry.target);
          if (!observation) continue;
          observation.inView = entry.isIntersecting;
          updateObservation(observation);
        }
      });
    }
  } catch {
    intersectionObserver = null;
  }

  if (!intersectionObserver) return;

  visibilityListener = refreshObservations;
  visibilityDocument.addEventListener('visibilitychange', visibilityListener);
  motionUnsubscribe = subscribeMotionPreference(refreshObservations);
}

function stopController(): void {
  intersectionObserver?.disconnect();
  intersectionObserver = null;
  if (visibilityDocument && visibilityListener) {
    visibilityDocument.removeEventListener('visibilitychange', visibilityListener);
  }
  visibilityListener = null;
  visibilityDocument = null;
  motionUnsubscribe?.();
  motionUnsubscribe = null;
}

/**
 * Reports whether idle animation is currently permitted for an observed element.
 * Missing browser APIs fail closed, so callers can keep the static composition.
 */
export function observeIdleVisibility(element: Element, listener: IdleVisibilityListener): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => undefined;

  let observation = observations.get(element);
  if (!observation) {
    observation = { element, subscriptions: new Set(), inView: false, allowed: null };
    observations.set(element, observation);
    if (observations.size === 1) startController();
    intersectionObserver?.observe(element);
  }

  const subscription: Subscription = { listener, active: true };
  observation.subscriptions.add(subscription);
  if (observation.allowed === null) updateObservation(observation);
  else subscription.listener(observation.allowed);

  return () => {
    if (!subscription.active) return;
    subscription.active = false;
    observation!.subscriptions.delete(subscription);

    try {
      if (observation!.allowed) listener(false);
    } finally {
      if (!observation!.subscriptions.size) {
        observations.delete(element);
        intersectionObserver?.unobserve(element);
        if (!observations.size) stopController();
      }
    }
  };
}
