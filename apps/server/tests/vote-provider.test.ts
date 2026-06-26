import { describe, expect, it } from 'vitest';
import { resolveVoteResult } from '../src/voting/vote-provider.js';

describe('resolveVoteResult', () => {
  it('HIT wins if HIT has more votes', () => {
    const result = resolveVoteResult(
      [
        { id: 'HIT', votes: 12 },
        { id: 'STAND', votes: 8 },
      ],
      'STAND_ON_TIE',
    );
    expect(result.action).toBe('HIT');
    expect(result.leadingOption).toBe('HIT');
    expect(result.isTie).toBe(false);
    expect(result.resolvedByTieBreaker).toBe(false);
  });

  it('STAND wins if STAND has more votes', () => {
    const result = resolveVoteResult(
      [
        { id: 'HIT', votes: 3 },
        { id: 'STAND', votes: 9 },
      ],
      'STAND_ON_TIE',
    );
    expect(result.action).toBe('STAND');
    expect(result.leadingOption).toBe('STAND');
    expect(result.isTie).toBe(false);
  });

  it('tie resolves to STAND', () => {
    const result = resolveVoteResult(
      [
        { id: 'HIT', votes: 5 },
        { id: 'STAND', votes: 5 },
      ],
      'STAND_ON_TIE',
    );
    expect(result.action).toBe('STAND');
    expect(result.isTie).toBe(true);
    expect(result.resolvedByTieBreaker).toBe(true);
    expect(result.leadingOption).toBeNull();
  });

  it('zero votes resolves to STAND', () => {
    const result = resolveVoteResult(
      [
        { id: 'HIT', votes: 0 },
        { id: 'STAND', votes: 0 },
      ],
      'STAND_ON_TIE',
    );
    expect(result.action).toBe('STAND');
    expect(result.isTie).toBe(true);
    expect(result.resolvedByTieBreaker).toBe(true);
    expect(result.totalVotes).toBe(0);
  });

  it('RANDOM_ON_TIE returns only HIT or STAND', () => {
    for (let i = 0; i < 20; i += 1) {
      const result = resolveVoteResult(
        [
          { id: 'HIT', votes: 4 },
          { id: 'STAND', votes: 4 },
        ],
        'RANDOM_ON_TIE',
        () => i / 20,
      );
      expect(['HIT', 'STAND']).toContain(result.action);
      expect(result.resolvedByTieBreaker).toBe(true);
    }
  });

  it('exposes vote tally fields', () => {
    const result = resolveVoteResult(
      [
        { id: 'HIT', votes: 7 },
        { id: 'STAND', votes: 2 },
      ],
      'STAND_ON_TIE',
    );
    expect(result.hitVotes).toBe(7);
    expect(result.standVotes).toBe(2);
    expect(result.totalVotes).toBe(9);
    expect(result.tieBreakPolicy).toBe('STAND_ON_TIE');
  });
});
