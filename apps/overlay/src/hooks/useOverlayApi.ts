import { useMemo } from 'react';
import type { ApiResponse } from '@21twitch/shared';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function post<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.json() as Promise<ApiResponse<T>>;
}

/** Overlay API — debug resolve only; no game logic here. */
export function useOverlayApi() {
  return useMemo(
    () => ({
      debugResolveVote: (action: 'HIT' | 'STAND') =>
        post('/api/overlay/debug-resolve-vote', { action }),
    }),
    [],
  );
}
