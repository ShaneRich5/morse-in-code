import { describe, expect, it } from 'vitest';
import {
  layOut,
  looksLikeMorse,
  morseToText,
  spoken,
  textToMorse,
  timelineFor,
  toSendable,
  widestWord,
} from '../morse';

describe('translating', () => {
  it('turns text into Morse with slashes between words', () => {
    expect(textToMorse('SOS now')).toBe('... --- ... / -. --- .--');
  });

  it('turns Morse back into text', () => {
    expect(morseToText('... --- ... / -. --- .--')).toBe('SOS NOW');
    expect(morseToText('•••  −−− •••')).toBe('SOS');
    expect(morseToText('.... .. ........')).toBe('HI□');
  });

  it('undoes the punctuation phones swap in while you type', () => {
    expect(morseToText('… —- …')).toBe('SOS');
    expect(morseToText('— / .-')).toBe('M A');
    expect(morseToText('•— —•••')).toBe('AB');
    expect(looksLikeMorse('… —- …')).toBe(true);
  });

  it('round-trips everything it can send', () => {
    const all = 'THE QUICK BROWN FOX, 0123456789 @ "HOME"? YES/NO: IT\'S-1=1!';
    expect(morseToText(textToMorse(all))).toBe(all);
  });

  it('keeps what Morse can say and drops the rest', () => {
    expect(toSendable('Café — it’s 5°')).toBe("CAFE - IT'S 5");
  });

  it('tells Morse from prose', () => {
    expect(looksLikeMorse('.- / -...')).toBe(true);
    expect(looksLikeMorse('well - ok.')).toBe(false);
    expect(looksLikeMorse('  ')).toBe(false);
  });

  it('measures the widest word in dots', () => {
    // S is 5 dots wide and O is 11, with 3 between letters.
    expect(widestWord('SOS')).toBe(5 + 3 + 11 + 3 + 5);
    expect(widestWord('I SOS I')).toBe(widestWord('sos'));
    expect(widestWord('')).toBe(0);
  });

  it('spells patterns the way operators say them', () => {
    expect(spoken('.-.')).toBe('di-dah-dit');
    expect(spoken('-')).toBe('dah');
  });
});

describe('timing', () => {
  it('makes PARIS 50 dots long, counting the word gap', () => {
    const { duration, unit } = timelineFor('PARIS', { wpm: 20 });
    expect(duration / unit + 7).toBeCloseTo(50);
  });

  it('stretches only the gaps to reach a slower overall speed', () => {
    const { marks } = timelineFor('PARIS P', { wpm: 18, effectiveWpm: 6 });
    // One word per 10 s at 6 wpm.
    const nextWord = marks.find((mark) => mark.charIndex === 6)!;
    expect(nextWord.start / 1000).toBeCloseTo(10, 0);
    expect(marks[0].end - marks[0].start).toBeCloseTo(1200 / 18);
  });

  it('ignores stray spaces at the ends', () => {
    const { marks, duration } = layOut([null, '.', null], { wpm: 12 });
    expect(marks).toHaveLength(1);
    expect(duration).toBeCloseTo(100);
  });
});
