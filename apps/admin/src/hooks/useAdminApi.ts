import { useMemo } from 'react';
import type { ApiResponse, ServerConfigDto } from '@21twitch/shared';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function get<T>(path: string): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_BASE}${path}`);
  return response.json() as Promise<ApiResponse<T>>;
}

async function post<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return response.json() as Promise<ApiResponse<T>>;
}

export function useAdminApi() {
  return useMemo(
    () => ({
      getConfig: () => get<ServerConfigDto>('/api/admin/config'),
      updateConfig: (config: Partial<ServerConfigDto>) =>
        post<ServerConfigDto>('/api/admin/config', config),
      startRound: () => post('/api/admin/start-round'),
      resetGame: () => post('/api/admin/reset'),
      mockVoteHit: () => post('/api/admin/mock-vote', { optionId: 'HIT' }),
      mockVoteStand: () => post('/api/admin/mock-vote', { optionId: 'STAND' }),
      forceHit: () => post('/api/admin/force-action', { action: 'HIT' }),
      forceStand: () => post('/api/admin/force-action', { action: 'STAND' }),
    }),
    [],
  );
}
