export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type Rank =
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

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type PlayerAction = 'HIT' | 'STAND';

export type GamePhase =
  | 'IDLE'
  | 'ROUND_STARTING'
  | 'INITIAL_DEAL'
  | 'WAITING_FOR_PLAYER_DECISION'
  | 'VOTING_OPEN'
  | 'APPLYING_PLAYER_ACTION'
  | 'DEALER_TURN'
  | 'ROUND_FINISHED'
  | 'COOLDOWN';

export type RoundResult =
  | 'PLAYER_WIN'
  | 'DEALER_WIN'
  | 'DRAW'
  | 'PLAYER_BUST'
  | 'DEALER_BUST'
  | 'PLAYER_BLACKJACK'
  | 'DEALER_BLACKJACK';

export interface HandScore {
  value: number;
  isSoft: boolean;
}

export interface Hand {
  cards: Card[];
}

export interface PublicHand {
  cards: Array<Card & { hidden?: boolean }>;
  value: number;
  isSoft: boolean;
}

export interface PublicGameState {
  phase: GamePhase;
  roundId: string | null;
  playerHand: PublicHand;
  dealerHand: PublicHand;
  result: RoundResult | null;
  message: string | null;
}

export interface InternalGameState {
  phase: GamePhase;
  roundId: string | null;
  deck: Card[];
  playerHand: Hand;
  dealerHand: Hand;
  dealerRevealed: boolean;
  result: RoundResult | null;
  message: string | null;
}

export type GameEventType =
  | 'ROUND_STARTED'
  | 'CARD_DEALT'
  | 'PLAYER_HIT'
  | 'PLAYER_STAND'
  | 'PLAYER_BUST'
  | 'DEALER_REVEALED'
  | 'DEALER_HIT'
  | 'ROUND_FINISHED'
  | 'PHASE_CHANGED';

export interface GameEvent {
  type: GameEventType;
  timestamp: number;
  payload: Record<string, unknown>;
}

export type GameEventListener = (event: GameEvent) => void;
