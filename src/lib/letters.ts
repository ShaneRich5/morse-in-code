/** One character on screen. Its id stays the same while the text around it changes. */
export interface Letter {
  id: number;
  char: string;
}

export interface Letters {
  text: string;
  letters: Letter[];
  /** Just removed, and still fading out. */
  leaving: Letter[];
  nextId: number;
}

export const lettersOf = (text: string): Letters => ({
  text,
  letters: text.split('').map((char, id) => ({ id, char })),
  leaving: [],
  nextId: text.length,
});

/**
 * Moves on to new text, working out which letters stayed, came and went. An
 * edit touches one stretch of a sentence, so whatever matches at the start and
 * the end is the same letters as before.
 */
export const follow = (before: Letters, text: string): Letters => {
  const { letters } = before;
  const shortest = Math.min(letters.length, text.length);
  let start = 0;
  while (start < shortest && letters[start].char === text[start]) start++;
  let end = 0;
  while (
    end < shortest - start &&
    letters[letters.length - 1 - end].char === text[text.length - 1 - end]
  ) {
    end++;
  }

  const added = text
    .slice(start, text.length - end)
    .split('')
    .map((char, i) => ({ id: before.nextId + i, char }));
  const removed = letters.slice(start, letters.length - end);

  return {
    text,
    letters: [
      ...letters.slice(0, start),
      ...added,
      ...letters.slice(letters.length - end),
    ],
    leaving: [...before.leaving, ...removed.filter(({ char }) => char !== ' ')],
    nextId: before.nextId + added.length,
  };
};
