import type { GamePhaseDto, RoundResultDto } from '@21twitch/shared';

export const PHASE_LABELS: Record<GamePhaseDto, string> = {
  IDLE: 'Stand by',
  ROUND_STARTING: 'New round',
  INITIAL_DEAL: 'Dealing…',
  WAITING_FOR_PLAYER_DECISION: 'Chat decides',
  VOTING_OPEN: 'Vote live',
  APPLYING_PLAYER_ACTION: 'Resolving',
  DEALER_TURN: 'Dealer turn',
  ROUND_FINISHED: 'Round over',
  COOLDOWN: 'Cooldown',
};

export const RESULT_LABELS: Record<RoundResultDto, string> = {
  PLAYER_WIN: 'CHAT WINS!',
  DEALER_WIN: 'DEALER WINS',
  DRAW: 'PUSH — DRAW',
  PLAYER_BUST: 'BUST!',
  DEALER_BUST: 'DEALER BUST — CHAT WINS!',
  PLAYER_BLACKJACK: 'BLACKJACK!',
  DEALER_BLACKJACK: 'DEALER BLACKJACK',
};

export type ResultTone = 'win' | 'lose' | 'draw' | 'bust' | 'blackjack' | 'neutral';

export function resultTone(result: RoundResultDto): ResultTone {
  switch (result) {
    case 'PLAYER_WIN':
    case 'DEALER_BUST':
      return 'win';
    case 'PLAYER_BLACKJACK':
      return 'blackjack';
    case 'PLAYER_BUST':
      return 'bust';
    case 'DRAW':
      return 'draw';
    case 'DEALER_WIN':
    case 'DEALER_BLACKJACK':
      return 'lose';
    default:
      return 'neutral';
  }
}

export type OutcomeCategory = 'win' | 'lose' | 'draw';

/** Community-perspective outcome for the cinematic WIN / LOSE / DRAW overlay. */
export function outcomeCategory(result: RoundResultDto): OutcomeCategory {
  switch (result) {
    case 'PLAYER_WIN':
    case 'DEALER_BUST':
    case 'PLAYER_BLACKJACK':
      return 'win';
    case 'DEALER_WIN':
    case 'DEALER_BLACKJACK':
    case 'PLAYER_BUST':
      return 'lose';
    case 'DRAW':
    default:
      return 'draw';
  }
}

export const OUTCOME_HEADLINE: Record<OutcomeCategory, string> = {
  win: 'WIN',
  lose: 'LOSE',
  draw: 'DRAW',
};

export function formatRoundId(roundId: string | null): string {
  if (!roundId) return '—';
  const tail = roundId.split('-').pop() ?? roundId;
  return `#${tail.slice(0, 6).toUpperCase()}`;
}
