import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getRoundEndVisualDurationMs, OVERLAY_TIMING } from '@21twitch/shared';
import { GameController } from '../src/game/game-controller.js';
import type { ServerConfig } from '../src/config/index.js';

function createTestConfig(overrides: Partial<ServerConfig> = {}): ServerConfig {
  return {
    host: '127.0.0.1',
    port: 3001,
    pollDurationSeconds: 15,
    voteBetweenVotesDelaySeconds: 3,
    defaultRoundBreakSeconds: 30,
    continuousPlayDelaySeconds: 3,
    continuousPlayEnabled: true,
    tieBreakPolicy: 'STAND_ON_TIE',
    theme: 'default',
    overlayDebugControlsEnabled: true,
    ...overrides,
  };
}

describe('getRoundEndVisualDurationMs', () => {
  it('uses reveal delay + hold for immediate bust (no dealer reveal)', () => {
    expect(
      getRoundEndVisualDurationMs({
        hasDealerReveal: false,
        dealerExtraHits: 0,
        isImmediateBust: true,
      }),
    ).toBe(OVERLAY_TIMING.RESULT_REVEAL_DELAY_MS + OVERLAY_TIMING.RESULT_HOLD_MS);
  });

  it('sums dealer reveal sequence + result banner for STAND path', () => {
    expect(
      getRoundEndVisualDurationMs({
        hasDealerReveal: true,
        dealerExtraHits: 2,
        isImmediateBust: false,
      }),
    ).toBe(
      OVERLAY_TIMING.FLIP_ANIM_MS +
        OVERLAY_TIMING.DEALER_FLIP_PAUSE_MS +
        2 * OVERLAY_TIMING.DEALER_STEP_MS +
        OVERLAY_TIMING.DEALER_AFTER_LAST_CARD_PAUSE_MS +
        OVERLAY_TIMING.RESULT_REVEAL_DELAY_MS +
        OVERLAY_TIMING.RESULT_HOLD_MS,
    );
  });
});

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

  it('continuous play auto-starts after visual result + delay', () => {
    const controller = new GameController(
      createTestConfig({ continuousPlayEnabled: true, continuousPlayDelaySeconds: 3 }),
    );

    controller.startRound();
    controller.forceAction('STAND');

    expect(controller.engine.getPublicState().phase).toBe('COOLDOWN');
    const startsAt = controller.getSnapshot().gameState.nextRoundStartsAt;
    expect(startsAt).not.toBeNull();

    const totalMs = startsAt! - Date.now();
    vi.advanceTimersByTime(totalMs - 1);
    expect(controller.engine.getPublicState().phase).toBe('COOLDOWN');

    vi.advanceTimersByTime(1);
    expect(controller.engine.getPublicState().phase).not.toBe('IDLE');
    expect(controller.engine.getPublicState().phase).not.toBe('COOLDOWN');
  });

  it('auto-starts after visual result + break when continuous play is disabled', () => {
    const controller = new GameController(
      createTestConfig({ continuousPlayEnabled: false, defaultRoundBreakSeconds: 30 }),
    );

    controller.startRound();
    controller.forceAction('STAND');

    const startsAt = controller.getSnapshot().gameState.nextRoundStartsAt;
    expect(startsAt).not.toBeNull();

    const totalMs = startsAt! - Date.now();
    vi.advanceTimersByTime(totalMs - 1);
    expect(controller.engine.getPublicState().phase).toBe('COOLDOWN');

    vi.advanceTimersByTime(1);
    expect(controller.engine.getPublicState().phase).not.toBe('IDLE');
    expect(controller.engine.getPublicState().phase).not.toBe('COOLDOWN');
  });

  it('does not create duplicate round-break timers on repeated schedule', () => {
    const controller = new GameController(createTestConfig({ continuousPlayEnabled: true }));

    controller.startRound();
    controller.forceAction('STAND');
    expect(controller.hasPendingRoundBreakTimer()).toBe(true);

    controller.resetGame();
    expect(controller.hasPendingRoundBreakTimer()).toBe(false);

    controller.startRound();
    controller.forceAction('STAND');
    expect(controller.hasPendingRoundBreakTimer()).toBe(true);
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

  it('delays the next vote after HIT in the same round', () => {
    const controller = new GameController(
      createTestConfig({ voteBetweenVotesDelaySeconds: 3, pollDurationSeconds: 20 }),
    );

    let ready = false;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      controller.resetGame();
      controller.startRound();
      const value = controller.getSnapshot().gameState.playerHand.value;
      if (value <= 11) {
        ready = true;
        break;
      }
    }
    expect(ready).toBe(true);

    expect(controller.getSnapshot().voteState.active).toBe(true);
    expect(controller.getSnapshot().voteState.remainingSeconds).toBe(20);

    const hit = controller.debugResolveVote('HIT');
    expect(hit.ok).toBe(true);
    expect(controller.getSnapshot().gameState.phase).toBe('WAITING_FOR_PLAYER_DECISION');
    expect(controller.getSnapshot().voteState.active).toBe(false);

    vi.advanceTimersByTime(2999);
    expect(controller.getSnapshot().voteState.active).toBe(false);

    vi.advanceTimersByTime(1);
    expect(controller.getSnapshot().voteState.active).toBe(true);
    expect(controller.getSnapshot().voteState.remainingSeconds).toBe(20);
  });

  it('rejects poll duration below 15 seconds', () => {
    const controller = new GameController(createTestConfig());
    const result = controller.updateConfig({ pollDurationSeconds: 10 });
    expect(result.ok).toBe(false);
  });
});
