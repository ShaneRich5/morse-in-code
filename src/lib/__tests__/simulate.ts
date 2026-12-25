import type { Segment } from '../decoder';
import type { Timeline } from '../morse';

/** Repeatable randomness, so a failing test fails every time. */
export const randomFrom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const normal = (random: () => number) =>
  Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

export const segmentsOf = (
  { marks }: Timeline,
  jitter: (ms: number) => number = (ms) => ms,
): Segment[] =>
  marks.flatMap((mark, i) => {
    const on = { on: true, ms: jitter(mark.end - mark.start) };
    const next = marks[i + 1];
    return next ? [on, { on: false, ms: jitter(next.start - mark.end) }] : [on];
  });

interface Room {
  pitch?: number;
  volume?: number;
  /** RMS of white noise, on the same scale as `volume`. */
  noise?: number;
  /** Seconds for echoes to die away, and how loud they are. */
  echo?: number;
  echoLevel?: number;
  /** Loudness of a voice-like buzz of harmonics with syllables. */
  voice?: number;
  sampleRate?: number;
  seed?: number;
}

/** What a microphone across the room would record. */
export const record = (
  { marks, duration }: Timeline,
  {
    pitch = 800,
    volume = 0.1,
    noise = 0.002,
    echo = 0,
    echoLevel = 0.5,
    voice = 0,
    sampleRate = 48000,
    seed = 1,
  }: Room = {},
): Float32Array => {
  const random = randomFrom(seed);
  const lead = 0.7 * sampleRate;
  const ms = sampleRate / 1000;
  const out = new Float32Array(Math.round(lead + duration * ms + 1.5 * sampleRate));
  const ramp = 5 * ms;
  for (const { start, end } of marks) {
    const from = Math.round(lead + start * ms);
    const to = Math.round(lead + end * ms);
    for (let i = from; i < to; i++) {
      const edge = Math.min(1, (i - from) / ramp, (to - i) / ramp);
      out[i] = volume * edge * Math.sin((2 * Math.PI * pitch * i) / sampleRate);
    }
  }
  if (echo) {
    const dry = out.slice();
    for (let tap = 0; tap < 60; tap++) {
      const delay = (0.004 + random() * echo) * sampleRate;
      const strength =
        (echoLevel / Math.sqrt(12)) *
        Math.exp((-6.9 * delay) / sampleRate / echo) *
        (random() < 0.5 ? -1 : 1);
      const offset = Math.round(delay);
      for (let i = offset; i < out.length; i++) {
        out[i] += strength * dry[i - offset];
      }
    }
  }
  for (let i = 0; i < out.length; i++) {
    out[i] += noise * normal(random);
    if (voice) {
      const t = i / sampleRate;
      const hum = 140 + 25 * Math.sin(2 * Math.PI * 0.7 * t);
      const syllable = Math.max(0, Math.sin(2 * Math.PI * 3.1 * t));
      for (let h = 1; h < 12; h++) {
        out[i] += ((voice * syllable) / h) * Math.sin(2 * Math.PI * hum * h * t);
      }
    }
  }
  return out;
};

/** What a phone's motion sensor reports while a touching phone buzzes. */
export const shake = (
  { marks, duration }: Timeline,
  { strength = 0.6, motor = 163, rate = 60, noise = 0.02, seed = 1 } = {},
): { time: number; reading: [number, number, number] }[] => {
  const random = randomFrom(seed);
  const lead = 1200;
  const samples = [];
  let force = 0;
  let time = 0;
  while (time < lead + duration + 2000) {
    const step = 1000 / rate + (random() - 0.5) * 2;
    time += step;
    const now = time - lead;
    const on = marks.some((mark) => now >= mark.start && now < mark.end);
    // Motors take a moment to spin up and down.
    force += ((on ? strength : 0) - force) * (1 - Math.exp(-step / 30));
    const swing = force * Math.sin((2 * Math.PI * motor * time) / 1000);
    samples.push({
      time,
      reading: [
        0.1 + swing + noise * normal(random),
        0.2 + 0.5 * swing + noise * normal(random),
        9.8 + 0.3 * swing + noise * normal(random),
      ] as [number, number, number],
    });
  }
  return samples;
};
