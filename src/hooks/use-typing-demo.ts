'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const useReducedMotion = () =>
  useSyncExternalStore(
    (listener) => {
      const query = matchMedia(QUERY);
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => matchMedia(QUERY).matches,
    () => false,
  );

const START = 500;
const HOLD = 2600; // long enough to look across at the Morse
const ERASE = 16;
const BETWEEN = 450;
/** Uneven, because evenly spaced letters look like a machine typing. */
const keystroke = (char: string) =>
  60 + Math.random() * 70 + (char === ' ' ? 40 : 0);

/**
 * Types example phrases over and over while `running`. When it stops, the
 * phrase it was on is left complete, to stand as a placeholder.
 */
export const useTypingDemo = (phrases: string[], running: boolean) => {
  const reduced = useReducedMotion();
  const animate = running && !reduced;
  const [{ index, length }, setAt] = useState({ index: 0, length: 0 });
  const place = useRef({ index: 0, length: 0, erasing: false, next: false });

  useEffect(() => {
    if (!animate) return;
    const at = place.current;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      let wait: number;
      if (document.hidden) {
        wait = 600;
      } else if (at.erasing) {
        at.length = Math.max(0, at.length - 1);
        wait = ERASE;
        if (!at.length) {
          at.erasing = false;
          at.next = true;
          wait = BETWEEN;
        }
      } else {
        // Move on only now, so that interrupting the blank moment between two
        // phrases still offers the one that was just showing.
        if (at.next) at.index = (at.index + 1) % phrases.length;
        at.next = false;
        const phrase = phrases[at.index];
        at.length++;
        wait = keystroke(phrase[at.length - 1]);
        if (at.length >= phrase.length) {
          at.erasing = true;
          wait = HOLD;
        }
      }
      setAt({ index: at.index, length: at.length });
      timer = setTimeout(step, wait);
    };

    timer = setTimeout(step, START);
    return () => {
      clearTimeout(timer);
      // Pick up from the completed phrase, which is what was left showing.
      if (at.length || at.next) {
        at.length = phrases[at.index].length;
        at.erasing = true;
        at.next = false;
        setAt({ index: at.index, length: at.length });
      }
    };
  }, [animate, phrases]);

  const phrase = phrases[index];
  return { phrase, typed: animate ? phrase.slice(0, length) : phrase };
};
