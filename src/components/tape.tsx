'use client';

import { useEffect, useRef } from 'react';
import { useInBrowser } from '@/hooks/use-browser';
import { textToMorse } from '@/lib/morse';
import { tape } from '@/lib/tape';

const DOT = 9;
const HEIGHT = 40;

/** Everything the app sends or hears gets printed here as it happens. */
export const Tape = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const started = useInBrowser();

  useEffect(() => {
    const canvas = ref.current;
    const paint = canvas?.getContext('2d');
    if (!canvas || !paint) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const draw = () => {
      const width = canvas.clientWidth;
      const scale = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(width * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = HEIGHT * scale;
      }
      paint.setTransform(scale, 0, 0, scale, 0, 0);
      paint.clearRect(0, 0, width, HEIGHT);

      const { marks, position, concealed, moving } = tape.read();
      const head = Math.min(width - 28, width * 0.86);
      paint.fillStyle = '#0a1a5c';
      paint.globalAlpha = 0.28;
      paint.fillRect(head + 8, 0, 2, HEIGHT);
      paint.globalAlpha = 1;
      if (!concealed) {
        for (const { from, to = position } of marks) {
          const x = head - (position - from) * DOT;
          const length = Math.max(DOT, (to - from) * DOT);
          if (x + length < -DOT) continue;
          paint.beginPath();
          paint.roundRect(x, (HEIGHT - DOT) / 2, length, DOT, DOT / 2);
          paint.fill();
        }
      }
      if (moving && !still.matches) frame = requestAnimationFrame(draw);
    };

    if (tape.isBlank()) tape.print(textToMorse('Morse in Code'));

    const redraw = () => {
      cancelAnimationFrame(frame);
      draw();
    };
    const unsubscribe = tape.subscribe(redraw);
    const resize = new ResizeObserver(redraw);
    resize.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      resize.disconnect();
    };
  }, []);

  return (
    <div className="field-yellow relative border-b-4 border-flag-blue">
      <canvas ref={ref} aria-hidden="true" className="block h-10 w-full" />
      {/* Blank until the app starts, so it's the place to say it hasn't. */}
      {!started && (
        <p className="still-loading absolute inset-0 flex items-center px-4 text-base font-bold sm:px-6 md:px-10">
          <span className="when-slow">Still loading…</span>
          <span className="when-stuck">
            This didn’t finish loading. Please reload.
          </span>
        </p>
      )}
    </div>
  );
};
