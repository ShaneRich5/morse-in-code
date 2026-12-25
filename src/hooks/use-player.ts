'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { play as start, type Playback, type PlayOptions } from '@/lib/audio';
import { timelineFor, type Timeline } from '@/lib/morse';
import { settings } from '@/lib/store';

export interface Sounding {
  charIndex: number;
  /** Position of the mark within its letter. */
  mark: number;
}

/** Plays Morse and says which letter and mark is sounding. */
export const usePlayer = () => {
  const [sounding, setSounding] = useState<Sounding>();
  const [playing, setPlaying] = useState(false);
  const playback = useRef<Playback>(undefined);

  const stop = useCallback(() => playback.current?.stop(), []);
  useEffect(() => stop, [stop]);

  const play = useCallback(
    async (timeline: Timeline, options: PlayOptions): Promise<boolean> => {
      const mine = start(timeline, {
        ...options,
        onMark: (on, mark, index) => {
          options.onMark?.(on, mark, index);
          const first = timeline.marks.findIndex(
            ({ charIndex }) => charIndex === mark.charIndex,
          );
          setSounding(
            on ? { charIndex: mark.charIndex, mark: index - first } : undefined,
          );
        },
      });
      playback.current = mine;
      setPlaying(true);
      const completed = await mine.done;
      if (playback.current === mine) setPlaying(false);
      return completed;
    },
    [],
  );

  /** Plays text the way the settings say to. */
  const say = useCallback(
    (text: string) => {
      const { wpm, pitch } = settings.get();
      return play(timelineFor(text, { wpm }), { pitch });
    },
    [play],
  );

  return { play, say, stop, playing, sounding };
};
