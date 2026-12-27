'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Lightbulb, Vibrate, Volume2 } from 'lucide-react';
import { StraightKey } from '@/components/straight-key';
import { Button, buttonVariants } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Textarea } from '@/components/ui/textarea';
import { useCanBuzz } from '@/hooks/use-browser';
import { HAND_UNIT, useKey } from '@/hooks/use-key';
import { usePlayer } from '@/hooks/use-player';
import { SPEEDS } from '@/hooks/use-receiver';
import { decode, textOf } from '@/lib/decoder';
import { keepAwake } from '@/lib/device';
import { MESSAGE_OFFSET, messageTimeline, toSendable } from '@/lib/morse';
import { getSentence } from '@/lib/sentence';
import { cn } from '@/lib/utils';

/** High enough for small speakers, clear of most voices. */
const PITCH = 800;
const LONGEST = 120;

type Speed = 'slow' | 'steady' | 'fast';

export const Send = () => {
  const [how, setHow] = useState<'type' | 'key'>('type');
  return (
    <div className="field-yellow flex flex-1 flex-col">
      <div className="wrap max-w-3xl pb-12 pt-6">
        <div className="flex items-center justify-between gap-4">
          <h1>Send a message</h1>
          <Link
            href="/signal"
            className={cn(buttonVariants({ variant: 'ghost' }), '-mr-4')}
          >
            Back
          </Link>
        </div>
        <Choices
          className="mt-4"
          legend="How to write it"
          hideLegend
          options={[
            { value: 'type', label: 'Type it' },
            { value: 'key', label: 'Key it by hand' },
          ]}
          value={how}
          onChange={setHow}
        />
        {how === 'type' ? <TypeIt /> : <KeyIt />}
      </div>
    </div>
  );
};

const TypeIt = () => {
  const { play, stop, playing, sounding } = usePlayer();
  const canBuzz = useCanBuzz();
  const [draft, setDraft] = useState(() => getSentence().slice(0, LONGEST));
  const [sound, setSound] = useState(true);
  const [light, setLight] = useState(false);
  const [buzz, setBuzz] = useState(false);
  const [speed, setSpeed] = useState<Speed>('steady');
  const [lit, setLit] = useState(false);
  const [outcome, setOutcome] = useState<'sent' | 'blocked'>();
  const stopped = useRef(false);

  const text = toSendable(draft).trim();
  const wpm = Math.min(
    SPEEDS[speed],
    light ? SPEEDS.light : Infinity,
    buzz ? SPEEDS.buzz : Infinity,
  );
  const timeline = messageTimeline(text, wpm);
  const seconds = Math.ceil(timeline.duration / 1000);

  useEffect(() => (playing ? keepAwake() : undefined), [playing]);

  const send = async () => {
    setOutcome(undefined);
    stopped.current = false;
    const completed = await play(timeline, {
      pitch: PITCH,
      volume: 0.9,
      sound,
      buzz,
      onMark: setLit,
    });
    if (!stopped.current) setOutcome(completed ? 'sent' : 'blocked');
  };

  const cancel = () => {
    stopped.current = true;
    stop();
  };

  if (playing) {
    const at = sounding ? sounding.charIndex - MESSAGE_OFFSET : undefined;
    const letters = text.split('').map((char, i) => (
      <span key={i} className={cn(i === at && 'underline decoration-[6px]')}>
        {char}
      </span>
    ));
    const caption =
      at === undefined || (at >= 0 && at < text.length)
        ? 'Sending'
        : at < 0
          ? 'Sending the start signal'
          : 'Sending the end signal';
    return light ? (
      <button
        type="button"
        onClick={cancel}
        className={cn(
          'fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 px-6 text-center',
          lit ? 'bg-white text-flag-ink' : 'bg-flag-ink text-white',
        )}
      >
        <span className="text-4xl font-bold leading-snug underline-offset-8">
          {letters}
        </span>
        <span className="text-lg">Tap anywhere to stop</span>
      </button>
    ) : (
      <div className="mt-8">
        <p className="text-lg">{caption}</p>
        <p className="mb-8 mt-2 min-h-24 break-words text-4xl font-bold leading-snug underline-offset-8">
          {letters}
        </p>
        <Button className="min-h-14 w-full text-lg" onClick={cancel}>
          Stop sending
        </Button>
      </div>
    );
  }

  const channels = [
    { label: 'Sound', icon: Volume2, on: sound, set: setSound },
    { label: 'Light', icon: Lightbulb, on: light, set: setLight },
    { label: 'Buzz', icon: Vibrate, on: buzz, set: setBuzz, off: !canBuzz },
  ];

  return (
    <form
      className="mt-6 space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label data-tour="message" className="block">
        <span className="mb-1.5 block font-bold">Message</span>
        <Textarea
          rows={2}
          maxLength={LONGEST}
          value={draft}
          placeholder="Meet at the pier"
          onChange={(event) => {
            setDraft(event.target.value);
            setOutcome(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
      </label>

      <fieldset data-tour="channels">
        <legend className="mb-1.5 font-bold">Send it as</legend>
        <div className="grid grid-cols-3 gap-2">
          {channels.map(({ label, icon: Icon, on, set, off }) => (
            <label
              key={label}
              className={cn(
                'flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 border-2 border-foreground font-bold',
                'has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-4',
                on ? 'bg-foreground text-background' : 'hover:bg-foreground/10',
                off && 'cursor-not-allowed opacity-45',
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={on}
                disabled={off}
                onChange={(event) => set(event.target.checked)}
              />
              <Icon aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-muted">
          {buzz
            ? 'Buzzing is slow: 5 words a minute. Rest this phone against the other one.'
            : light
              ? 'Light is for the other person to read by eye. It’s kept slow so that it never flickers.'
              : !canBuzz
                ? 'Buzz needs Chrome on an Android phone.'
                : 'The other phone listens for sound or a buzz.'}
        </p>
      </fieldset>

      {!light && !buzz && (
        <Choices
          legend="Speed"
          options={[
            { value: 'slow', label: 'Slow' },
            { value: 'steady', label: 'Steady' },
            { value: 'fast', label: 'Fast' },
          ]}
          value={speed}
          onChange={setSpeed}
        />
      )}

      <p aria-live="polite">
        {outcome === 'sent'
          ? 'Sent. If it came through garbled, move the phones closer, turn this one up or send it slower.'
          : outcome === 'blocked'
            ? 'The browser didn’t start the sound. Tap Send message again.'
            : text
              ? `Takes about ${seconds} seconds, including the start and end signals.`
              : 'Start listening on the other phone first.'}
      </p>
      {/* On a phone this stays above the tabs, so it's there on arrival. */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 bg-background px-4 py-3 sm:-mx-6 sm:px-6 md:static md:mx-0 md:p-0">
        <Button
          type="submit"
          data-tour="send-message"
          className="min-h-14 w-full text-xl"
          disabled={!text || (!sound && !light && !buzz)}
        >
          Send message
        </Button>
      </div>
    </form>
  );
};

const KeyIt = () => {
  const key = useKey(PITCH, 0.9);
  const { segments, quiet, clear } = key;
  const { tokens } = decode([...segments, { on: false, ms: quiet }], {
    priorUnit: HAND_UNIT,
    byHand: true,
  });
  const text = textOf(tokens);

  return (
    <div className="mt-6">
      <StraightKey state={key} className="min-h-52" />
      <p className="mt-3 text-muted">
        On a keyboard, hold the space bar. Pause briefly between letters.
      </p>
      <p className="mt-6 font-bold">What you’ve sent</p>
      <p
        aria-live="polite"
        className="min-h-14 break-words text-4xl font-bold leading-snug"
      >
        {text}
      </p>
      {segments.length > 0 && (
        <Button variant="outline" className="mt-4" onClick={clear}>
          Clear
        </Button>
      )}
    </div>
  );
};
