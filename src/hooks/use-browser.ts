'use client';

import { useSyncExternalStore } from 'react';
import { canBuzz } from '@/lib/device';

const never = () => () => {};

/**
 * False in the exported HTML and for the first render, true from then on. For
 * anything random or remembered, which can't be known when the page is built.
 */
export const useInBrowser = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** Whether this browser can make the phone vibrate. */
export const useCanBuzz = () =>
  useSyncExternalStore(
    never,
    () => canBuzz,
    () => false,
  );
