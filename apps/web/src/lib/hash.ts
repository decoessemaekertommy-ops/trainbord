import { useEffect, useRef } from 'react';
/** Calls `hit` when the address points at one of these parts ("#reminders"): on arrival and after a tap on a link. */
export function useHash(ids: string[], hit: (id: string) => void) {
  const f = useRef(hit), key = ids.join();
  useEffect(() => { f.current = hit; });
  useEffect(() => {
    let last = '';
    const look = () => { const h = window.location.hash.slice(1); if (h !== last && h && key.split(',').includes(h)) f.current(h); last = h; };
    // a link of the app changes the address without a hashchange event: look again just after a tap
    const tap = () => { setTimeout(look, 150); };
    const change = () => { last = ''; look(); };
    look(); window.addEventListener('hashchange', change); document.addEventListener('click', tap);
    return () => { window.removeEventListener('hashchange', change); document.removeEventListener('click', tap); };
  }, [key]);
}
