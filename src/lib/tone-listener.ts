import { Slicer } from './slicer';

const LOWEST = 400;
const STEP = 50;
const BINS = 17; // 400 to 1200 Hz
const WINDOW_S = 0.02;
const HOP_S = 0.005;

/**
 * Finds a steady tone in microphone samples and times when it is on and off.
 *
 * Every 5 ms it measures the strength of 17 pitches with the Goertzel
 * algorithm. Voices and clatter spread across many pitches at once, while a
 * Morse tone puts nearly all its energy in one, so "how much of the sound is
 * this single pitch" separates the two even when the room is loud.
 */
export class ToneListener {
  readonly slicer = new Slicer(15);
  /** 0 to 1, for the level meter. */
  level = 0;
  onChange?: (on: boolean) => void;

  private readonly window: Float32Array;
  private readonly coefficients: number[];
  private readonly hop: number;
  private readonly buffer: Float32Array;
  private readonly gain: number;
  private filled = 0;
  private carrier = -1;
  private peak = 0;
  private floor = 0;
  private quiet = 0;

  constructor(sampleRate: number) {
    const size = Math.round(sampleRate * WINDOW_S);
    this.hop = Math.round(sampleRate * HOP_S);
    this.buffer = new Float32Array(size);
    this.window = Float32Array.from(
      { length: size },
      (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)),
    );
    this.gain = 2 / this.window.reduce((sum, value) => sum + value, 0);
    this.coefficients = Array.from(
      { length: BINS },
      (_, k) =>
        2 * Math.cos((2 * Math.PI * (LOWEST + k * STEP)) / sampleRate),
    );
  }

  /** Pitch of the tone being followed, in Hz. */
  get frequency(): number | undefined {
    return this.carrier < 0 ? undefined : LOWEST + this.carrier * STEP;
  }

  push(samples: Float32Array) {
    let read = 0;
    while (read < samples.length) {
      const take = Math.min(this.buffer.length - this.filled, samples.length - read);
      this.buffer.set(samples.subarray(read, read + take), this.filled);
      this.filled += take;
      read += take;
      if (this.filled === this.buffer.length) {
        this.analyse();
        this.buffer.copyWithin(0, this.hop);
        this.filled -= this.hop;
      }
    }
  }

  reset() {
    this.slicer.clear();
    this.carrier = -1;
    this.peak = 0;
    this.quiet = 0;
  }

  private analyse() {
    const { buffer, window } = this;
    const power = this.coefficients.map((coefficient) => {
      let s1 = 0;
      let s2 = 0;
      for (let i = 0; i < buffer.length; i++) {
        const s0 = buffer[i] * window[i] + coefficient * s1 - s2;
        s2 = s1;
        s1 = s0;
      }
      return (s1 * s1 + s2 * s2 - coefficient * s1 * s2) * this.gain ** 2;
    });
    const total = power.reduce((sum, value) => sum + value, 0) + 1e-12;
    const around = (k: number) =>
      (power[k - 1] ?? 0) + power[k] + (power[k + 1] ?? 0);

    if (this.carrier < 0) {
      const k = power.indexOf(Math.max(...power));
      const amplitude = Math.sqrt(power[k]);
      if (
        around(k) / total > 0.72 &&
        amplitude > 2.5 * this.floor &&
        amplitude > 2e-4
      ) {
        this.carrier = k;
        this.peak = amplitude;
      }
    }

    let on = false;
    if (this.carrier >= 0) {
      const k = this.carrier;
      const amplitude = Math.sqrt(
        Math.max(power[k - 1] ?? 0, power[k], power[k + 1] ?? 0),
      );
      const purity = around(k) / total;
      this.peak =
        amplitude > this.peak
          ? this.peak + (amplitude - this.peak) * 0.3
          : this.peak * 0.9988; // fades over about 4 s
      const share = (amplitude - this.floor) / (this.peak - this.floor + 1e-9);
      on = this.slicer.on
        ? share > 0.42 && purity > 0.3
        : share > 0.55 && purity > 0.5;
      this.level = Math.max(0, Math.min(1, share)) * (on ? 1 : 0.4);
    } else {
      this.level = 0;
    }

    if (!on && !this.slicer.on) {
      const ambient = Math.sqrt(total / BINS);
      this.floor += (ambient - this.floor) * 0.02;
    }

    if (this.slicer.push(on, HOP_S * 1000)) this.onChange?.(this.slicer.on);

    // A blip that never became a mark, or a sender who has gone quiet.
    this.quiet = this.slicer.on || on ? 0 : this.quiet + HOP_S * 1000;
    if (this.quiet > (this.slicer.segments.length ? 6000 : 40)) {
      this.carrier = -1;
    }
  }
}
