'use client';

import { useEffect } from 'react';
import type { StraightKey as KeyState } from '@/hooks/use-key';
import { cn, isTypingIn } from '@/lib/utils';

interface StraightKeyProps {
  state: KeyState;
  disabled?: boolean;
  className?: string;
}

/** Hold it with a finger, a mouse or the space bar. */
export const StraightKey = ({
  state,
  disabled,
  className,
}: StraightKeyProps) => {
  const { held, down, up } = state;

  useEffect(() => {
    if (disabled) return;
    const isKey = (event: KeyboardEvent) =>
      event.code === 'Space' &&
      !isTypingIn(event.target) &&
      !(event.target as Element).closest('a, button:not(.straight-key)');
    const press = (event: KeyboardEvent) => {
      if (!isKey(event)) return;
      event.preventDefault();
      if (!event.repeat) down();
    };
    const release = (event: KeyboardEvent) => {
      if (event.code === 'Space') up();
    };
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', up);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', up);
      up();
    };
  }, [disabled, down, up]);

  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        'straight-key block min-h-36 w-full bg-primary px-5 text-xl font-bold text-primary-foreground',
        held && 'shadow-[inset_0_0_0_10px_rgb(var(--background)/0.35)]',
        disabled && 'opacity-45',
        className,
      )}
      onPointerDown={(event) => {
        if (event.button) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        down();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(event) => event.preventDefault()}
    >
      {held ? 'Sending' : 'Hold to send'}
      <span className="block text-base font-normal">
        Short for a dot, three times longer for a dash
      </span>
    </button>
  );
};
