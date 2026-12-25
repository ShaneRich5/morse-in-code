'use client';

import { useState, type RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { useCanBuzz } from '@/hooks/use-browser';
import { useInstall } from '@/hooks/use-install';
import { usePlayer } from '@/hooks/use-player';
import { progress, settings } from '@/lib/store';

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
  const { wpm, lessonWpm, pitch, buzz } = settings.use();
  const { say } = usePlayer();
  const canBuzz = useCanBuzz();
  const install = useInstall();
  const [erasing, setErasing] = useState(false);

  return (
    <dialog
      ref={ref}
      aria-labelledby="settings-title"
      className="m-auto w-[min(30rem,calc(100vw-2rem))] border-2 border-foreground bg-background p-5 text-foreground backdrop:bg-flag-ink/70 sm:p-7"
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      onClose={() => setErasing(false)}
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
          onChange={(value) =>
            settings.set({ wpm: value, lessonWpm: Math.min(lessonWpm, value) })
          }
        />
        <Slider
          id="lesson-wpm"
          label="Speed in lessons"
          value={lessonWpm}
          min={3}
          max={wpm}
          unit="words a minute"
          help="Letters stay just as quick. Lower leaves more time to think between them."
          onChange={(value) => settings.set({ lessonWpm: value })}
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
        {canBuzz && (
          <label className="flex min-h-11 items-center gap-3 font-bold">
            <input
              type="checkbox"
              className="size-6"
              checked={buzz}
              onChange={(event) => settings.set({ buzz: event.target.checked })}
            />
            Buzz along with the sound
          </label>
        )}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => ref.current?.close()}>Done</Button>
        <Button variant="outline" onClick={() => say('Paris')}>
          Hear a sample
        </Button>
        {install && (
          <Button variant="outline" onClick={install}>
            Install the app
          </Button>
        )}
      </div>
      <div className="mt-5 border-t-2 border-foreground/20 pt-3">
        {erasing ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="w-full">
              Erase every finished lesson and score? This can’t be undone.
            </p>
            <Button
              variant="outline"
              className="border-wrong text-wrong"
              onClick={() => {
                progress.set({ finished: [], chars: {} });
                setErasing(false);
              }}
            >
              Erase progress
            </Button>
            <Button variant="ghost" onClick={() => setErasing(false)}>
              Keep it
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            className="-ml-5"
            onClick={() => setErasing(true)}
          >
            Erase progress
          </Button>
        )}
      </div>
    </dialog>
  );
};
