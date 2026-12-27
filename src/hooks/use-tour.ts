'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import type { Driver } from 'driver.js';
import { hasSeen, markSeen, STARTS_ITSELF, tourFor } from '@/lib/tours';

let touring = false;
const listeners = new Set<() => void>();
const setTouring = (value: boolean) => {
  touring = value;
  listeners.forEach((listener) => listener());
};

/** Whether a tour is showing, so that the page behind it can hold still. */
export const useTouring = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => touring,
    () => false,
  );

/** Most visits never need it, so it isn't part of the page's own scripts. */
const load = async () => {
  // A missing script normally reloads the page. This one can be done without.
  const page = document.documentElement;
  page.dataset.optional = '';
  try {
    return (await import('driver.js')).driver;
  } catch {
    return undefined;
  } finally {
    delete page.dataset.optional;
  }
};

/** Runs the tour for the current page, by itself the first time where set to. */
export const useTour = () => {
  const path = usePathname().replace(/(.)\/$/, '$1');
  const current = useRef<Driver>(undefined);

  const start = useCallback(
    async (stillWanted: () => boolean = () => true) => {
      const driver = await load();
      if (!driver || !stillWanted()) return;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const watcher = new ResizeObserver(() => current.current?.refresh());

      current.current?.destroy();
      current.current = driver({
        steps: tourFor(path),
        animate: !still,
        smoothScroll: !still,
        overlayColor: '#0a1a5c',
        overlayOpacity: 0.72,
        stagePadding: 6,
        stageRadius: 0,
        popoverClass: 'tour',
        showProgress: tourFor(path).length > 1,
        prevBtnText: 'Back',
        closeBtnLabel: 'Close the tour',
        // Typing in the highlighted field makes it grow.
        onHighlighted: (element) => {
          watcher.disconnect();
          if (element) watcher.observe(element);
        },
        onDestroyed: () => {
          watcher.disconnect();
          setTouring(false);
        },
      });
      markSeen(path);
      setTouring(true);
      current.current.drive();
    },
    [path],
  );

  useEffect(() => {
    const wait = STARTS_ITSELF[path];
    if (wait === undefined || hasSeen(path)) return;

    // Someone already using the page doesn't need showing around it.
    let wanted = true;
    const cancel = () => (wanted = false);
    const signs = ['pointerdown', 'keydown'] as const;
    signs.forEach((sign) => window.addEventListener(sign, cancel, true));

    const timer = setTimeout(() => {
      if (wanted && !document.hidden && markSeen(path))
        void start(() => wanted);
    }, wait);
    return () => {
      cancel();
      clearTimeout(timer);
      signs.forEach((sign) => window.removeEventListener(sign, cancel, true));
    };
  }, [path, start]);

  // Leaving the page ends its tour.
  useEffect(() => () => current.current?.destroy(), [path]);

  return start;
};
