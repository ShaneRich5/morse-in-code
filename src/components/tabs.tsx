'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, BookOpen, Ear, RadioTower } from 'lucide-react';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/', label: 'Convert', icon: ArrowLeftRight },
  { href: '/learn', label: 'Learn', icon: BookOpen },
  { href: '/practice', label: 'Practice', icon: Ear },
  { href: '/signal', label: 'Signal', icon: RadioTower },
];

/** In the header on wide screens, along the bottom on phones. */
export const Tabs = ({ className }: { className?: string }) => {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={className}>
      {TABS.map(({ href, label, icon: Icon }) => {
        const current =
          href === '/' ? pathname === '/' : pathname.startsWith(href);
        return (
          <Link
            key={href}
            data-tour={`tab-${label.toLowerCase()}`}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'flex flex-1 flex-col items-center gap-0.5 px-2 py-2 text-[15px] font-bold focus-visible:-outline-offset-4 md:flex-none md:flex-row md:gap-2 md:px-3 md:text-base lg:px-4',
              current
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-foreground/15',
            )}
          >
            <Icon aria-hidden="true" size={22} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
};
