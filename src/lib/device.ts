/** Everything that depends on what this phone and browser will allow. */

declare global {
  interface Navigator {
    audioSession?: { type: string };
  }
  interface Document {
    featurePolicy?: { allowsFeature: (feature: string) => boolean };
  }
}

/** Only Chrome-family browsers on Android have a motor a page can reach. */
export const canBuzz =
  typeof navigator !== 'undefined' &&
  typeof navigator.vibrate === 'function' &&
  /Android/i.test(navigator.userAgent);

/** One mark at a time: browsers cut off long vibration patterns. */
export const buzzFor = (ms: number) => {
  if (canBuzz && ms > 0) navigator.vibrate(Math.round(ms));
};

export const stopBuzz = () => {
  if (canBuzz) navigator.vibrate(0);
};

/** A problem to show as it is, saying what happened and what to do. */
export class DeviceError extends Error {}

const blockedByFrame = (feature: string) =>
  document.featurePolicy?.allowsFeature(feature) === false;

const CAPTURE = `
registerProcessor('capture', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(1024);
    this.size = 0;
  }
  process([[samples]]) {
    if (!samples) return true;
    this.block.set(samples, this.size);
    this.size += samples.length;
    if (this.size >= this.block.length) {
      this.port.postMessage(this.block.slice());
      this.size = 0;
    }
    return true;
  }
});`;

export const openMicrophone = async (
  onStart: (sampleRate: number) => (samples: Float32Array) => void,
): Promise<() => void> => {
  if (blockedByFrame('microphone')) {
    throw new DeviceError(
      'This preview can’t use the microphone. Open the app on its own page to listen.',
    );
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DeviceError(
      'This browser can’t reach a microphone here. Try Safari or Chrome over https.',
    );
  }
  if (navigator.audioSession) navigator.audioSession.type = 'play-and-record';

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // These clean up speech by removing steady tones, which is all Morse is.
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : '';
    throw new DeviceError(
      name === 'NotFoundError'
        ? 'No microphone found on this device.'
        : name === 'NotReadableError'
          ? 'Another app is using the microphone. Close it, then start listening again.'
          : 'Microphone access is off for this site. Allow it in your browser’s site settings, then start listening again.',
    );
  }

  const audio = new AudioContext();
  await audio.resume();
  const source = audio.createMediaStreamSource(stream);
  const onSamples = onStart(audio.sampleRate);
  let tap: AudioNode;
  try {
    const url = URL.createObjectURL(
      new Blob([CAPTURE], { type: 'text/javascript' }),
    );
    await audio.audioWorklet.addModule(url).finally(() => {
      URL.revokeObjectURL(url);
    });
    const node = new AudioWorkletNode(audio, 'capture');
    node.port.onmessage = ({ data }) => onSamples(data);
    tap = node;
  } catch {
    // Older browsers, and pages that forbid worklets from blobs.
    const node = audio.createScriptProcessor(1024, 1, 1);
    node.onaudioprocess = ({ inputBuffer }) =>
      onSamples(inputBuffer.getChannelData(0).slice());
    tap = node;
  }
  // Browsers only process audio that leads somewhere, so lead it to silence.
  const mute = audio.createGain();
  mute.gain.value = 0;
  source.connect(tap).connect(mute).connect(audio.destination);

  return () => {
    stream.getTracks().forEach((track) => track.stop());
    void audio.close();
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  };
};

type MotionPermission = { requestPermission?: () => Promise<string> };

export const openMotionSensor = async (
  onReading: (time: number, reading: [number, number, number]) => void,
): Promise<() => void> => {
  if (blockedByFrame('accelerometer')) {
    throw new DeviceError(
      'This preview can’t use the motion sensor. Open the app on its own page to listen.',
    );
  }
  if (typeof DeviceMotionEvent === 'undefined') {
    throw new DeviceError('This browser can’t read a motion sensor.');
  }
  const { requestPermission } = DeviceMotionEvent as unknown as MotionPermission;
  if (requestPermission) {
    const answer = await requestPermission
      .call(DeviceMotionEvent)
      .catch(() => 'denied');
    if (answer !== 'granted') {
      throw new DeviceError(
        'Motion access is off for this site. Reload the page and allow it to feel for a buzz.',
      );
    }
  }

  return new Promise((resolve, reject) => {
    const close = () => window.removeEventListener('devicemotion', handle);
    const timer = setTimeout(() => {
      close();
      reject(
        new DeviceError(
          'No motion sensor found. Feeling for a buzz needs a phone or tablet.',
        ),
      );
    }, 1500);
    const handle = (event: DeviceMotionEvent) => {
      const { x, y, z } = event.accelerationIncludingGravity ?? {};
      if (x == null || y == null || z == null) return;
      clearTimeout(timer);
      resolve(close);
      onReading(event.timeStamp, [x, y, z]);
    };
    window.addEventListener('devicemotion', handle);
  });
};

/** Stops the screen from sleeping part-way through a message. */
export const keepAwake = (): (() => void) => {
  let lock: WakeLockSentinel | undefined;
  let released = false;
  navigator.wakeLock
    ?.request('screen')
    .then((sentinel) => {
      lock = sentinel;
      if (released) void lock.release();
    })
    .catch(() => {});
  return () => {
    released = true;
    void lock?.release();
  };
};
