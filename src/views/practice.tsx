'use client';

import { useMemo, useState } from 'react';
import { Question, type QuestionKind } from '@/components/question';
import { Choices } from '@/components/ui/choices';
import { useInBrowser } from '@/hooks/use-browser';
import {
  charsThrough,
  LESSONS,
  pick,
  pickWeak,
  wordsFrom,
} from '@/lib/lessons';
import { createStore, progress } from '@/lib/store';

const KINDS: { value: QuestionKind; label: string }[] = [
  { value: 'listen', label: 'Listen' },
  { value: 'read', label: 'Read' },
  { value: 'watch', label: 'Watch' },
  { value: 'send', label: 'Send' },
];

const choices = createStore('morse-in-code:practice', {
  kind: 'listen' as QuestionKind,
  size: 'letters' as 'letters' | 'words',
  /** Undefined follows the lessons as they are finished. */
  through: undefined as number | undefined,
});

export const Practice = () => {
  const { finished } = progress.use();
  const { kind, size, through } = choices.use();
  const inBrowser = useInBrowser();

  // Two lessons at least, so there's something to tell apart.
  const reached = Math.max(1, ...finished);
  const upTo = Math.min(LESSONS.length - 1, through ?? reached);

  return (
    <div className="wrap pb-12 pt-6">
      <h1>Practice</h1>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Choices
          tour="modes"
          legend="How to practice"
          hideLegend
          options={KINDS}
          value={kind}
          onChange={(value) => choices.set({ kind: value })}
        />
        <div data-tour="range" className="grid grid-cols-[1fr_1.2fr] gap-3">
          <Choices
            legend="Length"
            hideLegend
            options={[
              { value: 'letters', label: 'Letters' },
              { value: 'words', label: 'Words' },
            ]}
            value={size}
            onChange={(value) => choices.set({ size: value })}
          />
          <label className="flex border-2 border-foreground has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-4">
            <span className="sr-only">Characters to practice</span>
            <select
              className="min-h-11 w-full bg-background px-2 text-base font-bold focus-visible:outline-none"
              value={upTo}
              onChange={(event) =>
                choices.set({ through: Number(event.target.value) })
              }
            >
              {LESSONS.map(({ chars: pair }, i) =>
                i ? (
                  <option key={i} value={i}>
                    {`Up to ${pair.join(' and ')}`}
                  </option>
                ) : null,
              )}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-8 min-h-96">
        {inBrowser && (
          <Drill
            key={`${kind}-${size}-${upTo}`}
            kind={kind}
            size={size}
            upTo={upTo}
          />
        )}
      </div>
    </div>
  );
};

interface DrillProps {
  kind: QuestionKind;
  size: 'letters' | 'words';
  upTo: number;
}

/** One question after another, leaning on whatever is still shaky. */
const Drill = ({ kind, size, upTo }: DrillProps) => {
  const chars = useMemo(() => charsThrough(upTo), [upTo]);
  const sorted = useMemo(() => [...chars].sort(), [chars]);

  const choose = (last?: string) => {
    if (size === 'words') {
      return pick(wordsFrom(chars, 6).filter((word) => word !== last));
    }
    const scores = progress.get().chars;
    return pickWeak(chars, (char) => scores[char]?.score ?? 0.3, last);
  };
  const [round, setRound] = useState(() => ({
    text: choose(),
    right: 0,
    total: 0,
  }));

  return (
    <>
      <Question
        key={round.total}
        kind={kind}
        text={round.text}
        chars={sorted}
        onDone={(right) =>
          setRound({
            text: choose(round.text),
            right: round.right + Number(right),
            total: round.total + 1,
          })
        }
      />
      {round.total > 0 && (
        <p className="mt-4 text-lg font-bold tabular-nums">
          {round.right} of {round.total} right
        </p>
      )}
    </>
  );
};
