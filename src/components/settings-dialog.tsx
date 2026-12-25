'use client';

import type { RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { usePlayer } from '@/hooks/use-player';
import { settings } from '@/lib/store';

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  help?: string;
  onChange: (value: number) => void;
}

const Slider = ({
  id,
  label,
  value,
  unit,
  help,
  onChange,
  ...range
}: SliderProps) => (
  <div>
    <label htmlFor={id} className="flex justify-between gap-4 font-bold">
      {label}
      <span className="font-normal tabular-nums">
        {value} {unit}
      </span>
    </label>
    <input
      id={id}
      type="range"
      className="mt-1 h-9 w-full"
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      {...range}
    />
    {help && <p className="text-base leading-snug text-muted">{help}</p>}
  </div>
);

export const SettingsDialog = ({
  ref,
}: {
  ref: RefObject<HTMLDialogElement | null>;
}) => {
  const { wpm, pitch } = settings.use();
  const { say } = usePlayer();

  return (
    <dialog
      ref={ref}
      aria-labelledby="settings-title"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] border-2 border-foreground bg-background p-5 text-foreground backdrop:bg-flag-ink/70 sm:p-7"
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <h2 id="settings-title">Sound and speed</h2>
      <div className="mt-5 space-y-5">
        <Slider
          id="wpm"
          label="Speed"
          value={wpm}
          min={8}
          max={25}
          unit="words a minute"
          onChange={(value) => settings.set({ wpm: value })}
        />
        <Slider
          id="pitch"
          label="Pitch"
          value={pitch}
          min={400}
          max={1000}
          step={10}
          unit="Hz"
          onChange={(value) => settings.set({ pitch: value })}
        />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => ref.current?.close()}>Done</Button>
        <Button variant="outline" onClick={() => say('Paris')}>
          Hear a sample
        </Button>
      </div>
    </dialog>
  );
};
