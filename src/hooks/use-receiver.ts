'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { stopPlaying } from '@/lib/audio';
import { BuzzListener } from '@/lib/buzz-listener';
import { decode, messageFrom, UNKNOWN } from '@/lib/decoder';
import {
  DeviceError,
  keepAwake,
  openMicrophone,
  openMotionSensor,
} from '@/lib/device';
import { unitFor } from '@/lib/morse';
import { tape } from '@/lib/tape';
import { ToneListener } from '@/lib/tone-listener';

export type Channel = 'sound' | 'buzz';

export const SPEEDS = { slow: 8, steady: 12, fast: 18, light: 7, buzz: 5 };

export interface Received {
  id: number;
  text: string;
  at: Date;
}

interface Live {
  text: string;
  pending: string;
  /** Opened with the start signal, so it came from this app or an operator. */
  started: boolean;
  hearing: boolean;
  wpm?: number;
  frequency?: number;
  level: number;
}

const NOTHING: Live = {
  text: '',
  pending: '',
  started: false,
  hearing: false,
  level: 0,
};

/** Noise decodes into scraps, mostly codes that don't exist. */
const worthKeeping = (text: string, started: boolean) => {
  const letters = text.replace(/\s/g, '');
  const known = letters.split(UNKNOWN).join('').length;
  return started ? known > 0 : known > 1 && known / letters.length > 0.7;
};

let nextId = 1;

export const useReceiver = () => {
  const [status, setStatus] = useState<'off' | 'opening' | 'on'>('off');
  const [problem, setProblem] = useState<string>();
  const [live, setLive] = useState<Live>(NOTHING);
  const [messages, setMessages] = useState<Received[]>([]);
  const close = useRef<() => void>(undefined);
  const session = useRef(0);

  const stop = useCallback(() => {
    session.current++;
    close.current?.();
    close.current = undefined;
    setStatus('off');
    setLive(NOTHING);
  }, []);
  useEffect(() => stop, [stop]);

  const start = useCallback(
    async (channel: Channel) => {
      stop();
      stopPlaying();
      const mine = session.current;
      setProblem(undefined);
      setStatus('opening');

      const priorUnit = unitFor(
        channel === 'sound' ? SPEEDS.steady : SPEEDS.buzz,
      );
      const buzz = new BuzzListener();
      let listener: ToneListener | BuzzListener = buzz;
      let closeDevice: () => void;
      try {
        closeDevice =
          channel === 'sound'
            ? await openMicrophone((sampleRate) => {
                const tone = new ToneListener(sampleRate);
                listener = tone;
                return (samples) => tone.push(samples);
              })
            : await openMotionSensor((time, reading) =>
                buzz.push(time, reading),
              );
      } catch (error) {
        if (mine !== session.current) return;
        setStatus('off');
        setProblem(
          error instanceof DeviceError
            ? error.message
            : 'Listening didn’t start. Reload the page and try again.',
        );
        return;
      }
      if (mine !== session.current) return closeDevice();

      let unit = priorUnit;
      listener.onChange = (on) => (on ? tape.down(unit) : tape.up());

      const look = () => {
        const { slicer } = listener;
        const segments = slicer.all();
        const decoded = decode(segments, { priorUnit });
        const { text, started, ended } = messageFrom(decoded.tokens);
        unit = decoded.unit;

        const patience = started ? 8000 : Math.max(5000, 20 * unit);
        if (ended || slicer.silence > patience || segments.length > 1500) {
          if (worthKeeping(text, started)) {
            const message = { id: nextId++, text, at: new Date() };
            setMessages((all) => [message, ...all].slice(0, 20));
          }
          listener.reset();
          setLive(NOTHING);
          return;
        }
        setLive({
          text,
          pending: decoded.pending,
          started,
          hearing: segments.length > 0,
          wpm: segments.length > 6 ? Math.round(1200 / unit) : undefined,
          frequency:
            listener instanceof ToneListener ? listener.frequency : undefined,
          level: listener.level,
        });
      };

      const timer = setInterval(look, 80);
      const letSleep = keepAwake();
      close.current = () => {
        clearInterval(timer);
        letSleep();
        closeDevice();
        tape.up();
      };
      setStatus('on');
    },
    [stop],
  );

  const forget = useCallback(() => setMessages([]), []);

  return { status, problem, live, messages, start, stop, forget };
};
