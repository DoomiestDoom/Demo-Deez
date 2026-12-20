import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { readPreference, writePreference } from './engine/preferences';
import { tourCollection, TourQueues, type TourCollection } from './engine/tourCollections';
import type { TourQueue } from './engine/tourQueue';

export const delays = [0, 1, 5, 15] as const;
type Preferences = { delay: (typeof delays)[number]; details: boolean; collection?: TourCollection };

function readPreferences(): Preferences {
  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 5;
  try {
    const saved = JSON.parse(readPreference('screensaver') ?? 'null');
    return {
      delay: delays.includes(saved?.delay) ? saved.delay : delay,
      details: saved?.details !== false,
      collection: saved?.collection,
    };
  } catch {
    return { delay, details: true };
  }
}

/** Independent of the short timeout that hides the HUD. */
export function useScreensaver(blocked: boolean, step: (direction: -1 | 1) => void, favorites: ReadonlySet<string>) {
  const [queues] = useState(() => new TourQueues());
  const [queue, setQueue] = useState<TourQueue>();
  const active = !!queue;
  const [settings, setSettings] = useState(readPreferences);
  const collection = tourCollection(settings.collection, favorites);
  const update = (patch: Partial<Preferences>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    writePreference('screensaver', JSON.stringify(next));
  };
  // A gesture can span a menu closing or a tap dismissing the tour.
  const gesture = useRef({
    pointers: new Set<number>(),
    suppressClick: false,
    wakeWheel: -Infinity,
    wakeKey: '',
    mouse: null as { x: number; y: number } | null,
  });
  const returnTo = useRef<HTMLElement | null>(null);
  const start = useCallback(() => {
    if (gesture.current.pointers.size) return;
    const el = document.activeElement;
    returnTo.current = el instanceof HTMLElement && el !== document.body ? el : null;
    // Snapshot the destinations for this run. Edits in a second tab take
    // effect on the next start without interrupting the current flyby.
    setQueue(queues.get(collection, favorites));
  }, [queues, collection, favorites]);
  const stop = useCallback(() => setQueue(undefined), []);
  const pressed = useCallback(() => gesture.current.pointers.size > 0, []);

  useLayoutEffect(() => {
    if (!active && returnTo.current) {
      const target = returnTo.current;
      returnTo.current = null;
      if (document.activeElement === document.body) {
        const fallback = document.querySelector<HTMLElement>('button[aria-label="Settings"]');
        (target.isConnected ? target : fallback)?.focus({ preventScroll: true });
      }
    }

    const state = gesture.current;
    let press: { x: number; y: number; dragged: boolean } | undefined;
    let timer: number;
    const schedule = () => {
      clearTimeout(timer);
      if (blocked || active || !settings.delay || document.hidden || state.pointers.size) return;
      timer = window.setTimeout(() => {
        if (
          document.hidden ||
          document.activeElement?.matches(':focus-visible, input, select, textarea, [contenteditable]')
        )
          return;
        start();
      }, settings.delay * 60_000);
    };
    const reset = () => {
      state.pointers.clear();
      press = undefined;
      state.suppressClick = false;
      state.wakeKey = '';
      schedule();
    };

    // Consume the whole waking gesture, including any synthetic click,
    // repeated keystrokes and momentum from a trackpad scroll.
    const block = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const consume = (event: Event) => {
      block(event);
      if (!active || (event instanceof KeyboardEvent && event.repeat)) return;
      if (event.type !== 'keydown') returnTo.current = null;
      stop();
    };
    const nameButton = (event: Event) =>
      active && event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>('.tour-explore')
        : null;
    // A swipe can begin on the name or the background. Decide on release,
    // since Chrome can omit a tap's click or issue one after a drag.
    const release = (event: PointerEvent) => {
      state.suppressClick = true;
      if (!press || event.type === 'pointercancel') return;
      const dx = event.clientX - press.x;
      const dy = event.clientY - press.y;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        step(dx < 0 ? 1 : -1);
      } else if (!press.dragged && Math.hypot(dx, dy) <= 12) {
        const button = nameButton(event);
        if (button) {
          block(event);
          button.click();
        } else consume(event);
      }
    };
    const pointer = (event: PointerEvent) => {
      if (event.type === 'pointerdown') {
        if (!state.pointers.size) state.suppressClick = false;
        state.pointers.add(event.pointerId);
        if (active) {
          press =
            state.pointers.size === 1 && event.button === 0
              ? { x: event.clientX, y: event.clientY, dragged: false }
              : undefined;
          // Touch and pen capture implicitly. Keep a mouse drag on its original target too.
          if (event.pointerType === 'mouse' && event.isTrusted && event.target instanceof Element)
            event.target.setPointerCapture(event.pointerId);
        }
      } else {
        state.pointers.delete(event.pointerId);
        if (active) release(event);
        press = undefined;
      }
      schedule();
    };
    const move = (event: PointerEvent) => {
      if (active && state.pointers.size) {
        if (
          press &&
          state.pointers.has(event.pointerId) &&
          Math.hypot(event.clientX - press.x, event.clientY - press.y) > 12
        )
          press.dragged = true;
        return;
      }
      if (event.pointerType !== 'mouse') return;
      const { x, y } = event;
      if (active && state.mouse && Math.hypot(x - state.mouse.x, y - state.mouse.y) < 5) return;
      state.mouse = { x, y };
      // With captions on, allow the pointer to travel to the name.
      if (active && !settings.details) consume(event);
      schedule();
    };
    const click = (event: MouseEvent) => {
      if (state.suppressClick && (event.detail || event.type === 'contextmenu')) {
        block(event);
        return;
      }
      if (event.type === 'click' && nameButton(event)) {
        returnTo.current = null;
        return;
      }
      if (active) consume(event);
      schedule();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'F11') return;
      if (active && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        block(event);
        if (!event.repeat && !state.pointers.size) step(event.key === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (active && settings.details) {
        if (event.key === 'Tab') return;
        if (event.key === 'Enter' || (event.key === ' ' && nameButton(event))) {
          block(event);
          if (!event.repeat)
            document.querySelector<HTMLButtonElement>('.tour-info:not([inert]) .tour-explore')?.click();
          return;
        }
      }
      if (!event.repeat) state.wakeKey = active ? event.key : '';
      if (active || (event.repeat && event.key === state.wakeKey)) consume(event);
      schedule();
    };
    const wheel = (event: WheelEvent) => {
      if (active || event.timeStamp - state.wakeWheel < 180) {
        state.wakeWheel = event.timeStamp;
        consume(event);
      }
      schedule();
    };
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    window.addEventListener('pointerdown', pointer, options);
    window.addEventListener('pointerup', pointer, options);
    window.addEventListener('pointercancel', pointer, options);
    window.addEventListener('pointermove', move, options);
    window.addEventListener('click', click, options);
    window.addEventListener('contextmenu', click, options);
    window.addEventListener('keydown', key, options);
    window.addEventListener('wheel', wheel, { ...options, passive: false });
    window.addEventListener('focusin', schedule, options);
    window.addEventListener('focusout', schedule, options);
    window.addEventListener('blur', reset, { signal: controller.signal });
    document.addEventListener('visibilitychange', reset, options);
    schedule();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, blocked, settings.delay, settings.details, start, step, stop]);

  return { ...settings, collection, favorites, update, active, queue, start, stop, pressed };
}
