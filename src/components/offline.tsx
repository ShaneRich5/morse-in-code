'use client';

import { useEffect } from 'react';

const base = process.env.NEXT_PUBLIC_BASE_PATH;

/** Keeps a copy of the site in the browser, so it opens without a connection. */
export const Offline = () => {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    // Missing in some in-app browsers.
    const worker = navigator.serviceWorker;
    if (!worker) return;
    // A new release asks whether this page is working before it takes over.
    const answer = ({ data, ports }: MessageEvent) => {
      if (data === 'alive?') ports[0]?.postMessage('yes');
    };
    worker.addEventListener('message', answer);
    worker.startMessages();
    // Refused in private windows and embedded previews, where being online is fine.
    worker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => {});
    return () => worker.removeEventListener('message', answer);
  }, []);
  return null;
};
