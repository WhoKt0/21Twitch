import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameController } from '../src/game/game-controller.js';
import type { ServerConfig } from '../src/config/index.js';

function createTestConfig(overrides: Partial<ServerConfig> = {}): ServerConfig {
  return {
    host: '127.0.0.1',
    port: 3001,
    pollDurationSeconds: 15,
    defaultRoundBreakSeconds: 30,
    continuousPlayDelaySeconds: 3,
    continuousPlayEnabled: true,
    tieBreakPolicy: 'STAND_ON_TIE',
    theme: 'default',
    overlayDebugControlsEnabled: true,
    ...overrides,
  };
}

describe('GameController round break timers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reset clears pending auto-start timers', () => {
    const controller = new GameController(createTestConfig({ continuousPlayEnabled: true }));

    controller.startRound();
    controller.forceAction('STAND');

    expect(controller.engine.getPublicState().phase).toBe('COOLDOWN');

    vi.advanceTimersByTime(0);
    expect(controller.hasPendingRoundBreakTimer()).toBe(true);

    controller.resetGame();
    expect(controller.hasPendingRoundBreakTimer()).toBe(false);

    vi.advanceTimersByTime(10_000);
    expect(controller.engine.getPublicState().phase).toBe('IDLE');
  });

  it('continuous play auto-starts after delay', () => {
    const controller = new GameController(
      createTestConfig({ continuousPlayEnabled: true, continuousPlayDelaySeconds: 3 }),
    );

    controller.startRound();
    controller.forceAction('STAND');

    vi.advanceTimersByTime(3000);

    expect(controller.engine.getPublicState().phase).not.toBe('IDLE');
  });

  it('does not auto-start when continuous play is disabled', () => {
    const controller = new GameController(
      createTestConfig({ continuousPlayEnabled: false, defaultRoundBreakSeconds: 30 }),
    );

    controller.startRound();
    controller.forceAction('STAND');

    vi.advanceTimersByTime(30_000);

    expect(controller.engine.getPublicState().phase).toBe('IDLE');
  });

  it('does not start a new round while one is active', () => {
    const controller = new GameController(createTestConfig());

    controller.startRound();
    const result = controller.startRound();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('ROUND_ALREADY_ACTIVE');
    }
  });
});
