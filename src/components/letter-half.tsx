'use client';

import { Marks } from '@/components/marks';
import { patternFor, spoken } from '@/lib/morse';
import { cn } from '@/lib/utils';

interface LetterHalfProps {
  char: string;
  side: 'yellow' | 'blue';
  active?: number;
  onPlay: () => void;
  /** Has the screen to itself, so fill it. */
  alone?: boolean;
  className?: string;
}

/** Half of the flag: one letter, its code to scale, and its sound on tap. */
export const LetterHalf = ({
  char,
  side,
  active,
  onPlay,
  alone,
  className,
}: LetterHalfProps) => {
  const pattern = patternFor(char) ?? '';
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`${char}, ${spoken(pattern)}. Play it`}
      className={cn(
        side === 'yellow' ? 'field-yellow' : 'field-blue',
        'flex flex-col items-center justify-center gap-6 px-3 focus-visible:-outline-offset-8',
        className,
      )}
    >
      <span
        className={cn(
          alone
            ? 'text-[clamp(10rem,56vmin,24rem)]'
            : 'text-[clamp(7.5rem,30vmin,15rem)]',
          // After the size, which would otherwise reset it.
          'font-extrabold leading-[0.8]',
        )}
      >
        {char}
      </span>
      <Marks
        pattern={pattern}
        size={alone ? 18 : pattern.length > 4 ? 10 : 14}
        active={active}
      />
      <span className="text-lg">{spoken(pattern)}</span>
    </button>
  );
};
