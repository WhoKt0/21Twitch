import { useCallback, useState } from 'react';

const STORAGE_KEY = '21twitch.overlay.muted';

/** Persisted mute preference for the procedural sound layer. */
export function useMuted(): [boolean, () => void] {
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  });

  const toggle = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage failures (private mode / OBS sandbox)
      }
      return next;
    });
  }, []);

  return [muted, toggle];
}
