import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/game/engine.js';

describe('public state', () => {
  it('hides dealer hole card before reveal', () => {
    const engine = new GameEngine(() => 0.5);
    engine.startRound();

    const publicState = engine.getPublicState();
    expect(publicState.dealerHand.cards).toHaveLength(2);
    expect(publicState.dealerHand.cards[1]?.hidden).toBe(true);
    expect(publicState.dealerHand.cards[0]?.hidden).toBeFalsy();

    const internal = engine.getInternalState();
    expect(internal.dealerHand.cards).toHaveLength(2);
    expect(internal.dealerRevealed).toBe(false);
  });

  it('reveals dealer cards after stand', () => {
    const engine = new GameEngine(() => 0.5);
    engine.startRound();
    engine.applyPlayerAction('STAND');

    const publicState = engine.getPublicState();
    expect(publicState.dealerHand.cards.every((c) => !c.hidden)).toBe(true);
  });
});
