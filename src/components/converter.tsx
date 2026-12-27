'use client';

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Undo2 } from 'lucide-react';
import { MorseText } from '@/components/morse-text';
import { Button, buttonVariants } from '@/components/ui/button';
import { usePlayer } from '@/hooks/use-player';
import { useTouring } from '@/hooks/use-tour';
import { useTypingDemo } from '@/hooks/use-typing-demo';
import { wakeAudio } from '@/lib/audio';
import {
  looksLikeMorse,
  morseToText,
  patternFor,
  textToMorse,
  toSendable,
} from '@/lib/morse';
import { getSentence, keepSentence, takeRescued } from '@/lib/sentence';
import { cn, isTypingIn } from '@/lib/utils';

const EXAMPLES = [
  'Is anyone out there?',
  'Meet me by the river at 8',
  'Save me a slice of cake',
  'You are my favorite person',
];

const LONGEST = 300;

/** Whatever Morse can't say, once each. */
const leftOut = (text: string) => [
  ...new Set(
    text
      .normalize('NFD')
      .replace(
        /[\u0300-\u036f\u200d\ufe0f\s\u2018\u2019\u201c\u201d\u2013\u2014]/gu,
        '',
      )
      // Matched, not split: an emoji is two halves that only show together.
      .match(/./gu)
      ?.filter((char) => !patternFor(char)),
  ),
];

/** Type words and get Morse, or paste Morse and get words. */
export const Converter = () => {
  const [value, setValue] = useState(getSentence);
  const [focused, setFocused] = useState(false);
  /** The sentence set aside: an example typed over, or your own words. */
  const [spare, setSpare] = useState('');
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const { say, stop, playing, sounding } = usePlayer();
  const field = useRef<HTMLTextAreaElement>(null);
  const touring = useTouring();
  const title = useId();

  const { phrase, typed } = useTypingDemo(
    EXAMPLES,
    !value && !focused && !touring,
  );
  const showing = value || (focused ? phrase : typed);
  const reversed = looksLikeMorse(value);
  const words = reversed ? morseToText(value) : showing;
  const skipped = value && !reversed ? leftOut(value) : [];
  const offer = value ? (spare === value ? '' : spare) : focused ? phrase : '';

  // Anyone who just starts typing means to type here.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.length !== 1 || event.key === ' ') return;
      if (isTypingIn(event.target)) return;
      field.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const help =
    skipped.length > 0
      ? `Morse has no code for ${skipped.join(' ')}, so ${skipped.length > 1 ? 'they’re' : 'it’s'} left out.`
      : reversed
        ? 'Reading that as Morse. Leave a space between letters and a / between words.'
        : '';

  /** Acting on an example makes it yours, so it stays put. */
  const current = () => {
    if (value) return words;
    keepSentence(phrase);
    setValue(phrase);
    return phrase;
  };

  const playOrStop = () => {
    if (playing) return stop();
    setNotice('');
    void say(current());
  };

  const copy = async () => {
    const text = current();
    const output = reversed ? text : textToMorse(text);
    try {
      await navigator.clipboard.writeText(output);
      setNotice('');
      setCopied(true);
    } catch {
      setNotice(
        'Your browser blocked copying. Try again after tapping the page.',
      );
    }
  };

  const change = (next: string) => {
    stop();
    setNotice('');
    setCopied(false);
    keepSentence(next);
    setValue(next);
    if (!next) setSpare('');
    else if (!value) setSpare(phrase);
  };

  // On a slow connection people start typing before the app is listening.
  const catchUp = useEffectEvent(() => {
    const early = field.current?.value || takeRescued();
    if (early && early !== value) change(early);
    if (document.activeElement === field.current) setFocused(true);
  });
  useEffect(() => catchUp(), []);

  /** Swaps rather than replaces, so nothing you typed is lost. */
  const takeOffer = () => {
    change(offer);
    setSpare(value);
    field.current?.focus();
  };

  const textSize =
    showing.length <= 60
      ? 'text-[clamp(2rem,4.2vw,3.5rem)]'
      : showing.length <= 140
        ? 'text-[clamp(1.5rem,2.8vw,2.25rem)]'
        : 'text-xl md:text-2xl';

  return (
    <div className="grid flex-1 grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1">
      <section
        className="field-yellow flex flex-col px-4 pb-5 pt-5 sm:px-6 md:px-10 md:pb-10 md:pt-12"
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          // Tabbing from the field to its own buttons isn't leaving.
          if (event.currentTarget.contains(event.relatedTarget)) return;
          setFocused(false);
        }}
      >
        <h1 id={title} className="!text-xl md:!text-2xl">
          Type a sentence, get Morse code
        </h1>

        {/* The field sits on top of an identical copy of its text. The copy
            sets the height, and shows the examples while the field is empty. */}
        <div
          data-tour="field"
          className={cn(
            textSize,
            'typing-field mt-3 grid cursor-text border-b-4 border-foreground pb-3 font-bold leading-[1.2] tracking-[-0.01em] md:mt-6 md:flex-1 md:content-start',
          )}
          onClick={() => field.current?.focus()}
        >
          <div
            aria-hidden="true"
            className={cn(
              'col-start-1 row-start-1 min-h-[2.4em] whitespace-pre-wrap break-words',
              value
                ? 'invisible'
                : cn(
                    'transition-opacity duration-200',
                    focused && 'opacity-40',
                  ),
            )}
          >
            {showing}
            {!value && !focused && (
              <span className="relative">
                <span className="absolute left-[0.05em] top-[0.1em] h-[1em] w-[0.07em] animate-caret bg-current" />
              </span>
            )}
            {'\u200b'}
          </div>
          <textarea
            ref={field}
            aria-labelledby={title}
            className="col-start-1 row-start-1 block h-full w-full resize-none overflow-hidden bg-transparent leading-[inherit] tracking-[inherit] caret-foreground focus-visible:outline-none"
            rows={1}
            maxLength={LONGEST}
            // Lets the stylesheet tell whether it's empty.
            placeholder=" "
            value={value}
            spellCheck={false}
            enterKeyHint="go"
            onChange={(event) => change(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.shiftKey) return;
              event.preventDefault();
              if (value && !playing) playOrStop();
              // Put a phone's keyboard away, to watch the Morse as it plays.
              if (matchMedia('(pointer: coarse)').matches) {
                event.currentTarget.blur();
              }
            }}
          />
        </div>
        <div className="mt-2 flex min-h-12 items-start justify-between gap-4">
          {offer ? (
            <button
              type="button"
              className="-mt-1.5 flex min-h-11 min-w-0 items-center gap-2 text-left text-base text-muted hover:text-foreground"
              // Pressing it would otherwise take focus from the field, which
              // restarts the examples and moves the button from under a finger.
              onMouseDown={(event) => event.preventDefault()}
              onClick={takeOffer}
            >
              {value && (
                <Undo2 aria-hidden="true" size={18} className="shrink-0" />
              )}
              <span className="truncate underline decoration-1 underline-offset-4">
                {value ? `Use “${offer}”` : 'Keep this sentence'}
              </span>
            </button>
          ) : (
            !help && (
              <p className="mt-1 text-base leading-snug text-muted">
                Or paste some Morse to turn it back into words.
              </p>
            )
          )}
          {value && (
            <Button
              variant="ghost"
              className="-mr-5 -mt-1.5 ml-auto min-h-11"
              // Keeps the field in focus, so the page doesn't shift mid-tap.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                change('');
                field.current?.focus();
              }}
            >
              Clear
            </Button>
          )}
        </div>
        {help && <p className="text-base leading-snug text-muted">{help}</p>}
      </section>

      <section
        aria-label={reversed ? 'In words' : 'In Morse code'}
        className="field-blue flex flex-col px-4 pt-6 sm:px-6 md:px-10 md:pb-10 md:pt-16"
      >
        <div
          data-tour="morse"
          className={cn(
            'flex-1 transition-opacity duration-200',
            !value && focused && 'opacity-50',
          )}
        >
          {reversed ? (
            <p className={cn(textSize, 'break-words font-bold leading-[1.2]')}>
              {words}
            </p>
          ) : (
            <MorseText
              text={value || phrase}
              shown={value || focused ? undefined : typed.length}
              sounding={sounding}
            />
          )}
        </div>
        {/* On a phone this stays above the tabs, however long the Morse gets. */}
        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] order-last -mx-4 flex flex-wrap items-center gap-3 border-t-2 border-foreground/20 bg-background px-4 py-3 sm:-mx-6 sm:px-6 md:static md:order-none md:mx-0 md:mt-6 md:border-0 md:p-0">
          <Button
            data-tour="play"
            className="flex-1 text-lg md:min-h-14 md:min-w-36 md:flex-none md:px-8"
            disabled={!playing && !!value && !toSendable(words).trim()}
            onClick={playOrStop}
          >
            {playing ? 'Stop' : 'Play it'}
          </Button>
          <Button
            variant="outline"
            className="flex-1 text-lg md:min-h-14 md:flex-none md:px-6"
            disabled={!!value && !words.trim()}
            onClick={copy}
          >
            {copied ? 'Copied' : reversed ? 'Copy words' : 'Copy Morse'}
          </Button>
          <p
            role="status"
            className={copied ? 'sr-only' : 'font-bold empty:absolute'}
          >
            {copied ? 'Copied' : notice}
          </p>
        </div>
        <Link
          href="/signal/send"
          onClick={() => {
            wakeAudio();
            keepSentence(current());
          }}
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            '-ml-5 mb-3 mt-4 self-start md:mb-0 md:mt-2',
          )}
        >
          Send it to another phone
        </Link>
      </section>
    </div>
  );
};
