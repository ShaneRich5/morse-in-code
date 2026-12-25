import { useSyncExternalStore } from 'react';

/** A small shared value that survives a reload where the browser allows it. */
export const createStore = <T extends object>(key: string, initial: T) => {
  let value = initial;
  if (typeof window !== 'undefined') {
    try {
      value = { ...initial, ...JSON.parse(localStorage.getItem(key) ?? '{}') };
    } catch {
      // Storage is blocked or damaged: start fresh.
    }
  }
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const get = () => value;
  const set = (change: Partial<T>) => {
    value = { ...value, ...change };
    listeners.forEach((listener) => listener());
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Still works for this visit.
    }
  };
  // The exported HTML is built without anyone's saved values, so the first
  // render has to match that before the saved ones take over.
  const use = () => useSyncExternalStore(subscribe, get, () => initial);
  return { get, set, use };
};

export const settings = createStore('morse-in-code:settings', {
  /** Speed of each letter, in words a minute. */
  wpm: 15,
  /** Pitch of the tone, in Hz. */
  pitch: 650,
});
