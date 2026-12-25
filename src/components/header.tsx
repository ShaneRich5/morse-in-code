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
        <div className="flex items-center gap-6 px-4 py-1.5 sm:px-6 md:px-10">
          <Link href="/" className="mr-auto py-2 text-xl font-extrabold">
            Morse in Code
          </Link>
          <Tabs className="hidden md:flex" />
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
