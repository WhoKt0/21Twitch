import { describe, expect, it } from 'vitest';
import { createStandardDeck } from '../src/cards/deck.js';

describe('deck', () => {
  it('creates 52 unique cards', () => {
    const deck = createStandardDeck();
    expect(deck).toHaveLength(52);

    const keys = new Set(deck.map((c) => `${c.suit}-${c.rank}`));
    expect(keys.size).toBe(52);
  });
});
