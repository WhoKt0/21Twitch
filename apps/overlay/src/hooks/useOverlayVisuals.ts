import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { GameEventTypeDto, PublicGameStateDto } from '@21twitch/shared';
import { OVERLAY_TIMING } from '@21twitch/shared';
import { soundEngine } from '../audio/sound-engine';
import type { OverlayEvent } from './useGameSocket';

export type SceneEffect =
  | 'player-bust'
  | 'dealer-reveal'
  | 'win'
  | 'blackjack'
  | 'draw'
  | 'lose'
  | null;

export interface OverlayVisualState {
  sceneEffect: SceneEffect;
  dealingCardIds: Set<string>;
  flippingCardIds: Set<string>;
  activeHand: 'player' | 'dealer' | null;
  scoreBump: 'player' | 'dealer' | null;
  /** How many dealer cards to render right now (null = all). Drives the staggered reveal. */
  dealerVisibleCount: number | null;
  /** True while dealer reveal/hits play out — outcome banner waits. */
  outcomeBlocked: boolean;
}

const {
  DEAL_ANIM_MS,
  FLIP_ANIM_MS,
  DEALER_FLIP_PAUSE_MS,
  DEALER_STEP_MS,
  DEALER_AFTER_LAST_CARD_PAUSE_MS,
  SCORE_BUMP_MS,
  EFFECT_DURATION_MS,
} = OVERLAY_TIMING;

/** Only impactful moments get full-scene FX — card motion handles deal/hit locally. */
function mapEventToEffect(
  type: GameEventTypeDto,
  gameState: PublicGameStateDto | null,
): SceneEffect {
  switch (type) {
    case 'DEALER_REVEALED':
      return 'dealer-reveal';
    case 'PLAYER_BUST':
      return 'player-bust';
    case 'ROUND_FINISHED': {
      const result = gameState?.result;
      if (result === 'PLAYER_BLACKJACK') return 'blackjack';
      if (result === 'DRAW') return 'draw';
      if (result === 'PLAYER_BUST') return 'player-bust';
      if (result === 'PLAYER_WIN' || result === 'DEALER_BUST') return 'win';
      if (result === 'DEALER_WIN' || result === 'DEALER_BLACKJACK') return 'lose';
      return null;
    }
    default:
      return null;
  }
}

function resetDealerSequence(
  dealerTimersRef: MutableRefObject<Array<ReturnType<typeof setTimeout>>>,
  setDealerVisibleCount: (v: number | null) => void,
  setOutcomeBlocked: (v: boolean) => void,
  setFlippingCardIds: (v: Set<string>) => void,
): void {
  for (const t of dealerTimersRef.current) clearTimeout(t);
  dealerTimersRef.current = [];
  setDealerVisibleCount(null);
  setOutcomeBlocked(false);
  setFlippingCardIds(new Set());
}

export function useOverlayVisuals(
  gameState: PublicGameStateDto | null,
  events: OverlayEvent[],
): OverlayVisualState {
  const seenCardsRef = useRef<Set<string>>(new Set());
  const lastSeqRef = useRef(0);
  const dealerSeqRef = useRef(0);
  const dealerTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const lastRoundIdRef = useRef<string | null>(null);
  const latestStateRef = useRef<PublicGameStateDto | null>(gameState);
  latestStateRef.current = gameState;

  const [sceneEffect, setSceneEffect] = useState<SceneEffect>(null);
  const [dealingCardIds, setDealingCardIds] = useState<Set<string>>(new Set());
  const [flippingCardIds, setFlippingCardIds] = useState<Set<string>>(new Set());
  const [activeHand, setActiveHand] = useState<'player' | 'dealer' | null>(null);
  const [scoreBump, setScoreBump] = useState<'player' | 'dealer' | null>(null);
  const [dealerVisibleCount, setDealerVisibleCount] = useState<number | null>(null);
  const [outcomeBlocked, setOutcomeBlocked] = useState(false);

  // Deal animation: trigger when a card first becomes *visible* (dealer cards
  // are gated by the reveal sequence so they animate as they're flipped in).
  useEffect(() => {
    if (!gameState) return;

    const visibleDealer =
      dealerVisibleCount == null
        ? gameState.dealerHand.cards
        : gameState.dealerHand.cards.slice(0, dealerVisibleCount);
    const cards = [...gameState.playerHand.cards, ...visibleDealer];

    const freshIds: string[] = [];
    for (const card of cards) {
      if (!seenCardsRef.current.has(card.id)) {
        seenCardsRef.current.add(card.id);
        freshIds.push(card.id);
      }
    }

    if (freshIds.length === 0) return;

    setDealingCardIds(new Set(freshIds));
    const timer = setTimeout(() => setDealingCardIds(new Set()), DEAL_ANIM_MS);
    return () => clearTimeout(timer);
  }, [gameState, dealerVisibleCount]);

  // Reset per-round card memory and dealer sequence on round change / idle.
  useEffect(() => {
    const roundId = gameState?.roundId ?? null;
    if (roundId !== lastRoundIdRef.current) {
      lastRoundIdRef.current = roundId;
      seenCardsRef.current = new Set();
      dealerSeqRef.current = 0;
      resetDealerSequence(dealerTimersRef, setDealerVisibleCount, setOutcomeBlocked, setFlippingCardIds);
    }
    if (gameState?.phase === 'IDLE') {
      seenCardsRef.current = new Set();
    }
  }, [gameState?.phase, gameState?.roundId]);

  // Scene FX + player score bump (dealer-turn handled by the reveal sequence)
  useEffect(() => {
    const fresh = events.filter((e) => e.seq > lastSeqRef.current);
    if (fresh.length === 0) return;

    lastSeqRef.current = fresh[fresh.length - 1]!.seq;
    const last = fresh[fresh.length - 1]!;

    let effectTimer: ReturnType<typeof setTimeout> | undefined;
    let scoreTimer: ReturnType<typeof setTimeout> | undefined;

    const effect = mapEventToEffect(last.type, gameState);
    if (effect) {
      setSceneEffect(effect);
      effectTimer = setTimeout(() => setSceneEffect(null), EFFECT_DURATION_MS);
    }

    if (last.type === 'CARD_DEALT' && last.payload.context !== 'dealer-turn') {
      const target = last.payload.target as string | undefined;
      setScoreBump(target === 'dealer' ? 'dealer' : 'player');
      scoreTimer = setTimeout(() => setScoreBump(null), SCORE_BUMP_MS);
    }

    return () => {
      if (effectTimer) clearTimeout(effectTimer);
      if (scoreTimer) clearTimeout(scoreTimer);
    };
  }, [events, gameState]);

  // Dealer reveal sequence — flip hole card, then deal extra cards with delay.
  useEffect(() => {
    const fresh = events.filter((e) => e.seq > dealerSeqRef.current);
    if (fresh.length === 0) return;
    dealerSeqRef.current = fresh[fresh.length - 1]!.seq;

    for (const event of fresh) {
      if (event.type === 'ROUND_STARTED') {
        resetDealerSequence(
          dealerTimersRef,
          setDealerVisibleCount,
          setOutcomeBlocked,
          setFlippingCardIds,
        );
      }

      if (event.type === 'DEALER_REVEALED') {
        resetDealerSequence(
          dealerTimersRef,
          setDealerVisibleCount,
          setOutcomeBlocked,
          setFlippingCardIds,
        );

        const dealerCards = latestStateRef.current?.dealerHand.cards ?? [];
        setOutcomeBlocked(true);

        // 1) Flip the hole card in place.
        const hole = dealerCards[1];
        if (hole) {
          setFlippingCardIds(new Set([hole.id]));
          soundEngine.play('flip');
          dealerTimersRef.current.push(
            setTimeout(() => setFlippingCardIds(new Set()), FLIP_ANIM_MS),
          );
        }
        setDealerVisibleCount(2);
        setScoreBump('dealer');
        dealerTimersRef.current.push(setTimeout(() => setScoreBump(null), SCORE_BUMP_MS));

        // 2) Reveal any additional dealer cards one at a time.
        const step = (index: number): void => {
          const total = latestStateRef.current?.dealerHand.cards.length ?? index;
          if (index >= total) {
            setDealerVisibleCount(null);
            dealerTimersRef.current.push(
              setTimeout(() => setOutcomeBlocked(false), DEALER_AFTER_LAST_CARD_PAUSE_MS),
            );
            return;
          }
          setDealerVisibleCount(index + 1);
          soundEngine.play('deal');
          setScoreBump('dealer');
          dealerTimersRef.current.push(setTimeout(() => setScoreBump(null), SCORE_BUMP_MS));
          dealerTimersRef.current.push(setTimeout(() => step(index + 1), DEALER_STEP_MS));
        };
        dealerTimersRef.current.push(setTimeout(() => step(2), DEALER_FLIP_PAUSE_MS));
      }
    }
  }, [events]);

  // Clear any pending dealer timers on unmount
  useEffect(() => {
    return () => {
      for (const t of dealerTimersRef.current) clearTimeout(t);
      dealerTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!gameState) return;

    if (gameState.phase === 'DEALER_TURN') {
      setActiveHand('dealer');
    } else if (
      gameState.phase === 'WAITING_FOR_PLAYER_DECISION' ||
      gameState.phase === 'VOTING_OPEN' ||
      gameState.phase === 'APPLYING_PLAYER_ACTION'
    ) {
      setActiveHand('player');
    } else {
      setActiveHand(null);
    }
  }, [gameState?.phase]);

  return {
    sceneEffect,
    dealingCardIds,
    flippingCardIds,
    activeHand,
    scoreBump,
    dealerVisibleCount,
    outcomeBlocked,
  };
}
