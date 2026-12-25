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
  /** Overall speed in lessons, slower to leave time between letters. */
  lessonWpm: 8,
  /** Pitch of the tone, in Hz. */
  pitch: 650,
  /** Vibrate along with the sound. */
  buzz: false,
});

export interface CharRecord {
  seen: number;
  /** Recent accuracy, 0 to 1. */
  score: number;
}

export const progress = createStore('morse-in-code:progress', {
  finished: [] as number[],
  chars: {} as Record<string, CharRecord>,
});

export const recordAnswer = (char: string, right: boolean) => {
  const { chars } = progress.get();
  const { seen, score } = chars[char] ?? { seen: 0, score: 0.3 };
  progress.set({
    chars: {
      ...chars,
      [char]: { seen: seen + 1, score: score * 0.7 + (right ? 0.3 : 0) },
    },
  });
};

export const finishLesson = (index: number) => {
  const { finished } = progress.get();
  if (!finished.includes(index)) {
    progress.set({ finished: [...finished, index] });
  }
};
