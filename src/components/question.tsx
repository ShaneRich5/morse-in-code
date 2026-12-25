'use client';

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Volume2 } from 'lucide-react';
import { LetterKeys } from '@/components/letter-keys';
import { Marks } from '@/components/marks';
import { StraightKey } from '@/components/straight-key';
import { Button } from '@/components/ui/button';
import { HAND_UNIT, useKey } from '@/hooks/use-key';
import { usePlayer } from '@/hooks/use-player';
import { audioIsAwake } from '@/lib/audio';
import { decode, patternByHand, textOf, UNKNOWN } from '@/lib/decoder';
import { charFor, patternFor, timelineFor } from '@/lib/morse';
import { recordAnswer, settings } from '@/lib/store';
import { tape } from '@/lib/tape';
import { cn } from '@/lib/utils';

export type QuestionKind = 'listen' | 'read' | 'watch' | 'send';

interface QuestionProps {
  kind: QuestionKind;
  text: string;
  /** Characters offered as answers. */
  chars: string[];
  /** Show the code while asking someone to send it. */
  hint?: boolean;
  onDone: (right: boolean) => void;
}

/**
 * A flashing lamp is held below three flashes a second, the limit for people
 * with photosensitive epilepsy.
 */
const LAMP_WPM = 7;

export const Question = (props: QuestionProps) =>
  props.kind === 'send' ? <SendIt {...props} /> : <NameIt {...props} />;

const PROMPTS = {
  listen: ['Which letter do you hear?', 'Which word do you hear?'],
  watch: [
    'Which letter is the lamp flashing?',
    'Which word is the lamp flashing?',
  ],
  read: ['Which letter is this?', 'Which word is this?'],
};

const Code = ({ text, size = 9 }: { text: string; size?: number }) => (
  <span className="inline-flex flex-wrap items-end gap-x-7 gap-y-3">
    {text.split('').map((char, i) => (
      <span key={i} className="inline-flex flex-col items-start gap-1.5">
        <span className="text-2xl font-bold leading-none">{char}</span>
        <Marks pattern={patternFor(char) ?? ''} size={size} />
      </span>
    ))}
  </span>
);

const useAutoAdvance = (right: boolean | undefined, onDone: () => void) => {
  const finish = useEffectEvent(onDone);
  useEffect(() => {
    if (!right) return;
    const timer = setTimeout(() => finish(), 1100);
    return () => clearTimeout(timer);
  }, [right]);
};

const Continue = ({ onClick }: { onClick: () => void }) => {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <Button ref={ref} onClick={onClick}>
      Continue
    </Button>
  );
};

/** Hear it, see it or watch it flash, then say what it was. */
const NameIt = ({ kind, text, chars, onDone }: QuestionProps) => {
  const { play, teach, stop, playing } = usePlayer();
  const [answer, setAnswer] = useState('');
  const [lit, setLit] = useState(false);
  const [heard, setHeard] = useState(kind === 'read');
  const graded = answer.length === text.length;
  const right = graded ? answer === text : undefined;
  const single = text.length === 1;

  const present = useCallback(() => {
    setHeard(true);
    if (kind === 'listen') return void teach(text);
    const { pitch, buzz } = settings.get();
    void play(timelineFor(text, { wpm: LAMP_WPM, effectiveWpm: 5 }), {
      pitch,
      buzz,
      sound: false,
      onMark: setLit,
    });
  }, [kind, text, play, teach]);

  useEffect(() => {
    if (kind === 'read') return;
    tape.conceal(true);
    // Browsers only allow sound after a tap, so a fresh page shows Play first.
    const ready = kind === 'watch' || audioIsAwake();
    const timer = ready ? setTimeout(present, 350) : undefined;
    return () => {
      clearTimeout(timer);
      tape.conceal(false);
    };
  }, [kind, present]);

  const press = useCallback(
    (char: string) => {
      const next = (answer + char).slice(0, text.length);
      setAnswer(next);
      if (next.length < text.length) return;
      stop();
      tape.conceal(false);
      text.split('').forEach((c, i) => recordAnswer(c, next[i] === c));
    },
    [answer, text, stop],
  );
  const erase = useCallback(() => setAnswer((a) => a.slice(0, -1)), []);

  useAutoAdvance(right, () => onDone(true));

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-12">
      <div>
        <h2>{PROMPTS[kind as keyof typeof PROMPTS][single ? 0 : 1]}</h2>
        <div className="mt-4 flex min-h-36 items-center">
          {kind === 'read' && (
            <span className="inline-flex flex-wrap gap-x-10 gap-y-5">
              {text.split('').map((char, i) => (
                <Marks
                  key={i}
                  pattern={patternFor(char) ?? ''}
                  size={single ? 24 : 12}
                />
              ))}
            </span>
          )}
          {kind === 'watch' && (
            <button
              type="button"
              onClick={present}
              disabled={playing || graded}
              className="flex items-center gap-5 text-left font-bold"
            >
              <span
                className={cn(
                  'block size-32 rounded-full border-4 border-foreground',
                  lit ? 'bg-flag-yellow' : 'bg-foreground/10',
                )}
              />
              {!playing && !graded && 'Tap to watch again'}
            </button>
          )}
          {kind === 'listen' && (
            <Button
              variant={heard ? 'outline' : 'default'}
              className="min-h-16 px-7 text-xl"
              onClick={present}
              disabled={graded}
            >
              <Volume2 aria-hidden="true" />
              {heard ? 'Play again' : 'Play'}
            </Button>
          )}
        </div>
      </div>

      <div>
        {!single && (
          <div
            className="mb-4 flex gap-2"
            aria-label={`Your answer: ${answer}`}
          >
            {text.split('').map((char, i) => (
              <span
                key={i}
                className={cn(
                  'flex h-14 min-w-0 max-w-14 flex-1 items-center justify-center border-b-4 border-foreground text-3xl font-bold',
                  graded && answer[i] !== char && 'border-wrong text-wrong',
                )}
              >
                {answer[i]}
              </span>
            ))}
          </div>
        )}
        <LetterKeys
          chars={chars}
          onPress={press}
          onDelete={erase}
          disabled={graded}
          right={graded && single ? text : undefined}
          wrong={right === false && single ? answer : undefined}
        />
        <div aria-live="polite" className="mt-5 min-h-28">
          {right && (
            <p className="flex items-center gap-4 text-xl font-bold">
              Right
              {single && <Marks pattern={patternFor(text) ?? ''} size={11} />}
            </p>
          )}
          {right === false && (
            <div className="space-y-4">
              {single ? (
                <div className="grid grid-cols-2 gap-3">
                  <Compare label="You chose" char={answer} onPlay={teach} />
                  <Compare label="It was" char={text} onPlay={teach} />
                </div>
              ) : (
                <div>
                  <p className="mb-2">It was</p>
                  <Code text={text} />
                </div>
              )}
              <Continue onClick={() => onDone(false)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Compare = ({
  label,
  char,
  onPlay,
}: {
  label: string;
  char: string;
  onPlay: (char: string) => void;
}) => (
  <button
    type="button"
    onClick={() => onPlay(char)}
    className="border-t-4 border-foreground pt-2 text-left hover:bg-foreground/10"
  >
    {label} <span className="text-2xl font-bold">{char}</span>
    <Marks pattern={patternFor(char) ?? ''} size={8} className="my-2 flex" />
    <span className="inline-flex items-center gap-1.5 font-bold underline decoration-2 underline-offset-4">
      <Volume2 aria-hidden="true" size={18} /> Hear {char}
    </span>
  </button>
);

const rhythmTip = (ratio?: number) => {
  if (!ratio) return undefined;
  const times = ratio.toFixed(1);
  if (ratio < 2.3)
    return `Your dashes were ${times} times as long as your dots. Hold them a little longer: 3 times is the target.`;
  if (ratio > 4.5)
    return `Your dashes were ${times} times as long as your dots. You can let go sooner: 3 times is the target.`;
  return `Good rhythm: your dashes were ${times} times as long as your dots. The target is 3.`;
};

/** So that the space bar keys the answer rather than pressing a button again. */
const focusKey = () =>
  document.querySelector<HTMLElement>('.straight-key')?.focus();

/** Key the letters by hand and see how they would be read. */
const SendIt = ({ text, hint, onDone }: QuestionProps) => {
  const { teach } = usePlayer();
  const { pitch } = settings.use();
  const key = useKey(pitch);
  const { segments, held, quiet, clear } = key;
  const [result, setResult] = useState<{ read: string; ratio?: number }>();
  const [showCode, setShowCode] = useState(hint);
  const single = text.length === 1;

  const { read, ratio, over } = useMemo(() => {
    const decoded = decode([...segments, { on: false, ms: quiet }], {
      priorUnit: HAND_UNIT,
      byHand: true,
    });
    if (single) {
      const marks = segments.filter((s) => s.on).map((s) => s.ms);
      const enough = marks.length >= (patternFor(text)?.length ?? 0);
      const pattern = patternByHand(marks, HAND_UNIT);
      return {
        read: marks.length ? (charFor(pattern) ?? UNKNOWN) : '',
        ratio: decoded.dashRatio,
        over: marks.length > 0 && quiet > (enough ? 600 : 1800),
      };
    }
    const letters = textOf(decoded.tokens).replace(/ /g, '');
    return {
      read: letters,
      ratio: decoded.dashRatio,
      over: letters.length >= text.length && !decoded.pending,
    };
  }, [segments, quiet, single, text]);

  // Grade once, the moment the answer is complete, then hold it.
  if (over && !held && !result) setResult({ read, ratio });
  useEffect(() => {
    if (!result) return;
    text
      .split('')
      .forEach((char, i) => recordAnswer(char, result.read[i] === char));
  }, [result, text]);

  const right = result ? result.read === text : undefined;
  // A word comes with a tip on rhythm, so leave time to read it.
  useAutoAdvance(right && single, () => onDone(true));

  const retry = () => {
    clear();
    setResult(undefined);
    setShowCode(true);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-12">
      <div>
        <h2>Send {single ? 'this letter' : 'this word'}</h2>
        <div className="mt-4 flex min-h-24 flex-wrap items-end gap-x-7 gap-y-4">
          {text.split('').map((char, i) => (
            <span key={i} className="inline-flex flex-col gap-3">
              <span className="text-6xl font-bold leading-none">{char}</span>
              {showCode && <Marks pattern={patternFor(char) ?? ''} size={9} />}
            </span>
          ))}
        </div>
        <div className="-ml-5 mt-2 flex flex-wrap">
          <Button
            variant="ghost"
            onClick={() => {
              void teach(text);
              focusKey();
            }}
          >
            Hear it first
          </Button>
          {!showCode && (
            <Button
              variant="ghost"
              onClick={() => {
                setShowCode(true);
                focusKey();
              }}
            >
              Show the code
            </Button>
          )}
        </div>
      </div>
      <div>
        {!result && <StraightKey state={key} className="mb-5" />}
        <div aria-live="polite" className="min-h-28 space-y-3">
          {!result && !single && read && (
            <p>
              So far: <span className="text-2xl font-bold">{read}</span>
            </p>
          )}
          {result && (
            <>
              <p className="text-xl font-bold">
                {right
                  ? 'Right'
                  : `That came out as ${result.read.includes(UNKNOWN) ? 'something that isn’t a letter' : result.read}`}
              </p>
              {(!right || !single) && <p>{rhythmTip(result.ratio)}</p>}
            </>
          )}
          {right && !single && <Continue onClick={() => onDone(true)} />}
          {right === false && (
            <div className="flex flex-wrap gap-3">
              <Button onClick={retry}>Try again</Button>
              <Button variant="ghost" onClick={() => onDone(false)}>
                Move on
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
