'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LetterHalf } from '@/components/letter-half';
import { Marks } from '@/components/marks';
import { buttonVariants } from '@/components/ui/button';
import { usePlayer } from '@/hooks/use-player';
import { wakeAudio } from '@/lib/audio';
import { LESSONS } from '@/lib/lessons';
import { patternFor } from '@/lib/morse';
import { progress } from '@/lib/store';
import { cn } from '@/lib/utils';

/** Digits and punctuation have longer codes, which need drawing smaller. */
const isLetter = (char: string) => /[A-Z]/.test(char);

export const Learn = () => {
  const { finished } = progress.use();
  const { teach, sounding } = usePlayer();
  const [tapped, setTapped] = useState('');

  const upNext = LESSONS.findIndex((_, i) => !finished.includes(i));
  const index = upNext < 0 ? 0 : upNext;
  const { chars, fact } = LESSONS[index];
  const started = finished.length > 0;

  return (
    <>
      <div className="wrap pb-5 pt-6">
        <h1>
          {upNext < 0
            ? 'You’ve met every character'
            : started
              ? `Next: ${chars[0]} and ${chars[1]}`
              : 'Learn to read Morse code by ear'}
        </h1>
        <p className="mt-2 max-w-[60ch] text-muted">
          {upNext < 0
            ? 'Keep them fresh in Practice, or go back over any lesson below.'
            : started
              ? `You can read ${finished.length * 2} of ${LESSONS.length * 2} characters so far.`
              : 'Tap a letter to hear it.'}
        </p>
      </div>

      <div
        data-tour="letters"
        className="grid h-[min(38vh,26rem)] min-h-60 grid-cols-2 md:h-[min(46vh,26rem)]"
      >
        {chars.map((char, i) => (
          <LetterHalf
            key={char}
            char={char}
            side={i ? 'blue' : 'yellow'}
            active={tapped === char ? sounding?.mark : undefined}
            onPlay={() => {
              setTapped(char);
              void teach(char);
            }}
          />
        ))}
      </div>

      <div className="wrap flex flex-col-reverse gap-5 py-6 md:flex-row md:items-center md:justify-between">
        <p className="max-w-[52ch] text-lg">{fact}</p>
        <Link
          href={`/learn/${index + 1}`}
          data-tour="start-lesson"
          onClick={wakeAudio}
          className={cn(buttonVariants(), 'min-h-14 shrink-0 px-8 text-lg')}
        >
          Start lesson {index + 1}
        </Link>
      </div>

      <section className="wrap pb-12 pt-6">
        <h2>All lessons</h2>
        <ol className="mt-4 grid grid-cols-2 gap-px border-2 border-foreground bg-foreground sm:grid-cols-4 lg:grid-cols-5">
          {LESSONS.map((lesson, i) => {
            const done = finished.includes(i);
            return (
              <li key={i} className="flex">
                <Link
                  href={`/learn/${i + 1}`}
                  onClick={wakeAudio}
                  className={cn(
                    'w-full px-3 py-3 text-left focus-visible:relative focus-visible:-outline-offset-4',
                    done
                      ? 'field-yellow hover:brightness-95'
                      : 'bg-background hover:underline',
                  )}
                >
                  <span className="text-[15px] text-muted">
                    Lesson {i + 1}
                    {done && ', done'}
                  </span>
                  <span className="mt-1 grid grid-cols-2 gap-2">
                    {lesson.chars.map((char) => (
                      <span key={char}>
                        <span className="block text-3xl font-bold leading-tight">
                          {char}
                        </span>
                        <Marks
                          pattern={patternFor(char) ?? ''}
                          size={isLetter(char) ? 4 : 3}
                        />
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-muted">Already know some? Start anywhere.</p>
      </section>
    </>
  );
};
