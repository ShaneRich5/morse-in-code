import { Marks } from '@/components/marks';
import type { Sounding } from '@/hooks/use-player';
import { patternFor, textToMorse, toSendable } from '@/lib/morse';
import { cn } from '@/lib/utils';

interface MorseTextProps {
  text: string;
  sounding?: Sounding;
}

/** A sentence in dots and dashes, each letter named underneath its code. */
export const MorseText = ({ text, sounding }: MorseTextProps) => {
  const sendable = toSendable(text);
  const size =
    sendable.length <= 12
      ? '[--dot:9px] md:[--dot:12px]'
      : sendable.length <= 45
        ? '[--dot:6px] md:[--dot:10px]'
        : sendable.length <= 110
          ? '[--dot:5px] md:[--dot:7px]'
          : '[--dot:4px] md:[--dot:5px]';

  // Letters keep their place in the whole sentence, to match what's playing.
  const words: { char: string; index: number }[][] = [[]];
  sendable.split('').forEach((char, index) => {
    if (char === ' ') words.push([]);
    else words[words.length - 1].push({ char, index });
  });

  return (
    <>
      <p className="sr-only">{textToMorse(text)}</p>
      <div
        aria-hidden="true"
        className={cn(
          'flex flex-wrap gap-x-[calc(var(--dot)*6)] gap-y-[max(0.75rem,calc(var(--dot)*2.5))]',
          size,
        )}
      >
        {words.map((letters, i) => (
          <span
            key={i}
            className="flex flex-wrap gap-x-[calc(var(--dot)*3)] gap-y-2"
          >
            {letters.map(({ char, index }) => {
              const active = sounding?.charIndex === index;
              return (
                <span
                  key={index}
                  className={cn('block', active && 'text-primary')}
                >
                  <Marks
                    pattern={patternFor(char) ?? ''}
                    size="var(--dot)"
                    active={active ? sounding.mark : undefined}
                  />
                  <span
                    className={cn(
                      'block text-[clamp(0.875rem,calc(var(--dot)*2),1.375rem)] font-bold leading-snug',
                      !active && 'text-muted',
                    )}
                  >
                    {char}
                  </span>
                </span>
              );
            })}
          </span>
        ))}
      </div>
    </>
  );
};
