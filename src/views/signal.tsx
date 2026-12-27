'use client';

import Link from 'next/link';
import { Ear, Send as SendIcon } from 'lucide-react';
import { wakeAudio } from '@/lib/audio';

/** Two halves, one per phone. */
export const Signal = () => (
  <div className="flex flex-1 flex-col">
    <div className="wrap pb-5 pt-6">
      <h1>Signal another phone</h1>
      <p className="mt-2 max-w-[60ch] text-muted">
        Open this page on two phones. One sends, the other listens and types out
        what it hears. Nothing goes over the internet.
      </p>
    </div>
    <div className="grid min-h-72 flex-1 grid-cols-2 md:max-h-[30rem]">
      <Link
        href="/signal/send"
        data-tour="send"
        onClick={wakeAudio}
        className="field-yellow flex flex-col items-center justify-center gap-4 focus-visible:-outline-offset-8"
      >
        <SendIcon aria-hidden="true" size={72} strokeWidth={1.75} />
        <span className="text-3xl font-bold">Send</span>
      </Link>
      <Link
        href="/signal/listen"
        data-tour="listen"
        className="field-blue flex flex-col items-center justify-center gap-4 focus-visible:-outline-offset-8"
      >
        <Ear aria-hidden="true" size={72} strokeWidth={1.75} />
        <span className="text-3xl font-bold">Listen</span>
      </Link>
    </div>
    <p className="wrap max-w-5xl py-6">
      Hold the two phones side by side, one on each screen, and they make signal
      flag K. Ships fly it to say “I wish to communicate with you.”
    </p>
  </div>
);
