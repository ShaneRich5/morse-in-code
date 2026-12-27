import type { DriveStep } from 'driver.js';
import { createStore } from './store';

/** Pages whose tour starts by itself, once, and how long to leave them first. */
export const STARTS_ITSELF: Record<string, number> = {
  // Long enough to watch the first example type itself.
  '/': 3200,
  '/signal': 700,
};

const at = (name: string) => `[data-tour="${name}"]`;

/** The tabs are in the page twice, for phones and wide screens. */
const tab = (name: string) => () =>
  [...document.querySelectorAll<HTMLElement>(at(`tab-${name}`))].find(
    (element) => element.offsetParent,
  )!;

const step = (
  element: DriveStep['element'],
  title: string,
  description: string,
): DriveStep => ({ element, popover: { title, description } });

const TOURS: Record<string, DriveStep[]> = {
  '/': [
    step(
      at('field'),
      'Type a sentence',
      'Each letter turns into dots and dashes as you go. Try your name.',
    ),
    step(
      at('morse'),
      'See it in Morse',
      'A dash is three times as long as a dot. The letter it spells is underneath.',
    ),
    step(
      at('play'),
      'Hear it',
      'Each letter lights up as it sounds. The sliders at the top change the speed and pitch.',
    ),
    step(
      tab('signal'),
      'Send it to another phone',
      'One phone beeps out the message. The other listens and types out what it hears.',
    ),
    step(
      tab('learn'),
      'Learn to read it yourself',
      'Short lessons, two characters at a time. Then test yourself in Practice.',
    ),
    step(
      at('github'),
      'Curious how it’s made?',
      'All the code is on GitHub. The question mark next to it shows you around again.',
    ),
  ],
  '/learn': [
    step(
      at('letters'),
      'Tap a letter to hear it',
      'Learn the sound of the whole letter, not the count of dots and dashes.',
    ),
    step(
      at('start-lesson'),
      'Two new characters a lesson',
      'Hear them, send them, then spell words with them. Anything you miss comes back a few questions later.',
    ),
  ],
  '/practice': [
    step(
      at('modes'),
      'Four ways to practice',
      'Listen to a sound, read the marks, watch a flashing lamp, or send it yourself.',
    ),
    step(
      at('range'),
      'Pick what to practice',
      'Stick to the letters you know, or add more as you go.',
    ),
  ],
  '/signal': [
    step(
      at('listen'),
      'Start with the phone that listens',
      'Open this page on both phones. On one, tap Listen, then Start listening, and allow the microphone.',
    ),
    step(
      at('send'),
      'Then send from the other',
      'Tap Send, type a message and press Send message. It plays as beeps.',
    ),
    step(
      undefined,
      'Keep them close',
      'A few feet apart is best, with the sending phone turned up. The message appears on the other phone as it arrives.',
    ),
  ],
  '/signal/send': [
    step(
      at('message'),
      'Write a short message',
      'Shorter is quicker. A few words take about 20 seconds.',
    ),
    step(
      at('channels'),
      'Choose how it travels',
      'Sound is what the other phone listens for. Light is for a person to read by eye.',
    ),
    step(
      at('send-message'),
      'Send it',
      'Make sure the other phone is already listening.',
    ),
  ],
  '/signal/listen': [
    step(
      at('start-listening'),
      'Start listening first',
      'Allow the microphone when your phone asks. Then send from the other phone.',
    ),
    step(
      at('hide'),
      'Want a challenge?',
      'Tick this to hide the letters and work out the message by ear.',
    ),
  ],
};

const LESSON: DriveStep[] = [
  step(
    undefined,
    'How a lesson works',
    'Hear each new letter, then answer by ear. Anything you miss comes back a few questions later.',
  ),
];

export const tourFor = (path: string): DriveStep[] =>
  TOURS[path] ?? (path.startsWith('/learn/') ? LESSON : TOURS['/']);

const KEY = 'morse-in-code:tours';
const tours = createStore(KEY, { seen: [] as string[] });

export const hasSeen = (path: string) => tours.get().seen.includes(path);

/**
 * Notes that a tour has been shown. False if the browser won't remember it, in
 * which case it would come back on every visit.
 */
export const markSeen = (path: string): boolean => {
  if (!hasSeen(path)) tours.set({ seen: [...tours.get().seen, path] });
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};
