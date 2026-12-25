'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { openTone } from '@/lib/audio';
import type { Segment } from '@/lib/decoder';
import { tape } from '@/lib/tape';

/** A learner's dot, until their own rhythm shows: about 8 wpm. */
export const HAND_UNIT = 150;

/**
 * A straight key. Collects how long it was held and released, and says how
 * long it has been quiet so that callers can tell when a letter is over.
 */
export const useKey = (pitch: number, volume?: number) => {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [held, setHeld] = useState(false);
  const [quiet, setQuiet] = useState(0);
  const closeTone = useRef<() => void>(undefined);
  const since = useRef(0);

  const down = useCallback(() => {
    if (closeTone.current) return;
    const now = performance.now();
    const gap = now - since.current;
    closeTone.current = openTone(pitch, volume);
    tape.down(HAND_UNIT);
    setSegments((all) => (all.length ? [...all, { on: false, ms: gap }] : all));
    since.current = now;
    setQuiet(0);
    setHeld(true);
  }, [pitch, volume]);

  const up = useCallback(() => {
    if (!closeTone.current) return;
    closeTone.current();
    closeTone.current = undefined;
    tape.up();
    const now = performance.now();
    const ms = now - since.current;
    setSegments((all) => [...all, { on: true, ms }]);
    since.current = now;
    setHeld(false);
  }, []);

  const clear = useCallback(() => {
    setSegments([]);
    setQuiet(0);
  }, []);

  useEffect(() => up, [up]);

  const waiting = segments.length > 0 && !held;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      const ms = performance.now() - since.current;
      setQuiet(ms);
      if (ms > 4000) clearInterval(timer);
    }, 80);
    return () => clearInterval(timer);
  }, [waiting, segments]);

  return { segments, held, quiet, down, up, clear };
};

export type StraightKey = ReturnType<typeof useKey>;
