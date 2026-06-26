import type { Card, Hand, HandScore } from '../types/index.js';

const FACE_VALUE = 10;

function rankValue(rank: Card['rank']): number {
  if (rank === 'A') return 11;
  if (rank === 'J' || rank === 'Q' || rank === 'K') return FACE_VALUE;
  return Number(rank);
}

export function scoreHand(hand: Hand): HandScore {
  let value = 0;
  let aces = 0;

  for (const card of hand.cards) {
    if (card.rank === 'A') {
      aces += 1;
      value += 11;
    } else {
      value += rankValue(card.rank);
    }
  }

  while (value > 21 && aces > 0) {
    value -= 10;
    aces -= 1;
  }

  const isSoft = aces > 0 && value <= 21;
  return { value, isSoft };
}

export function isBust(hand: Hand): boolean {
  return scoreHand(hand).value > 21;
}

export function isBlackjack(hand: Hand): boolean {
  return hand.cards.length === 2 && scoreHand(hand).value === 21;
}

export function addCardToHand(hand: Hand, card: Card): Hand {
  return { cards: [...hand.cards, card] };
}
