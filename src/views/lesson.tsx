'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LetterHalf } from '@/components/letter-half';
import { Question, type QuestionKind } from '@/components/question';
import { Button, buttonVariants } from '@/components/ui/button';
import { usePlayer } from '@/hooks/use-player';
import { audioIsAwake, wakeAudio } from '@/lib/audio';
import {
  charsThrough,
  LESSONS,
  pickWeak,
  shuffle,
  wordsFrom,
} from '@/lib/lessons';
import { finishLesson, progress } from '@/lib/store';
import { cn, listOf } from '@/lib/utils';

interface Ask {
  id: number;
  kind: QuestionKind;
  text: string;
}

/** New letters by ear, eye and hand, mixed with older ones that need work. */
const planQuestions = (index: number): Ask[] => {
  const [first, second] = LESSONS[index].chars;
  const known = charsThrough(index);
  const older = known.slice(0, -2);
  const scores = progress.get().chars;
  const old = () => pickWeak(older, (char) => scores[char]?.score ?? 0.3);

  const mixed: Omit<Ask, 'id'>[] = shuffle(
    [first, second].flatMap((text) => [
      { kind: 'listen' as const, text },
      { kind: 'listen' as const, text },
      { kind: 'read' as const, text },
    ]),
  );
  const sending = shuffle([first, second]).map((text) => ({
    kind: 'send' as const,
    text,
  }));
  const review = older.length
    ? shuffle([
        ...[first, second, old(), old(), old()].map((text) => ({
          kind: 'listen' as const,
          text,
        })),
        { kind: 'read' as const, text: old() },
      ])
    : shuffle([first, second, first, second]).map((text) => ({
        kind: 'listen' as const,
        text,
      }));
  const words = shuffle(
    wordsFrom(known, index < 4 ? 4 : 5).filter(
      (word) => word.includes(first) || word.includes(second),
    ),
  )
    .slice(0, index ? 3 : 0)
    .map((text) => ({ kind: 'listen' as const, text }));

  return [...mixed, ...sending, ...review, ...words].map((ask, id) => ({
    ...ask,
    id,
  }));
};

export const Lesson = ({ index }: { index: number }) => {
  const { chars, fact } = LESSONS[index];
  const [stage, setStage] = useState<0 | 1 | 'quiz' | 'done'>(0);

  return (
    <div className="flex flex-1 flex-col">
      <div className="wrap flex items-center justify-between gap-4 pt-4">
        <h1 className="!text-xl">
          Lesson {index + 1}: {chars[0]} and {chars[1]}
        </h1>
        <Link
          href="/learn"
          className={cn(buttonVariants({ variant: 'ghost' }), '-mr-4')}
        >
          All lessons
        </Link>
      </div>

      {(stage === 0 || stage === 1) && (
        <>
          <Progress value={0} total={1} />
          <Meet
            key={stage}
            char={chars[stage]}
            side={stage ? 'blue' : 'yellow'}
            onNext={() => {
              wakeAudio();
              setStage(stage ? 'quiz' : 1);
            }}
          />
        </>
      )}
      {stage === 'quiz' && (
        <Quiz
          index={index}
          onDone={() => {
            finishLesson(index);
            setStage('done');
          }}
        />
      )}
      {stage === 'done' && (
        <>
          <Progress value={1} total={1} />
          <Done index={index} fact={fact} />
        </>
      )}
    </div>
  );
};

const Progress = ({ value, total }: { value: number; total: number }) => (
  <div
    className="mt-2 h-1.5 bg-foreground/15"
    role="progressbar"
    aria-label="Lesson progress"
    aria-valuemin={0}
    aria-valuemax={total}
    aria-valuenow={value}
  >
    <div
      className="h-full bg-foreground transition-[width] duration-300"
      style={{ width: `${(100 * value) / total}%` }}
    />
  </div>
);

const Quiz = ({ index, onDone }: { index: number; onDone: () => void }) => {
  const choices = useMemo(() => [...charsThrough(index)].sort(), [index]);
  const [queue, setQueue] = useState<Ask[]>(() => planQuestions(index));
  const [asked, setAsked] = useState(0);
  const [current, ...rest] = queue;

  const answered = (right: boolean) => {
    if (right && !rest.length) return onDone();
    // A miss comes back a few questions later, while it's still fresh.
    setQueue(
      right
        ? rest
        : [
            ...rest.slice(0, 2),
            { ...current, id: 1000 + asked },
            ...rest.slice(2),
          ],
    );
    setAsked(asked + 1);
  };

  return (
    <>
      <Progress value={asked} total={asked + queue.length} />
      <div className="wrap py-8">
        <Question
          key={current.id}
          kind={current.kind}
          text={current.text}
          chars={choices}
          hint
          onDone={answered}
        />
      </div>
    </>
  );
};

const Meet = ({
  char,
  side,
  onNext,
}: {
  char: string;
  side: 'yellow' | 'blue';
  onNext: () => void;
}) => {
  const { teach, sounding } = usePlayer();
  useEffect(() => {
    if (!audioIsAwake()) return;
    const timer = setTimeout(() => void teach(char), 400);
    return () => clearTimeout(timer);
  }, [char, teach]);

  return (
    <div
      className={cn(
        'flex flex-1 flex-col',
        side === 'yellow' ? 'field-yellow' : 'field-blue',
      )}
    >
      <LetterHalf
        char={char}
        side={side}
        active={sounding?.mark}
        onPlay={() => teach(char)}
        alone
        className="min-h-80 flex-1"
      />
      <div className="wrap flex flex-wrap gap-3 pb-8 pt-2 sm:justify-center">
        <Button
          variant="outline"
          className="min-h-14 flex-1 text-lg sm:flex-none sm:px-10"
          onClick={() => teach(char)}
        >
          Play again
        </Button>
        <Button
          className="min-h-14 flex-1 text-lg sm:flex-none sm:px-14"
          onClick={onNext}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

const Done = ({ index, fact }: { index: number; fact: string }) => {
  const known = charsThrough(index);
  const [words] = useState(() => {
    const fresh = LESSONS[index].chars;
    return shuffle(
      wordsFrom(known).filter(
        (word) => word.length > 2 && fresh.some((char) => word.includes(char)),
      ),
    ).slice(0, 3);
  });
  const more = index + 1 < LESSONS.length;

  return (
    <div className="field-yellow flex flex-1 flex-col justify-center py-12">
      <div className="wrap">
        <h2 className="!text-[2rem] sm:!text-[2.5rem]">
          You know {known.length} characters
        </h2>
        <p className="mt-3 max-w-[55ch] text-lg">
          {words.length > 1 ? `That’s enough to read ${listOf(words)}.` : fact}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          {more && (
            <Link
              href={`/learn/${index + 2}`}
              onClick={wakeAudio}
              className={cn(buttonVariants(), 'min-h-14 px-8 text-lg')}
            >
              Start lesson {index + 2}
            </Link>
          )}
          <Link
            href="/practice"
            onClick={wakeAudio}
            className={cn(
              buttonVariants({ variant: more ? 'outline' : 'default' }),
              'min-h-14 px-8 text-lg',
            )}
          >
            Practice these
          </Link>
        </div>
      </div>
    </div>
  );
};
