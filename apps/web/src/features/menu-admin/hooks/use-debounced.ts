'use client';

import { useEffect, useState } from 'react';

/** Value that settles `delay` ms after the last change (search inputs). */
export function useDebounced<T>(value: T, delay = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => {
      setSettled(value);
    }, delay);
    return () => {
      clearTimeout(id);
    };
  }, [value, delay]);
  return settled;
}
