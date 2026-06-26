import type { GamePhase, PlayerAction } from '../types/index.js';

export type GameErrorCode =
  | 'INVALID_PHASE'
  | 'ROUND_ALREADY_ACTIVE'
  | 'INVALID_ACTION';

export class GameEngineError extends Error {
  readonly code: GameErrorCode;
  readonly phase: GamePhase;
  readonly action?: PlayerAction;

  constructor(
    code: GameErrorCode,
    message: string,
    phase: GamePhase,
    action?: PlayerAction,
  ) {
    super(message);
    this.name = 'GameEngineError';
    this.code = code;
    this.phase = phase;
    this.action = action;
  }
}

export const START_ROUND_PHASES = ['IDLE', 'COOLDOWN', 'ROUND_FINISHED'] as const;
export type StartRoundPhase = (typeof START_ROUND_PHASES)[number];

export const PLAYER_ACTION_PHASES = [
  'WAITING_FOR_PLAYER_DECISION',
  'VOTING_OPEN',
] as const;

export function isStartRoundPhase(phase: GamePhase): phase is StartRoundPhase {
  return (START_ROUND_PHASES as readonly GamePhase[]).includes(phase);
}

export function isPlayerActionPhase(phase: GamePhase): boolean {
  return (PLAYER_ACTION_PHASES as readonly GamePhase[]).includes(phase);
}

export function isRoundInProgress(phase: GamePhase): boolean {
  return !isStartRoundPhase(phase);
}
