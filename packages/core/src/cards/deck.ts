import type { Card, Rank, Suit } from '../types/index.js';

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];

const RANKS: Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

let cardIdCounter = 0;

function nextCardId(): string {
  cardIdCounter += 1;
  return `card-${cardIdCounter}`;
}

export function resetCardIdCounter(): void {
  cardIdCounter = 0;
}

export function createCard(suit: Suit, rank: Rank): Card {
  return { id: nextCardId(), suit, rank };
}

export function createStandardDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(createCard(suit, rank));
    }
  }
  return deck;
}

export function shuffleDeck(deck: Card[], random: () => number = Math.random): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function drawCard(deck: Card[]): { card: Card; deck: Card[] } {
  if (deck.length === 0) {
    throw new Error('Cannot draw from empty deck');
  }
  const [card, ...rest] = deck;
  return { card, deck: rest };
}
