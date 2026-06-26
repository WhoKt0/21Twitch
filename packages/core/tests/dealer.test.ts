import { describe, expect, it } from 'vitest';
import { createCard } from '../src/cards/deck.js';
import { dealerMustHit } from '../src/rules/dealer.js';
import { GameEngine } from '../src/game/engine.js';

describe('dealer turn', () => {
  it('stands on soft 17 (A+6)', () => {
    expect(
      dealerMustHit({ cards: [createCard('hearts', 'A'), createCard('spades', '6')] }),
    ).toBe(false);
  });

  it('hits on soft 16 (A+5)', () => {
    expect(
      dealerMustHit({ cards: [createCard('hearts', 'A'), createCard('spades', '5')] }),
    ).toBe(true);
  });

  it('draws until at least hard 17', () => {
    expect(
      dealerMustHit({ cards: [createCard('hearts', '10'), createCard('spades', '6')] }),
    ).toBe(true);
    expect(
      dealerMustHit({ cards: [createCard('hearts', '10'), createCard('spades', '7')] }),
    ).toBe(false);
  });

  it('runs dealer turn after player stands', () => {
    const engine = new GameEngine(() => 0.5);
    engine.startRound();
    engine.applyPlayerAction('STAND');

    const state = engine.getPublicState();
    expect(state.phase).toBe('ROUND_FINISHED');
    expect(state.dealerHand.cards.every((c) => !c.hidden)).toBe(true);
    expect(state.dealerHand.value).toBeGreaterThanOrEqual(17);
  });
});
