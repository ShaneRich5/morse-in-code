'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { SlidersHorizontal } from 'lucide-react';
import { SettingsDialog } from '@/components/settings-dialog';
import { Tabs } from '@/components/tabs';
import { Tape } from '@/components/tape';

export const Header = () => {
  const settings = useRef<HTMLDialogElement>(null);
  return (
    <>
      <header className="field-blue pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-6 px-4 py-1.5 sm:px-6 md:gap-2 md:px-10 lg:gap-6">
          <Link
            href="/"
            className="mr-auto whitespace-nowrap py-2 text-xl font-extrabold"
          >
            Morse in Code
          </Link>
          <Tabs className="hidden md:flex" />
          <a
            href="https://github.com/ShaneRich5/morse-in-code"
            aria-label="See the code on GitHub"
            className="-mr-3 flex min-h-12 items-center px-2 font-bold md:mr-0 md:px-1 lg:-mr-3 lg:px-2 hover:bg-foreground/15"
          >
            GitHub
          </a>
          <button
            type="button"
            aria-label="Sound and speed"
            className="-mr-3 flex size-12 items-center justify-center hover:bg-foreground/15"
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
