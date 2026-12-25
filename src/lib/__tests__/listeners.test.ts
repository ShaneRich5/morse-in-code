import { describe, expect, it } from 'vitest';
import { BuzzListener } from '../buzz-listener';
import { decode, messageFrom } from '../decoder';
import { messageTimeline, timelineFor, unitFor } from '../morse';
import { ToneListener } from '../tone-listener';
import { record, shake } from './simulate';

const hear = (samples: Float32Array, sampleRate = 48000) => {
  const listener = new ToneListener(sampleRate);
  for (let i = 0; i < samples.length; i += 1024) {
    listener.push(samples.subarray(i, i + 1024));
  }
  const segments = listener.slicer.all();
  return {
    ...messageFrom(decode(segments, { priorUnit: 100 }).tokens),
    marks: segments.filter((s) => s.on).length,
    frequency: listener.frequency,
  };
};

const TEXT = 'MEET AT THE PIER 7 PM';

describe('listening for a tone', () => {
  it.each([8, 12, 20])('reads a clear signal at %i wpm', (wpm) => {
    expect(hear(record(messageTimeline(TEXT, wpm)))).toMatchObject({
      text: TEXT,
      started: true,
      ended: true,
    });
  });

  it('works at 44.1 kHz too', () => {
    const samples = record(messageTimeline(TEXT, 12), { sampleRate: 44100 });
    expect(hear(samples, 44100).text).toBe(TEXT);
  });

  it('finds whatever pitch is being sent', () => {
    for (const pitch of [430, 575, 700, 1010, 1180]) {
      const samples = record(messageTimeline('SOS', 12), { pitch });
      expect(hear(samples).text).toBe('SOS');
    }
  });

  it('reads a faint signal', () => {
    const samples = record(messageTimeline(TEXT, 12), { volume: 0.004, noise: 0.001 });
    expect(hear(samples).text).toBe(TEXT);
  });

  it('reads through steady noise as loud as the tone', () => {
    const samples = record(messageTimeline(TEXT, 12), { volume: 0.05, noise: 0.035 });
    expect(hear(samples).text).toBe(TEXT);
  });

  it('reads through the echo of a bare room', () => {
    const samples = record(messageTimeline(TEXT, 12), { echo: 0.5, echoLevel: 0.5 });
    expect(hear(samples).text).toBe(TEXT);
  });

  it('reads over someone talking quietly', () => {
    const samples = record(messageTimeline(TEXT, 12), { volume: 0.1, voice: 0.03 });
    expect(hear(samples).text).toBe(TEXT);
  });

  it('hears nothing in an empty room', () => {
    const silence = { marks: [], duration: 8000, unit: 100 };
    expect(hear(record(silence, { noise: 0.02 })).marks).toBeLessThan(2);
  });

  it('reads two messages in a row at different speeds', () => {
    const listener = new ToneListener(48000);
    const texts = [];
    for (const [text, wpm] of [['FIRST', 12], ['SECOND', 20]] as const) {
      listener.push(record(messageTimeline(text, wpm)));
      const { tokens } = decode(listener.slicer.all(), { priorUnit: 100 });
      texts.push(messageFrom(tokens).text);
      listener.reset();
    }
    expect(texts).toEqual(['FIRST', 'SECOND']);
  });
});

describe('listening for a buzz', () => {
  const feel = (samples: ReturnType<typeof shake>) => {
    const listener = new BuzzListener();
    samples.forEach(({ time, reading }) => listener.push(time, reading));
    const segments = listener.slicer.all();
    return messageFrom(decode(segments, { priorUnit: unitFor(5) }).tokens);
  };

  it.each([150, 163, 171, 205])('reads a %i Hz motor', (motor) => {
    expect(feel(shake(messageTimeline('HI SAM', 5), { motor })).text).toBe('HI SAM');
  });

  it('stays quiet on a still table', () => {
    const still = { ...timelineFor('E', { wpm: 5 }), marks: [], duration: 6000 };
    expect(feel(shake(still)).text).toBe('');
  });
});
