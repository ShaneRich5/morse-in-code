import { describe, expect, it } from 'vitest';
import { decode, messageFrom, textOf, type Segment } from '../decoder';
import { messageTimeline, timelineFor, unitFor } from '../morse';
import { randomFrom, segmentsOf } from './simulate';

const read = (segments: Segment[], priorUnit = 100) =>
  textOf(decode([...segments, { on: false, ms: 5000 }], { priorUnit }).tokens);

describe('decoding', () => {
  it.each([5, 8, 12, 20, 30])('follows a sender at %i wpm', (wpm) => {
    const segments = segmentsOf(timelineFor('HELLO FROM ASTORIA 73', { wpm }));
    expect(read(segments)).toBe('HELLO FROM ASTORIA 73');
  });

  it('copes with uneven human timing', () => {
    const random = randomFrom(7);
    let right = 0;
    for (let i = 0; i < 50; i++) {
      const segments = segmentsOf(
        timelineFor('MEET ME AT NOON', { wpm: 11 }),
        (ms) => ms * (0.8 + 0.4 * random()),
      );
      if (read(segments) === 'MEET ME AT NOON') right++;
    }
    expect(right).toBeGreaterThanOrEqual(47);
  });

  it('undoes echo that stretches marks and eats gaps', () => {
    const segments = segmentsOf(timelineFor('THE TIDE IS OUT', { wpm: 12 })).map(
      ({ on, ms }) => ({ on, ms: ms + (on ? 45 : -45) }),
    );
    expect(read(segments)).toBe('THE TIDE IS OUT');
  });

  it('knows S from O when every mark is the same length', () => {
    expect(read(segmentsOf(timelineFor('S', { wpm: 9 })))).toBe('S');
    expect(read(segmentsOf(timelineFor('O', { wpm: 22 })))).toBe('O');
  });

  it('joins a mark that a crackle split', () => {
    const segments = segmentsOf(timelineFor('TEAM', { wpm: 12 }));
    const [first, ...rest] = segments;
    expect(
      read([
        { on: true, ms: 140 },
        { on: false, ms: 14 },
        { on: true, ms: first.ms - 154 },
        ...rest,
      ]),
    ).toBe('TEAM');
  });

  it('keeps stretched letter spacing from looking like word gaps', () => {
    const timeline = timelineFor('WATER', { wpm: 15, effectiveWpm: 6 });
    expect(read(segmentsOf(timeline), unitFor(15))).toBe('WATER');
  });

  it('shows the letter in progress', () => {
    const segments = segmentsOf(timelineFor('AR', { wpm: 12 })).slice(0, -2);
    const { tokens, pending } = decode(segments, { priorUnit: 100 });
    expect(textOf(tokens)).toBe('A');
    expect(pending).toBe('.-');
  });

  it('survives having nothing to read', () => {
    expect(decode([], { priorUnit: 100 }).tokens).toEqual([]);
  });
});

describe('finding the message', () => {
  const message = (segments: Segment[]) =>
    messageFrom(
      decode([...segments, { on: false, ms: 5000 }], { priorUnit: 100 }).tokens,
    );

  it('strips the start and end signals', () => {
    expect(message(segmentsOf(messageTimeline('HI SAM', 12)))).toEqual({
      text: 'HI SAM',
      started: true,
      ended: true,
    });
  });

  it('still finds the start when the first dash was missed', () => {
    const segments = segmentsOf(messageTimeline('LUNCH?', 12)).slice(2);
    expect(message(segments)).toMatchObject({ text: 'LUNCH?', started: true });
  });

  it('reads plain Morse from any other source', () => {
    expect(message(segmentsOf(timelineFor('CQ CQ', { wpm: 14 })))).toEqual({
      text: 'CQ CQ',
      started: false,
      ended: false,
    });
  });
});
