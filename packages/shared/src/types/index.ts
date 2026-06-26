export type SuitDto = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type RankDto =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface CardDto {
  id: string;
  suit: SuitDto;
  rank: RankDto;
  hidden?: boolean;
}

export interface HandDto {
  cards: CardDto[];
  value: number;
  isSoft: boolean;
}

export type GamePhaseDto =
  | 'IDLE'
  | 'ROUND_STARTING'
  | 'INITIAL_DEAL'
  | 'WAITING_FOR_PLAYER_DECISION'
  | 'VOTING_OPEN'
  | 'APPLYING_PLAYER_ACTION'
  | 'DEALER_TURN'
  | 'ROUND_FINISHED'
  | 'COOLDOWN';

export type RoundResultDto =
  | 'PLAYER_WIN'
  | 'DEALER_WIN'
  | 'DRAW'
  | 'PLAYER_BUST'
  | 'DEALER_BUST'
  | 'PLAYER_BLACKJACK'
  | 'DEALER_BLACKJACK';

export type PlayerActionDto = 'HIT' | 'STAND';

export type TieBreakPolicyDto =
  | 'STAND_ON_TIE'
  | 'RANDOM_ON_TIE'
  | 'REVOTE_ON_TIE'
  | 'STREAMER_DECIDES';

export interface ServerConfigDto {
  pollDurationSeconds: number;
  /** Pause after a vote ends before the next vote in the same round starts. */
  voteBetweenVotesDelaySeconds: number;
  defaultRoundBreakSeconds: number;
  continuousPlayDelaySeconds: number;
  continuousPlayEnabled: boolean;
  tieBreakPolicy: TieBreakPolicyDto;
  theme: string;
  /** Local/dev only — shows HIT/STAND debug buttons on OBS overlay when true. */
  overlayDebugControlsEnabled: boolean;
}

/** Client-facing settings synced over WebSocket. */
export interface AppSettingsDto {
  overlayDebugControlsEnabled: boolean;
}

export interface PublicGameStateDto {
  phase: GamePhaseDto;
  roundId: string | null;
  playerHand: HandDto;
  dealerHand: HandDto;
  result: RoundResultDto | null;
  message: string | null;
  /** Epoch ms when the next round auto-starts (null if not scheduled). */
  nextRoundStartsAt: number | null;
  /** Seconds until next round auto-start (null if not scheduled). */
  nextRoundStartsInSeconds: number | null;
}

export interface VoteOptionDto {
  id: string;
  label: string;
  votes: number;
  percentage: number;
}

export interface VoteStateDto {
  active: boolean;
  options: VoteOptionDto[];
  totalVotes: number;
  hitVotes: number;
  standVotes: number;
  isTie: boolean;
  leadingOption: PlayerActionDto | null;
  tieBreakPolicy: TieBreakPolicyDto;
  resolvedAction: PlayerActionDto | null;
  resolvedByTieBreaker: boolean;
  durationSeconds: number;
  remainingSeconds: number;
  winnerId: string | null;
}

export type GameEventTypeDto =
  | 'ROUND_STARTED'
  | 'CARD_DEALT'
  | 'PLAYER_HIT'
  | 'PLAYER_STAND'
  | 'PLAYER_BUST'
  | 'DEALER_REVEALED'
  | 'DEALER_HIT'
  | 'ROUND_FINISHED'
  | 'VOTING_STARTED'
  | 'VOTING_UPDATED'
  | 'VOTING_FINISHED'
  | 'PHASE_CHANGED';

export interface GameEventDto {
  type: GameEventTypeDto;
  timestamp: number;
  payload: Record<string, unknown>;
}

export type AdminCommandDto =
  | { command: 'start-round' }
  | { command: 'reset' }
  | { command: 'mock-vote'; optionId: string }
  | { command: 'force-action'; action: PlayerActionDto };
