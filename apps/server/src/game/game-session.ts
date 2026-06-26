import type {
  ApiErrorBody,
  ApiSuccessBody,
  AppSettingsDto,
  GameEventDto,
  GameSnapshotDto,
  PublicGameStateDto,
  WsMessage,
} from '@21twitch/shared';
import type { GameEngine, GameEvent, PublicGameState } from '@21twitch/core';
import { GameEngineError } from '@21twitch/core';
import type { VoteProvider } from '../voting/vote-provider.js';

export function mapPublicState(state: PublicGameState): PublicGameStateDto {
  return {
    phase: state.phase,
    roundId: state.roundId,
    playerHand: {
      cards: state.playerHand.cards.map((c) => ({
        id: c.id,
        suit: c.suit,
        rank: c.rank,
        hidden: c.hidden,
      })),
      value: state.playerHand.value,
      isSoft: state.playerHand.isSoft,
    },
    dealerHand: {
      cards: state.dealerHand.cards.map((c) => ({
        id: c.id,
        suit: c.suit,
        rank: c.rank,
        hidden: c.hidden,
      })),
      value: state.dealerHand.value,
      isSoft: state.dealerHand.isSoft,
    },
    result: state.result,
    message: state.message,
    nextRoundStartsAt: null,
    nextRoundStartsInSeconds: null,
  };
}

export function mapGameEvent(event: GameEvent): GameEventDto {
  return {
    type: event.type,
    timestamp: event.timestamp,
    payload: event.payload,
  };
}

export function buildSnapshot(
  engine: GameEngine,
  voteProvider: VoteProvider,
  settings: AppSettingsDto,
): GameSnapshotDto {
  return {
    gameState: mapPublicState(engine.getPublicState()),
    voteState: voteProvider.getVoteState(),
    settings,
  };
}

export function apiSuccess<T>(data: T): ApiSuccessBody<T> {
  return { ok: true, data };
}

export function apiError(
  code: ApiErrorBody['error']['code'],
  message: string,
): ApiErrorBody {
  return { ok: false, error: { code, message } };
}

export function mapEngineError(error: GameEngineError): ApiErrorBody {
  if (error.code === 'ROUND_ALREADY_ACTIVE') {
    return apiError('ROUND_ALREADY_ACTIVE', error.message);
  }
  return apiError('INVALID_PHASE', error.message);
}

export function serializeWsMessage(message: WsMessage): string {
  return JSON.stringify(message);
}

/** Ensures internal deck/cards are never included in outbound DTOs. */
export function assertPublicSnapshot(snapshot: GameSnapshotDto): GameSnapshotDto {
  const serialized = JSON.stringify(snapshot);
  if (serialized.includes('"deck"')) {
    throw new Error('Internal state leaked into public snapshot');
  }
  return snapshot;
}
