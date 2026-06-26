import { describe, expect, it } from 'vitest';
import { createCard } from '../src/cards/deck.js';
import { scoreHand } from '../src/cards/hand.js';

describe('hand scoring', () => {
  it('handles aces correctly', () => {
    const soft = scoreHand({
      cards: [createCard('hearts', 'A'), createCard('spades', '6')],
    });
    expect(soft.value).toBe(17);
    expect(soft.isSoft).toBe(true);

    const hard = scoreHand({
      cards: [
        createCard('hearts', 'A'),
        createCard('spades', '6'),
        createCard('clubs', '5'),
      ],
    });
    expect(hard.value).toBe(12);
    expect(hard.isSoft).toBe(false);
  });
});
