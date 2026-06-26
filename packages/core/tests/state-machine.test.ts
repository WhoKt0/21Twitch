import { describe, expect, it } from 'vitest';
import { GameEngine, GameEngineError, isRoundInProgress } from '../src/index.js';

describe('state machine guards', () => {
  it('rejects invalid action during wrong phase', () => {
    const engine = new GameEngine();
    expect(() => engine.applyPlayerAction('HIT')).toThrow(GameEngineError);

    try {
      engine.applyPlayerAction('HIT');
    } catch (error) {
      expect(error).toBeInstanceOf(GameEngineError);
      expect((error as GameEngineError).code).toBe('INVALID_PHASE');
    }
  });

  it('cannot start a second round while one is active', () => {
    const engine = new GameEngine(() => 0.5);
    engine.startRound();

    expect(isRoundInProgress(engine.getPublicState().phase)).toBe(true);

    expect(() => engine.startRound()).toThrow(GameEngineError);
    try {
      engine.startRound();
    } catch (error) {
      expect((error as GameEngineError).code).toBe('ROUND_ALREADY_ACTIVE');
    }
  });

  it('allows startRound only from IDLE, ROUND_FINISHED, or COOLDOWN', () => {
    const engine = new GameEngine(() => 0.5);
    engine.startRound();
    engine.applyPlayerAction('STAND');

    expect(engine.getPublicState().phase).toBe('ROUND_FINISHED');
    expect(() => engine.startRound()).not.toThrow();
  });

  it('enterVotingPhase only from waiting or already voting', () => {
    const engine = new GameEngine();
    expect(() => engine.enterVotingPhase()).toThrow(GameEngineError);

    const active = new GameEngine(() => 0.5);
    active.startRound();
    active.enterVotingPhase();
    expect(active.getPublicState().phase).toBe('VOTING_OPEN');

    expect(() => active.enterVotingPhase()).not.toThrow();
  });
});

describe('internal state isolation', () => {
  it('never exposes deck in public state', () => {
    const engine = new GameEngine(() => 0.5);
    engine.startRound();

    const publicJson = JSON.stringify(engine.getPublicState());
    expect(publicJson).not.toContain('"deck"');

    const internal = engine.getInternalState();
    expect(internal.deck.length).toBeGreaterThan(0);
  });
});
