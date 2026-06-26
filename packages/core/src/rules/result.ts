import type { Hand, RoundResult } from '../types/index.js';
import { isBlackjack, isBust, scoreHand } from '../cards/hand.js';

export { dealerMustHit } from './dealer.js';

export function calculateRoundResult(
  playerHand: Hand,
  dealerHand: Hand,
  playerBusted: boolean,
): RoundResult {
  if (playerBusted) {
    return 'PLAYER_BUST';
  }

  const playerBlackjack = isBlackjack(playerHand);
  const dealerBlackjack = isBlackjack(dealerHand);

  if (playerBlackjack && dealerBlackjack) {
    return 'DRAW';
  }
  if (playerBlackjack) {
    return 'PLAYER_BLACKJACK';
  }
  if (dealerBlackjack) {
    return 'DEALER_BLACKJACK';
  }

  const playerValue = scoreHand(playerHand).value;
  const dealerValue = scoreHand(dealerHand).value;

  if (isBust(dealerHand)) {
    return 'DEALER_BUST';
  }
  if (playerValue > dealerValue) {
    return 'PLAYER_WIN';
  }
  if (dealerValue > playerValue) {
    return 'DEALER_WIN';
  }
  return 'DRAW';
}
