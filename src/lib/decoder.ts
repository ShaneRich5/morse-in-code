import { END_SIGNAL, START_SIGNAL } from './constants';
import { charFor } from './morse';

/** A stretch of signal or silence. Listeners produce these; so do hands. */
export interface Segment {
  on: boolean;
  ms: number;
}

export type Token = { pattern: string; char?: string } | { space: true };

export interface Decoded {
  tokens: Token[];
  /** Marks heard since the last letter ended. */
  pending: string;
  /** Best estimate of one dot, in ms. */
  unit: number;
  /** How long dashes are compared with dots, when both have been heard. */
  dashRatio?: number;
}

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Splits values into a short group and a long group where the gap between them
 * is clearest, working in log space so that "three times longer" means the same
 * at any speed. Returns undefined if they look like a single group.
 */
const splitShortLong = (values: number[], minRatio: number) => {
  if (values.length < 2) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const logs = sorted.map(Math.log);
  const total = logs.reduce((sum, value) => sum + value, 0);
  let best = -1;
  let at = 0;
  let left = 0;
  for (let i = 1; i < sorted.length; i++) {
    left += logs[i - 1];
    const apart = left / i - (total - left) / (sorted.length - i);
    const score = i * (sorted.length - i) * apart * apart;
    if (score > best) {
      best = score;
      at = i;
    }
  }
  const short = mean(sorted.slice(0, at));
  const long = mean(sorted.slice(at));
  return long / short >= minRatio ? { short, long } : undefined;
};

/** Removes blips far too short to be a dot, and joins what they split. */
const withoutGlitches = (segments: Segment[], shortest: number): Segment[] => {
  const out: Segment[] = [];
  for (const segment of segments) {
    const last = out[out.length - 1];
    if (last && (last.on === segment.on || segment.ms < shortest)) {
      last.ms += segment.ms;
    } else if (last || segment.on) {
      out.push({ ...segment });
    }
  }
  return out;
};

const estimate = (segments: Segment[], priorUnit: number, byHand: boolean) => {
  // Recent marks only, so the estimate follows a sender who changes speed.
  const recent = segments.slice(-120);
  const marks = recent.filter((s) => s.on).map((s) => s.ms);
  const gaps = recent.filter((s, i) => !s.on && i > 0).map((s) => s.ms);

  const lengths = splitShortLong(marks, 1.8);
  if (lengths) {
    // Echo stretches every mark and shrinks every gap by the same amount, so
    // the difference between a dash and a dot is a steadier ruler than either.
    const unit = (lengths.long - lengths.short) / 2;
    return {
      unit,
      stretch: Math.max(-0.5 * unit, Math.min(0.8 * unit, lengths.short - unit)),
      cutoff: (lengths.long + lengths.short) / 2,
      dashRatio: lengths.long / lengths.short,
    };
  }

  // All marks alike: all dots or all dashes? The gaps inside a letter are one
  // dot long, which settles it. With no gaps yet, trust the expected speed.
  const length = marks.length ? mean(marks) : priorUnit;
  const shortestGap = gaps.length ? Math.min(...gaps) : undefined;
  const misfit = (unit: number) =>
    Math.abs(Math.log(unit / priorUnit)) +
    (shortestGap && marks.length > 1 && !byHand
      ? Math.abs(Math.log(unit / shortestGap))
      : 0);
  const dots = misfit(length) <= misfit(length / 3);
  const unit = dots ? length : length / 3;
  return { unit, stretch: 0, cutoff: 2 * unit, dashRatio: undefined };
};

export interface DecodeOptions {
  /** Expected length of a dot in ms, used until the rhythm is clear. */
  priorUnit: number;
  /**
   * A learner is keying this. Their pauses say little about their speed, and
   * hesitating inside a letter should not end it.
   */
  byHand?: boolean;
}

const PATIENCE = 380;

/**
 * Turns timed marks into letters. It rereads the whole message each time, so an
 * early misread corrects itself once the sender's rhythm is clear.
 */
export const decode = (
  segments: Segment[],
  { priorUnit, byHand = false }: DecodeOptions,
): Decoded => {
  let clean = withoutGlitches(segments, 12);
  let timing = estimate(clean, priorUnit, byHand);
  clean = withoutGlitches(clean, 0.35 * timing.unit);
  timing = estimate(clean, priorUnit, byHand);

  const { unit, stretch, cutoff, dashRatio } = timing;
  const letterGap = byHand
    ? Math.max(PATIENCE, 2 * unit)
    : 2 * unit - stretch;

  // Word gaps are 7 dots by the book, but learners and slow-spaced practice
  // stretch them, so prefer whatever split the gaps themselves show.
  const between = clean
    .slice(0, -1)
    .filter((s) => !s.on && s.ms > letterGap && s.ms < 40 * unit)
    .map((s) => s.ms);
  const byGap = splitShortLong(between, 1.7);
  const bookWordGap = byHand ? 2.5 * letterGap : 5 * unit - stretch;
  const wordGap = byGap
    ? Math.max(3.6 * unit, (byGap.short + byGap.long) / 2)
    : between.length >= 3 && Math.min(...between) > bookWordGap
      ? 1.6 * mean(between)
      : bookWordGap;

  const tokens: Token[] = [];
  let pattern = '';
  clean.forEach((segment, i) => {
    if (segment.on) {
      pattern += segment.ms > cutoff ? '-' : '.';
      return;
    }
    if (segment.ms <= letterGap) return;
    if (pattern) tokens.push({ pattern, char: charFor(pattern) });
    pattern = '';
    if (segment.ms > wordGap && i < clean.length - 1) tokens.push({ space: true });
  });

  return { tokens, pending: pattern, unit, dashRatio };
};

/** Reads every mark as one letter, however long the pauses between them. */
export const patternByHand = (marks: number[], priorUnit: number): string => {
  const { cutoff } = estimate(
    marks.map((ms) => ({ on: true, ms })),
    priorUnit,
    true,
  );
  return marks.map((ms) => (ms > cutoff ? '-' : '.')).join('');
};

export const UNKNOWN = '□';

export const textOf = (tokens: Token[]): string =>
  tokens
    .map((token) => ('space' in token ? ' ' : (token.char ?? UNKNOWN)))
    .join('')
    .trim();

export interface Message {
  text: string;
  /** The sender opened with the start signal, so this is not stray noise. */
  started: boolean;
  /** The end signal has been heard. */
  ended: boolean;
}

/** Finds the message between the start and end signals, if they were sent. */
export const messageFrom = (tokens: Token[]): Message => {
  const isStart = (token: Token, i: number) =>
    'pattern' in token &&
    (token.pattern.endsWith(START_SIGNAL) ||
      // The opening dash is often lost while the listener finds the tone.
      (i === 0 && token.pattern === START_SIGNAL.slice(1)));
  let start = tokens.length - 1;
  while (start >= 0 && !isStart(tokens[start], start)) start--;
  const body = tokens.slice(start + 1);
  const end = body.findIndex(
    (token) => 'pattern' in token && token.pattern === END_SIGNAL,
  );
  return {
    text: textOf(end < 0 ? body : body.slice(0, end)),
    started: start >= 0,
    ended: end >= 0,
  };
};
