import type { AppSettingsDto, GameEventDto, PublicGameStateDto, VoteStateDto } from '../types/index.js';
import type { WsMessage } from './ws-messages.js';

export interface WsMessageHandlers {
  onStateSync: (
    gameState: PublicGameStateDto,
    voteState: VoteStateDto,
    settings: AppSettingsDto,
  ) => void;
  onVoteUpdate: (voteState: VoteStateDto) => void;
  onGameEvent: (event: GameEventDto) => void;
  onError?: (code: string, message: string) => void;
}

export function applyWsMessage(message: WsMessage, handlers: WsMessageHandlers): void {
  switch (message.type) {
    case 'STATE_SYNC':
      handlers.onStateSync(message.gameState, message.voteState, message.settings);
      break;
    case 'VOTE_UPDATE':
      handlers.onVoteUpdate(message.voteState);
      break;
    case 'GAME_EVENT':
      handlers.onGameEvent(message.event);
      break;
    case 'ERROR':
      handlers.onError?.(message.code, message.message);
      break;
    default:
      break;
  }
}
