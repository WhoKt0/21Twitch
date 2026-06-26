import type { AppSettingsDto, GameEventDto, PublicGameStateDto, VoteStateDto } from '../types/index.js';

export type WsMessageType = 'STATE_SYNC' | 'GAME_EVENT' | 'VOTE_UPDATE' | 'ERROR';

export type WsMessage =
  | {
      type: 'STATE_SYNC';
      gameState: PublicGameStateDto;
      voteState: VoteStateDto;
      settings: AppSettingsDto;
    }
  | {
      type: 'GAME_EVENT';
      event: GameEventDto;
    }
  | {
      type: 'VOTE_UPDATE';
      voteState: VoteStateDto;
    }
  | {
      type: 'ERROR';
      code: string;
      message: string;
    };

export function isWsMessage(value: unknown): value is WsMessage {
  if (!value || typeof value !== 'object') return false;
  const type = (value as { type?: unknown }).type;
  return (
    type === 'STATE_SYNC' ||
    type === 'GAME_EVENT' ||
    type === 'VOTE_UPDATE' ||
    type === 'ERROR'
  );
}

export function parseWsMessage(raw: string): WsMessage | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isWsMessage(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
