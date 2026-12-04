import { useEffect, useLayoutEffect } from 'react';

/**
 * Layout effects touch the DOM, so they are skipped during server rendering.
 * Client-side they run before paint, which lets cached data replace a skeleton
 * without a visible flash.
 */
export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;
