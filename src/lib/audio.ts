import { buzzFor, stopBuzz } from './device';
import type { Mark, Timeline } from './morse';
import { tape } from './tape';

let context: AudioContext | undefined;

/** Call from a tap or key press: browsers keep pages silent until one. */
export const wakeAudio = (): AudioContext => {
  // Lets iPhones play sound with the ring switch set to silent.
  if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
    navigator.audioSession.type = 'playback';
  }
  context ??= new AudioContext();
  if (context.state !== 'running') void context.resume();
  return context;
};

export const audioIsAwake = () => context?.state === 'running';

const RAMP = 0.005; // fade each mark in and out so that it doesn't click

export interface PlayOptions {
  pitch: number;
  sound?: boolean;
  buzz?: boolean;
  volume?: number;
  onMark?: (on: boolean, mark: Mark, index: number) => void;
}

export interface Playback {
  /** True if it played to the end, false if it was stopped or blocked. */
  done: Promise<boolean>;
  stop: () => void;
}

let current: Playback | undefined;

/** Plays a timeline as sound, buzzes and tape marks. Stops any other. */
export const play = (
  { marks, duration, unit }: Timeline,
  { pitch, sound = true, buzz = false, volume = 0.6, onMark }: PlayOptions,
): Playback => {
  current?.stop();

  let finish: (completed: boolean) => void = () => {};
  const done = new Promise<boolean>((resolve) => (finish = resolve));
  let frame = 0;
  let stopped = false;
  let silence = () => {};
  let index = 0;
  let on = false;

  const release = () => {
    if (!on) return;
    on = false;
    tape.up();
    onMark?.(false, marks[index], index);
  };

  const end = (completed: boolean) => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    silence();
    release();
    if (!completed) stopBuzz();
    if (current === playback) current = undefined;
    finish(completed);
  };

  const run = (clock: () => number) => {
    const step = () => {
      if (stopped) return;
      const now = clock();
      while (index < marks.length) {
        const mark = marks[index];
        if (!on && now >= mark.start) {
          on = true;
          tape.down(unit);
          if (buzz) buzzFor(mark.end - now);
          onMark?.(true, mark, index);
        }
        if (now < mark.end) break;
        release();
        index++;
      }
      if (now >= duration + 60) return end(true);
      frame = requestAnimationFrame(step);
    };
    step();
  };

  const startSound = async () => {
    const audio = wakeAudio();
    if (audio.state !== 'running') {
      await Promise.race([
        audio.resume().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (stopped) return;
    if (audio.state !== 'running') return end(false);

    const begin = audio.currentTime + 0.08;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = pitch;
    gain.gain.value = 0;
    for (const { start, end: finishAt } of marks) {
      const from = begin + start / 1000;
      const to = begin + finishAt / 1000;
      gain.gain.setValueAtTime(0, from);
      gain.gain.linearRampToValueAtTime(volume, from + RAMP);
      gain.gain.setValueAtTime(volume, to - RAMP);
      gain.gain.linearRampToValueAtTime(0, to);
    }
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(begin);
    oscillator.stop(begin + duration / 1000 + 0.05);
    silence = () => {
      gain.gain.cancelScheduledValues(audio.currentTime);
      gain.gain.setTargetAtTime(0, audio.currentTime, 0.004);
      oscillator.stop(audio.currentTime + 0.04);
    };
    const heard = begin + (audio.outputLatency || 0);
    run(() => (audio.currentTime - heard) * 1000);
  };

  const playback: Playback = { done, stop: () => end(false) };
  current = playback;
  if (sound) {
    void startSound();
  } else {
    const begin = performance.now() + 80;
    run(() => performance.now() - begin);
  }
  return playback;
};

export const stopPlaying = () => current?.stop();

/** A tone that sounds for as long as a key is held. */
export const openTone = (pitch: number, volume = 0.6) => {
  const audio = wakeAudio();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = pitch;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(volume, audio.currentTime, 0.003);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  return () => {
    gain.gain.cancelScheduledValues(audio.currentTime);
    gain.gain.setTargetAtTime(0, audio.currentTime, 0.004);
    oscillator.stop(audio.currentTime + 0.05);
  };
};
