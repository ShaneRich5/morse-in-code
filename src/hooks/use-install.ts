'use client';

import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

/** Chrome and Edge hand the page their install prompt, to show when it likes. */
let offer: InstallEvent | undefined;
const listeners = new Set<() => void>();
const set = (next?: InstallEvent) => {
  offer = next;
  listeners.forEach((listener) => listener());
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    set(event as InstallEvent);
  });
  window.addEventListener('appinstalled', () => set());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** A function that offers to install the app, or undefined if it can't be. */
export const useInstall = () => {
  const event = useSyncExternalStore(
    subscribe,
    () => offer,
    () => undefined,
  );
  return event && (() => void event.prompt().finally(() => set()));
};
