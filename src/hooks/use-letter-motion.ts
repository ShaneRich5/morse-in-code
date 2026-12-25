'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { follow, lettersOf } from '@/lib/letters';

const FADE = 180;
const GLIDE = 340;
const EASE = 'cubic-bezier(0.3, 0.55, 0.25, 1)';
/** However much is pasted at once, the last letter starts within this long. */
const CASCADE = 450;

/** Follows letters as text is edited, holding on to removed ones as they fade. */
export const useLetters = (text: string) => {
  const [state, setState] = useState(() => lettersOf(text));
  const current = state.text === text ? state : follow(state, text);
  if (current !== state) setState(current);

  const { letters, leaving } = current;
  useEffect(() => {
    if (!leaving.length) return;
    const timer = setTimeout(
      () => setState((latest) => ({ ...latest, leaving: [] })),
      FADE + 40,
    );
    return () => clearTimeout(timer);
  }, [leaving]);

  return { letters, leaving };
};

interface Place {
  x: number;
  y: number;
  height: number;
}

/** A letter on its way: how far from home it set off, and at what size. */
interface Glide {
  x: number;
  y: number;
  scale: number;
  animation: Animation;
}

/**
 * Where a glide has got to. Worked out from its timing, not read from the page,
 * because a letter that moves to another word gets a new element part-way.
 */
const midway = (glide?: Glide) => {
  const progress = glide?.animation.effect?.getComputedTiming().progress;
  if (!glide || progress == null) return { x: 0, y: 0, scale: 1 };
  const left = 1 - progress;
  return {
    x: glide.x * left,
    y: glide.y * left,
    scale: 1 + (glide.scale - 1) * left,
  };
};

const placeOf = (element: HTMLElement): Place => ({
  x: element.offsetLeft,
  y: element.offsetTop,
  height: element.offsetHeight,
});

const all = (root: HTMLElement, selector: string) => [
  ...root.querySelectorAll<HTMLElement>(selector),
];

/**
 * Moves letters inside `container` whenever `changes` do. It looks for:
 * - `data-letter`: glides to its new place, or is drawn in if it's new
 * - `data-letter` with `data-hidden`: holds its place, and is drawn when shown
 * - `data-leaving`: fades where it last stood
 */
export const useLetterMotion = (
  container: RefObject<HTMLElement | null>,
  changes: unknown[],
) => {
  const places = useRef(new Map<string, Place>());
  const drawn = useRef(new Set<string>());
  const glides = useRef(new Map<string, Glide>());

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = new Set<string>();

    for (const element of all(root, '[data-leaving]')) {
      const id = element.dataset.leaving!;
      seen.add(id);
      const place = places.current.get(id);
      if ('pinned' in element.dataset || !place) continue;
      element.dataset.pinned = '';
      const { x, y } = midway(glides.current.get(id));
      element.style.left = `${place.x + x}px`;
      element.style.top = `${place.y + y}px`;
      if (still || !drawn.current.has(id)) continue;
      element.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: FADE,
        easing: 'ease-out',
      });
    }

    // Read every position before moving anything, so the browser only has to
    // work out the layout once.
    const letters = all(root, '[data-letter]').map((element) => {
      const id = element.dataset.letter!;
      return {
        element,
        id,
        place: placeOf(element),
        before: places.current.get(id),
        glide: glides.current.get(id),
        hidden: 'hidden' in element.dataset,
      };
    });

    const fresh: HTMLElement[] = [];
    for (const { element, id, place, before, glide, hidden } of letters) {
      seen.add(id);
      places.current.set(id, place);
      if (hidden) {
        drawn.current.delete(id);
        continue;
      }
      if (!drawn.current.has(id)) {
        drawn.current.add(id);
        fresh.push(element);
        continue;
      }
      if (!before || still) continue;

      const settled =
        before.x === place.x &&
        before.y === place.y &&
        before.height === place.height;
      const moving = glide?.animation.playState === 'running';
      const sameElement =
        (glide?.animation.effect as KeyframeEffect | null)?.target === element;
      if (settled && (!moving || sameElement)) continue;

      // Carry on from wherever it is now, so an interruption doesn't show.
      const now = midway(glide);
      const x = before.x + now.x - place.x;
      const y = before.y + now.y - place.y;
      const scale = (before.height * now.scale) / place.height;
      glide?.animation.cancel();
      const animation = element.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(${scale})` },
          { transform: 'none' },
        ],
        { duration: GLIDE, easing: EASE },
      );
      glides.current.set(id, { x, y, scale, animation });
    }

    if (!still) {
      const step = Math.min(30, CASCADE / fresh.length);
      fresh.forEach((element, i) => {
        all(element, '[data-mark]').forEach((mark, j) =>
          mark.animate(
            [
              { clipPath: 'inset(0 100% 0 0 round 99px)' },
              { clipPath: 'inset(0 0 0 0 round 99px)' },
            ],
            {
              duration: mark.dataset.mark === '-' ? 220 : 120,
              delay: i * step + j * 45,
              easing: 'ease-out',
              fill: 'backwards',
            },
          ),
        );
        all(element, '[data-name]').forEach((name) =>
          name.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 240,
            delay: i * step + 60,
            easing: 'ease-out',
            fill: 'backwards',
          }),
        );
      });
    }

    for (const id of places.current.keys()) {
      if (seen.has(id)) continue;
      places.current.delete(id);
      drawn.current.delete(id);
      glides.current.delete(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, changes);

  // Resizing the window moves letters too, which isn't something to animate.
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const observer = new ResizeObserver(() => {
      for (const element of all(root, '[data-letter]')) {
        places.current.set(element.dataset.letter!, placeOf(element));
      }
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [container]);
};
