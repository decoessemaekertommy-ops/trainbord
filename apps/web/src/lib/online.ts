'use client';
import { useEffect, useState } from 'react';

/** Is there a connection right now (as the browser sees it)? Updates when it changes. */
export function useOnline(): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const set = () => setOn(navigator.onLine);
    set();
    window.addEventListener('online', set);
    window.addEventListener('offline', set);
    return () => { window.removeEventListener('online', set); window.removeEventListener('offline', set); };
  }, []);
  return on;
}
