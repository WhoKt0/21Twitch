import type { CardDto, RankDto } from '@21twitch/shared';

const RANK_VALUE: Record<RankDto, number> = {
  A: 11,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 10,
  Q: 10,
  K: 10,
};

/**
 * Blackjack total for a set of (revealed) cards. Used to show a progressive
 * dealer score while cards are revealed one-by-one in the overlay. Hidden
 * cards are ignored.
 */
export function scoreCards(cards: CardDto[]): number {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    if (card.hidden) continue;
    total += RANK_VALUE[card.rank];
    if (card.rank === 'A') aces += 1;
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  return total;
}
