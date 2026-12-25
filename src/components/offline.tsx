'use client';

import { useEffect } from 'react';

const base = process.env.NEXT_PUBLIC_BASE_PATH;

/** Keeps a copy of the site in the browser, so it opens without a connection. */
export const Offline = () => {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    // Refused in private windows and embedded previews, where being online is fine.
    navigator.serviceWorker
      ?.register(`${base}/sw.js`, { scope: `${base}/` })
      .catch(() => {});
  }, []);
  return null;
};
