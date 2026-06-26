import type { Hand } from '../types/index.js';
import { scoreHand } from '../cards/hand.js';

/**
 * Dealer stands on all 17s, including soft 17 (e.g. A+6).
 * This matches common casino/stream blackjack table rules.
 */
export function dealerMustHit(hand: Hand): boolean {
  return scoreHand(hand).value < 17;
}
