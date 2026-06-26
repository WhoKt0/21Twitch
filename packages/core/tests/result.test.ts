import { describe, expect, it } from 'vitest';
import { createCard } from '../src/cards/deck.js';
import { calculateRoundResult } from '../src/rules/result.js';

describe('round result', () => {
  it('calculates player win', () => {
    const player = { cards: [createCard('hearts', 'K'), createCard('spades', '9')] };
    const dealer = { cards: [createCard('clubs', 'K'), createCard('diamonds', '8')] };
    expect(calculateRoundResult(player, dealer, false)).toBe('PLAYER_WIN');
  });

  it('calculates dealer win', () => {
    const player = { cards: [createCard('hearts', 'K'), createCard('spades', '7')] };
    const dealer = { cards: [createCard('clubs', 'K'), createCard('diamonds', '9')] };
    expect(calculateRoundResult(player, dealer, false)).toBe('DEALER_WIN');
  });

  it('calculates draw', () => {
    const player = { cards: [createCard('hearts', 'K'), createCard('spades', '8')] };
    const dealer = { cards: [createCard('clubs', 'K'), createCard('diamonds', '8')] };
    expect(calculateRoundResult(player, dealer, false)).toBe('DRAW');
  });

  it('calculates player blackjack', () => {
    const player = { cards: [createCard('hearts', 'A'), createCard('spades', 'K')] };
    const dealer = { cards: [createCard('clubs', 'K'), createCard('diamonds', '8')] };
    expect(calculateRoundResult(player, dealer, false)).toBe('PLAYER_BLACKJACK');
  });

  it('calculates draw when both have blackjack', () => {
    const player = { cards: [createCard('hearts', 'A'), createCard('spades', 'K')] };
    const dealer = { cards: [createCard('clubs', 'A'), createCard('diamonds', 'Q')] };
    expect(calculateRoundResult(player, dealer, false)).toBe('DRAW');
  });

  it('calculates dealer blackjack win', () => {
    const player = { cards: [createCard('hearts', 'K'), createCard('spades', '9')] };
    const dealer = { cards: [createCard('clubs', 'A'), createCard('diamonds', 'K')] };
    expect(calculateRoundResult(player, dealer, false)).toBe('DEALER_BLACKJACK');
  });

  it('calculates dealer bust win for player', () => {
    const player = { cards: [createCard('hearts', 'K'), createCard('spades', '8')] };
    const dealer = {
      cards: [
        createCard('clubs', 'K'),
        createCard('diamonds', '5'),
        createCard('clubs', '9'),
      ],
    };
    expect(calculateRoundResult(player, dealer, false)).toBe('DEALER_BUST');
  });
});
