import {
  END_SIGNAL,
  MAP_OF_LETTER_TO_MORSE_CODE,
  START_SIGNAL,
} from './constants';

const PATTERN_TO_CHAR = new Map(
  Object.entries(MAP_OF_LETTER_TO_MORSE_CODE).map(([char, pattern]) => [
    pattern,
    char.toUpperCase(),
  ]),
);

export const patternFor = (char: string): string | undefined =>
  MAP_OF_LETTER_TO_MORSE_CODE[char.toLowerCase()];

export const charFor = (pattern: string): string | undefined =>
  PATTERN_TO_CHAR.get(pattern);

/** Drops accents, curly quotes and anything Morse has no code for. */
export const toSendable = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .split('')
    .filter((char) => char === ' ' || patternFor(char))
    .join('')
    .toUpperCase();

/** "sos now" becomes "... --- ... / -. --- .--" */
export const textToMorse = (text: string): string =>
  toSendable(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.split('').map(patternFor).join(' '))
    .join(' / ');

/**
 * Puts look-alikes back to plain dots and dashes. Phones turn "--" into one
 * long dash and "..." into an ellipsis as you type, but in Morse that was drawn
 * with bullets, a long dash is a single dash.
 */
const plainMorse = (morse: string): string => {
  const drawn = /[•·∙]/.test(morse);
  return morse
    .replace(/…/g, '...')
    .replace(/[•·∙*]/g, '.')
    .replace(/—/g, drawn ? '-' : '--')
    .replace(/[_–−]/g, '-');
};

/** Reads dots, dashes and slashes, including the look-alikes people paste. */
export const morseToText = (morse: string): string =>
  plainMorse(morse)
    .trim()
    .split(/\s*[/|\n]\s*|\s{3,}/)
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((pattern) => charFor(pattern) ?? '□')
        .join(''),
    )
    .filter(Boolean)
    .join(' ');

export const looksLikeMorse = (text: string): boolean =>
  /[.\-•·…_–—−]/.test(text) && /^[\s.\-•·∙…*_–—−/|]+$/.test(text);

/** Width of a pattern in dots: a dash is three, and the gaps are one each. */
const widthOf = (pattern: string): number =>
  pattern.length - 1 + pattern.replace(/-/g, '...').length;

/** Width of the longest word when drawn, in dots, so that it can be kept whole. */
export const widestWord = (text: string): number =>
  Math.max(
    0,
    ...toSendable(text)
      .split(' ')
      .map((word) =>
        word
          .split('')
          // The letter's name goes underneath, and is wider than a single dot.
          .map((char) => Math.max(2, widthOf(patternFor(char) ?? '')))
          .reduce((sum, width) => sum + width + 3, -3),
      ),
  );

/** "di-dah-dit", the way operators say a pattern out loud. */
export const spoken = (pattern: string): string =>
  pattern
    .split('')
    .map((mark, i) =>
      mark === '-' ? 'dah' : i === pattern.length - 1 ? 'dit' : 'di',
    )
    .join('-');

/** One dot, in ms. The word PARIS is 50 dots long, so 1 wpm = 1200 ms. */
export const unitFor = (wpm: number): number => 1200 / wpm;

export interface Mark {
  start: number;
  end: number;
  dash: boolean;
  /** Index into the text (or list of patterns) this mark belongs to. */
  charIndex: number;
}

export interface Timeline {
  marks: Mark[];
  duration: number;
  unit: number;
}

export interface Timing {
  /** Speed of the dots and dashes themselves. */
  wpm: number;
  /** Overall speed. Lower than `wpm` leaves thinking time between letters. */
  effectiveWpm?: number;
}

/** Gaps between letters and words, stretched by the ARRL Farnsworth formula. */
const gapsFor = ({ wpm, effectiveWpm = wpm }: Timing) => {
  const unit = unitFor(wpm);
  if (effectiveWpm >= wpm) return { letter: 3 * unit, word: 7 * unit };
  const slack =
    (1000 * (60 * wpm - 37.2 * effectiveWpm)) / (effectiveWpm * wpm);
  return { letter: (3 * slack) / 19, word: (7 * slack) / 19 };
};

/** Lays out patterns in time. `null` stands for the space between words. */
export const layOut = (
  patterns: (string | null)[],
  timing: Timing,
): Timeline => {
  const unit = unitFor(timing.wpm);
  const gaps = gapsFor(timing);
  const marks: Mark[] = [];
  let t = 0;
  let gap = 0;

  patterns.forEach((pattern, charIndex) => {
    if (pattern === null) {
      if (marks.length) gap = gaps.word;
      return;
    }
    t += gap;
    pattern.split('').forEach((symbol, i) => {
      if (i) t += unit;
      const dash = symbol === '-';
      const length = dash ? 3 * unit : unit;
      marks.push({ start: t, end: t + length, dash, charIndex });
      t += length;
    });
    gap = gaps.letter;
  });

  return { marks, duration: t, unit };
};

export const patternsOf = (text: string): (string | null)[] =>
  toSendable(text)
    .split('')
    .map((char) => patternFor(char) ?? null);

export const timelineFor = (text: string, timing: Timing): Timeline =>
  layOut(patternsOf(text), timing);

/** How many places the start signal pushes `charIndex` along. */
export const MESSAGE_OFFSET = 2;

/** A message for another device, wrapped in the start and end signals. */
export const messageTimeline = (text: string, wpm: number): Timeline =>
  layOut([START_SIGNAL, null, ...patternsOf(text.trim()), null, END_SIGNAL], {
    wpm,
  });
