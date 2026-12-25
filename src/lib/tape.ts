/**
 * The paper tape across the top of the app. Like a real telegraph register, the
 * paper only runs while a signal is coming in, and stops shortly after.
 */
export interface TapeMark {
  from: number;
  /** Undefined while the mark is still being made. */
  to?: number;
}

const RUN_ON = 6; // dots of blank paper after the last mark

const createTape = () => {
  let marks: TapeMark[] = [];
  let position = 0;
  let last = 0;
  let stopAt = 0;
  let unit = 100;
  let concealed = false;
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((listener) => listener());

  const advance = () => {
    const now = performance.now();
    const running =
      marks.length > 0 && marks[marks.length - 1].to === undefined;
    const next = position + (now - last) / unit;
    position = running ? next : Math.min(next, Math.max(stopAt, position));
    last = now;
  };

  return {
    isBlank: () => marks.length === 0,
    /** Prints the start of a mark. `dot` is the length of one dot in ms. */
    down(dot = unit) {
      advance();
      unit = dot;
      marks = [...marks.slice(-80), { from: position }];
      changed();
    },
    up() {
      advance();
      const mark = marks[marks.length - 1];
      if (!mark || mark.to !== undefined) return;
      mark.to = position;
      stopAt = position + RUN_ON;
      changed();
    },
    /** Prints finished Morse at once, for the tape's resting state. */
    print(pattern: string) {
      marks = [];
      position = 0;
      for (const symbol of pattern) {
        if (symbol === ' ' || symbol === '/') {
          position += 2;
          continue;
        }
        const from = position;
        position += symbol === '-' ? 3 : 1;
        marks.push({ from, to: position });
        position += 1;
      }
      stopAt = position;
      changed();
    },
    /** Keeps the marks blank so that the tape cannot give an answer away. */
    conceal(value: boolean) {
      if (value === concealed) return;
      if (value) marks = [];
      concealed = value;
      changed();
    },
    read() {
      advance();
      const last = marks[marks.length - 1];
      return {
        marks,
        position,
        concealed,
        moving: !!last && (last.to === undefined || position < stopAt),
      };
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
};

export const tape = createTape();
