'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { CircleQuestionMark, SlidersHorizontal } from 'lucide-react';
import { SettingsDialog } from '@/components/settings-dialog';
import { Tabs } from '@/components/tabs';
import { Tape } from '@/components/tape';
import { useTour } from '@/hooks/use-tour';

export const Header = () => {
  const settings = useRef<HTMLDialogElement>(null);
  const startTour = useTour();
  return (
    <>
      <header className="field-blue pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-1 px-4 py-1.5 sm:px-6 md:px-10 lg:gap-3">
          <Link
            href="/"
            className="mr-auto whitespace-nowrap py-2 text-xl font-extrabold"
          >
            Morse in Code
          </Link>
          <Tabs className="hidden md:flex" />
          <a
            href="https://github.com/ShaneRich5/morse-in-code"
            data-tour="github"
            aria-label="See the code on GitHub"
            className="flex min-h-12 items-center px-1 font-bold hover:bg-foreground/15 lg:ml-3 lg:px-2"
          >
            GitHub
          </a>
          <button
            type="button"
            aria-label="How it works"
            title="How it works"
            className="flex size-11 items-center justify-center hover:bg-foreground/15"
            onClick={() => void startTour()}
          >
            <CircleQuestionMark aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Sound and speed"
            title="Sound and speed"
            className="-mr-2.5 flex size-11 items-center justify-center hover:bg-foreground/15"
            onClick={() => settings.current?.showModal()}
          >
            <SlidersHorizontal aria-hidden="true" />
          </button>
        </div>
        <Tape />
      </header>
      <SettingsDialog ref={settings} />
    </>
  );
};
