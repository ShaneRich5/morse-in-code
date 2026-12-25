'use client';

import { useRef } from 'react';
import { Marks } from '@/components/marks';
import { useLetterMotion, useLetters } from '@/hooks/use-letter-motion';
import type { Sounding } from '@/hooks/use-player';
import { patternFor, textToMorse, toSendable } from '@/lib/morse';
import type { Letter } from '@/lib/letters';
import { cn } from '@/lib/utils';

interface MorseTextProps {
  text: string;
  /**
   * How many characters to show so far. The rest hold their place, so nothing
   * shifts as they appear. Leave out to show everything.
   */
  shown?: number;
  sounding?: Sounding;
}

const sizeFor = (length: number) =>
  length <= 12
    ? '[--dot:9px] md:[--dot:12px]'
    : length <= 45
      ? '[--dot:6px] md:[--dot:10px]'
      : length <= 110
        ? '[--dot:5px] md:[--dot:7px]'
        : '[--dot:4px] md:[--dot:5px]';

/** A sentence in dots and dashes, each letter named underneath its code. */
export const MorseText = ({ text, shown, sounding }: MorseTextProps) => {
  const container = useRef<HTMLDivElement>(null);
  const { letters, leaving } = useLetters(toSendable(text));
  const visible = shown ?? letters.length;
  const size = sizeFor(letters.length);
  useLetterMotion(container, [letters, leaving, visible, size]);

  // Letters keep their place in the whole sentence, to match what's playing.
  const words: { letter: Letter; index: number }[][] = [[]];
  letters.forEach((letter, index) => {
    if (letter.char === ' ') words.push([]);
    else words[words.length - 1].push({ letter, index });
  });

  return (
    <>
      <p className="sr-only">{textToMorse(text)}</p>
      <div
        ref={container}
        aria-hidden="true"
        className={cn(
          'relative flex flex-wrap gap-x-[calc(var(--dot)*6)] gap-y-[max(0.75rem,calc(var(--dot)*2.5))]',
          size,
        )}
      >
        {words
          .filter((word) => word.length > 0)
          .map((word) => (
            <span
              key={word[0].letter.id}
              className="flex flex-wrap gap-x-[calc(var(--dot)*3)] gap-y-2"
            >
              {word.map(({ letter, index }) => (
                <span
                  key={letter.id}
                  data-letter={letter.id}
                  data-hidden={index < visible ? undefined : ''}
                  className={cn(
                    'block origin-top-left transition-opacity duration-200',
                    index >= visible && 'opacity-0',
                    sounding?.charIndex === index && 'text-primary',
                  )}
                >
                  <Code
                    char={letter.char}
                    mark={
                      sounding?.charIndex === index ? sounding.mark : undefined
                    }
                  />
                </span>
              ))}
            </span>
          ))}
        {leaving.map(({ id, char }) => (
          <span
            key={id}
            data-leaving={id}
            className="pointer-events-none absolute opacity-0"
          >
            <Code char={char} />
          </span>
        ))}
      </div>
    </>
  );
};

const Code = ({ char, mark }: { char: string; mark?: number }) => (
  <>
    <Marks pattern={patternFor(char) ?? ''} size="var(--dot)" active={mark} />
    <span
      data-name=""
      className={cn(
        'block text-[clamp(0.875rem,calc(var(--dot)*2),1.375rem)] font-bold leading-snug',
        mark === undefined && 'text-muted',
      )}
    >
      {char}
    </span>
  </>
);
