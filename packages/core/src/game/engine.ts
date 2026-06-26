import { addCardToHand, isBlackjack, isBust, scoreHand } from '../cards/hand.js';
import { createStandardDeck, drawCard, shuffleDeck } from '../cards/deck.js';
import { calculateRoundResult, dealerMustHit } from '../rules/result.js';
import {
  GameEngineError,
  isPlayerActionPhase,
  isStartRoundPhase,
} from '../game/errors.js';
import type {
  GameEvent,
  GameEventListener,
  GamePhase,
  InternalGameState,
  PlayerAction,
  PublicGameState,
  PublicHand,
} from '../types/index.js';

function createEmptyHand() {
  return { cards: [] };
}

function generateRoundId(): string {
  return `round-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toPublicHand(hand: InternalGameState['playerHand'], hideSecondDealerCard: boolean): PublicHand {
  const score = scoreHand(hand);
  const cards = hand.cards.map((card, index) => {
    if (hideSecondDealerCard && index === 1) {
      return { ...card, hidden: true };
    }
    return { ...card };
  });

  if (hideSecondDealerCard && hand.cards.length >= 2) {
    const visibleCards = hand.cards.slice(0, 1);
    const visibleScore = scoreHand({ cards: visibleCards });
    return {
      cards,
      value: visibleScore.value,
      isSoft: visibleScore.isSoft,
    };
  }

  return {
    cards,
    value: score.value,
    isSoft: score.isSoft,
  };
}

export class GameEngine {
  private state: InternalGameState;
  private listeners: GameEventListener[] = [];
  private random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.state = this.createInitialState();
  }

  private createInitialState(): InternalGameState {
    return {
      phase: 'IDLE',
      roundId: null,
      deck: [],
      playerHand: createEmptyHand(),
      dealerHand: createEmptyHand(),
      dealerRevealed: false,
      result: null,
      message: null,
    };
  }

  subscribeToEvents(listener: GameEventListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private emit(type: GameEvent['type'], payload: Record<string, unknown> = {}): void {
    const event: GameEvent = {
      type,
      timestamp: Date.now(),
      payload,
    };
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private setPhase(phase: GamePhase): void {
    this.state.phase = phase;
    this.emit('PHASE_CHANGED', { phase });
  }

  startRound(): void {
    if (!isStartRoundPhase(this.state.phase)) {
      throw new GameEngineError(
        'ROUND_ALREADY_ACTIVE',
        `Cannot start round from phase ${this.state.phase}`,
        this.state.phase,
      );
    }

    const roundId = generateRoundId();
    this.state = {
      ...this.createInitialState(),
      phase: 'ROUND_STARTING',
      roundId,
      deck: shuffleDeck(createStandardDeck(), this.random),
    };

    this.emit('ROUND_STARTED', { roundId });
    this.setPhase('INITIAL_DEAL');
    this.dealInitialCards();
  }

  private dealInitialCards(): void {
    for (let i = 0; i < 2; i += 1) {
      this.dealToPlayer('initial');
      this.dealToDealer('initial');
    }

    const playerBlackjack = isBlackjack(this.state.playerHand);
    const dealerBlackjack = isBlackjack(this.state.dealerHand);

    if (playerBlackjack || dealerBlackjack) {
      this.state.dealerRevealed = true;
      this.finishRound(false);
      return;
    }

    this.setPhase('WAITING_FOR_PLAYER_DECISION');
  }

  private dealToPlayer(context: string): void {
    const draw = drawCard(this.state.deck);
    this.state.deck = draw.deck;
    this.state.playerHand = addCardToHand(this.state.playerHand, draw.card);
    this.emit('CARD_DEALT', { target: 'player', card: draw.card, context });
  }

  private dealToDealer(context: string): void {
    const draw = drawCard(this.state.deck);
    this.state.deck = draw.deck;
    this.state.dealerHand = addCardToHand(this.state.dealerHand, draw.card);
    this.emit('CARD_DEALT', { target: 'dealer', card: draw.card, context });
  }

  /** Server-only: opens community voting without affecting card logic. */
  enterVotingPhase(): void {
    if (
      this.state.phase !== 'WAITING_FOR_PLAYER_DECISION' &&
      this.state.phase !== 'VOTING_OPEN'
    ) {
      throw new GameEngineError(
        'INVALID_PHASE',
        `Cannot enter voting from phase ${this.state.phase}`,
        this.state.phase,
      );
    }

    if (this.state.phase !== 'VOTING_OPEN') {
      this.setPhase('VOTING_OPEN');
    }
  }

  applyPlayerAction(action: PlayerAction): void {
    if (!isPlayerActionPhase(this.state.phase)) {
      throw new GameEngineError(
        'INVALID_PHASE',
        `Cannot apply action in phase ${this.state.phase}`,
        this.state.phase,
        action,
      );
    }

    this.setPhase('APPLYING_PLAYER_ACTION');

    if (action === 'HIT') {
      this.dealToPlayer('hit');
      this.emit('PLAYER_HIT', { card: this.state.playerHand.cards.at(-1) });

      if (isBust(this.state.playerHand)) {
        this.state.dealerRevealed = true;
        this.emit('PLAYER_BUST');
        this.finishRound(true);
        return;
      }

      this.setPhase('WAITING_FOR_PLAYER_DECISION');
      return;
    }

    this.emit('PLAYER_STAND');
    this.runDealerTurn();
  }

  private runDealerTurn(): void {
    this.state.dealerRevealed = true;
    this.emit('DEALER_REVEALED');
    this.setPhase('DEALER_TURN');

    while (dealerMustHit(this.state.dealerHand)) {
      this.dealToDealer('dealer-turn');
      this.emit('DEALER_HIT', { card: this.state.dealerHand.cards.at(-1) });
    }

    this.finishRound(false);
  }

  private finishRound(playerBusted: boolean): void {
    const result = calculateRoundResult(
      this.state.playerHand,
      this.state.dealerHand,
      playerBusted,
    );
    this.state.result = result;
    this.state.message = result;
    this.setPhase('ROUND_FINISHED');
    this.emit('ROUND_FINISHED', { result });
  }

  enterCooldown(): void {
    this.setPhase('COOLDOWN');
  }

  resetGame(): void {
    this.state = this.createInitialState();
    this.emit('PHASE_CHANGED', { phase: 'IDLE' });
  }

  getPublicState(): PublicGameState {
    const hideDealer = !this.state.dealerRevealed;
    return {
      phase: this.state.phase,
      roundId: this.state.roundId,
      playerHand: toPublicHand(this.state.playerHand, false),
      dealerHand: toPublicHand(this.state.dealerHand, hideDealer),
      result: this.state.result,
      message: this.state.message,
    };
  }

  getInternalState(): Readonly<InternalGameState> {
    return { ...this.state, deck: [...this.state.deck] };
  }
}
