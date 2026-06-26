import { describe, expect, it } from 'vitest';
import { createCard } from '../src/cards/deck.js';
import { isBust } from '../src/cards/hand.js';
import { GameEngine } from '../src/game/engine.js';

describe('player bust', () => {
  it('is detected by hand scoring', () => {
    expect(
      isBust({
        cards: [
          createCard('hearts', 'K'),
          createCard('spades', 'Q'),
          createCard('clubs', '5'),
        ],
      }),
    ).toBe(true);
  });

  it('ends the round when player exceeds 21', () => {
    const engine = new GameEngine(() => 0);
    engine.startRound();

    let safety = 0;
    while (
      engine.getPublicState().phase === 'WAITING_FOR_PLAYER_DECISION' &&
      safety < 15
    ) {
      engine.applyPlayerAction('HIT');
      safety += 1;
    }

    expect(engine.getPublicState().result).toBe('PLAYER_BUST');
  });
});
