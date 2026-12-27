'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Marks } from '@/components/marks';
import { Button, buttonVariants } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { useReceiver, type Channel, type Received } from '@/hooks/use-receiver';
import { cn } from '@/lib/utils';

const TIPS: Record<Channel, string> = {
  sound:
    'Stay within a few feet and turn the sender’s volume up. It hears Morse from anywhere, not only this app, so try it on a recording.',
  buzz: 'Lay the phones flat against each other, or side by side on a hard table, and take your hands off. The other phone must be an Android sending as Buzz.',
};

export const Listen = () => {
  const { status, problem, live, messages, start, stop, forget } =
    useReceiver();
  const [channel, setChannel] = useState<Channel>('sound');
  const [hidden, setHidden] = useState(false);
  const listening = status === 'on';

  const line = !live.hearing
    ? 'Listening for a signal'
    : live.started || !live.text
      ? 'Receiving'
      : 'Receiving, but without a start signal, so this could be background noise';
  const details = [
    live.wpm && `${live.wpm} words a minute`,
    live.frequency && `${live.frequency} Hz`,
  ].filter(Boolean);

  return (
    <div className="field-blue flex flex-1 flex-col">
      <div className="wrap max-w-3xl pb-12 pt-6">
        <div className="flex items-center justify-between gap-4">
          <h1>Listen for a message</h1>
          <Link
            href="/signal"
            className={cn(buttonVariants({ variant: 'ghost' }), '-mr-4')}
          >
            Back
          </Link>
        </div>

        {!listening ? (
          <div className="mt-4 space-y-5">
            <Choices
              legend="What to listen for"
              hideLegend
              options={[
                { value: 'sound', label: 'Sound' },
                { value: 'buzz', label: 'Buzz (experimental)' },
              ]}
              value={channel}
              onChange={setChannel}
            />
            <p>{TIPS[channel]}</p>
            <Button
              data-tour="start-listening"
              className="min-h-16 w-full text-xl"
              disabled={status === 'opening'}
              onClick={() => start(channel)}
            >
              Start listening
            </Button>
            {problem && (
              <p
                role="alert"
                className="border-l-4 border-current pl-4 text-lg font-bold"
              >
                {problem}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-6">
            <div className="h-2 bg-foreground/20" aria-hidden="true">
              <div
                className="h-full bg-primary"
                style={{ width: `${live.level * 100}%` }}
              />
            </div>
            <p role="status" className="mt-3 text-lg">
              {line}
            </p>
            <p className="min-h-7 text-muted">{details.join(', ')}</p>
            <p className="mt-3 min-h-32 break-words text-[clamp(2.25rem,9vw,3.5rem)] font-bold leading-tight">
              {hidden ? live.text.replace(/\S/g, '•') : live.text}
              {live.pending && !hidden && (
                <Marks pattern={live.pending} size={10} className="ml-4" />
              )}
            </p>
            <Button className="min-h-14 w-full text-lg" onClick={stop}>
              Stop listening
            </Button>
          </div>
        )}

        <label
          data-tour="hide"
          className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 font-bold"
        >
          <input
            type="checkbox"
            className="size-6"
            checked={hidden}
            onChange={(event) => setHidden(event.target.checked)}
          />
          Hide the letters so I can decode it myself
        </label>

        {messages.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h2>Received</h2>
              <Button variant="ghost" className="-mr-4" onClick={forget}>
                Clear
              </Button>
            </div>
            <ul aria-live="polite">
              {messages.map((message) => (
                <Entry key={message.id} message={message} hidden={hidden} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
};

const Entry = ({ message, hidden }: { message: Received; hidden: boolean }) => {
  const [shown, setShown] = useState(!hidden);
  return (
    <li className="flex items-baseline justify-between gap-4 border-t-2 border-foreground/40 py-3">
      {shown ? (
        <span className="min-w-0 break-words text-2xl font-bold">
          {message.text}
        </span>
      ) : (
        <Button variant="outline" onClick={() => setShown(true)}>
          Show the message
        </Button>
      )}
      <time className="shrink-0 text-muted" dateTime={message.at.toISOString()}>
        {message.at.toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        })}
      </time>
    </li>
  );
};
