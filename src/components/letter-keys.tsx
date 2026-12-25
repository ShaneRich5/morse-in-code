'use client';

import { useEffect } from 'react';
import { cn, isTypingIn } from '@/lib/utils';

interface LetterKeysProps {
  chars: string[];
  onPress: (char: string) => void;
  onDelete?: () => void;
  disabled?: boolean;
  /** After an answer: show which was right, and which was picked instead. */
  right?: string;
  wrong?: string;
}

/** Only the characters you have met. A real keyboard works too. */
export const LetterKeys = ({
  chars,
  onPress,
  onDelete,
  disabled,
  right,
  wrong,
}: LetterKeysProps) => {
  useEffect(() => {
    if (disabled) return;
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingIn(event.target)) return;
      const char = event.key.toUpperCase();
      if (event.key === 'Backspace') onDelete?.();
      else if (chars.includes(char)) onPress(char);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [chars, disabled, onPress, onDelete]);

  const columns = chars.length <= 6 ? chars.length : chars.length <= 12 ? 6 : 7;
  return (
    <div
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {chars.map((char) => (
        <button
          key={char}
          type="button"
          disabled={disabled}
          onClick={() => onPress(char)}
          className={cn(
            'min-h-12 border-2 border-foreground text-2xl font-bold hover:bg-foreground/10 active:bg-foreground/20',
            chars.length <= 6 && 'min-h-16 text-3xl',
            char === right &&
              'bg-foreground text-background disabled:opacity-100',
            char === wrong &&
              'border-wrong text-wrong line-through decoration-2',
            disabled && char !== right && char !== wrong && 'opacity-45',
          )}
        >
          {char}
        </button>
      ))}
    </div>
  );
};
