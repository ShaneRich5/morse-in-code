import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Whether a key press belongs to the control in focus. Radio buttons don't
 * count: people pick a mode, then start typing or keying straight away.
 */
export const isTypingIn = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  !!target.closest('input:not([type=radio]), textarea, select, dialog');

/** "E and T", "SOS, MOON and MINT" */
export const listOf = (items: string[]): string =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
