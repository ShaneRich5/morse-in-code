import { describe, expect, it } from 'vitest';
import { follow, lettersOf, type Letters } from '../letters';

const ids = ({ letters }: Letters) => letters.map(({ id }) => id);
const text = ({ letters }: Letters) => letters.map(({ char }) => char).join('');

describe('following letters through an edit', () => {
  it('keeps everything already there when typing at the end', () => {
    const after = follow(lettersOf('SO'), 'SOS');
    expect(ids(after)).toEqual([0, 1, 2]);
    expect(after.leaving).toEqual([]);
  });

  it('keeps both sides of a letter typed in the middle', () => {
    const after = follow(lettersOf('MET ME'), 'MEET ME');
    expect(text(after)).toBe('MEET ME');
    expect(ids(after)).toEqual([0, 1, 6, 2, 3, 4, 5]);
  });

  it('remembers what was deleted, so that it can fade', () => {
    const after = follow(lettersOf('HELLO'), 'HEO');
    expect(ids(after)).toEqual([0, 1, 4]);
    expect(after.leaving.map(({ id }) => id)).toEqual([2, 3]);
  });

  it('gives a replacement sentence new letters', () => {
    const after = follow(lettersOf('ABC'), 'XY Z');
    expect(ids(after)).toEqual([3, 4, 5, 6]);
    expect(after.leaving).toHaveLength(3);
  });

  it('does not fade spaces, which were never drawn', () => {
    expect(follow(lettersOf('A B'), '').leaving).toHaveLength(2);
  });

  it('never reuses an id while editing back and forth', () => {
    let state = lettersOf('AB');
    for (const next of ['A', 'AB', 'A', 'AC', '', 'AB']) {
      state = follow(state, next);
      expect(text(state)).toBe(next);
      const all = [...state.letters, ...state.leaving].map(({ id }) => id);
      expect(new Set(all).size).toBe(all.length);
    }
  });
});
