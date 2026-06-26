import { describe, expect, it } from 'vitest';
import { GameController } from '../src/game/game-controller.js';
import type { ServerConfig } from '../src/config/index.js';
import { MockVoteService } from '../src/voting/mock-vote-service.js';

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

describe('overlay debug controls setting', () => {
  it('defaults to true', () => {
    const controller = new GameController(createTestConfig());
    expect(controller.getSettingsDto().overlayDebugControlsEnabled).toBe(true);
  });

  it('admin can enable and disable overlay debug controls', () => {
    const controller = new GameController(createTestConfig());

    const enabled = controller.updateSettings({ overlayDebugControlsEnabled: true });
    expect(enabled.ok).toBe(true);
    if (enabled.ok) {
      expect(enabled.data.overlayDebugControlsEnabled).toBe(true);
    }

    const disabled = controller.updateSettings({ overlayDebugControlsEnabled: false });
    expect(disabled.ok).toBe(true);
    if (disabled.ok) {
      expect(disabled.data.overlayDebugControlsEnabled).toBe(false);
    }
  });

  it('includes settings in state snapshot for WebSocket sync', () => {
    const controller = new GameController(createTestConfig({ overlayDebugControlsEnabled: true }));
    const snapshot = controller.getSnapshot();
    expect(snapshot.settings.overlayDebugControlsEnabled).toBe(true);
  });
});

describe('debugResolveVote', () => {
  it('rejects when overlay debug controls are disabled', () => {
    const controller = new GameController(createTestConfig({ overlayDebugControlsEnabled: false }));
    controller.startRound();
    const result = controller.debugResolveVote('HIT');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_INPUT');
    }
  });

  it('debug HIT resolves current vote as HIT', () => {
    const voteService = new MockVoteService();
    const controller = new GameController(
      createTestConfig({ overlayDebugControlsEnabled: true }),
      voteService,
    );

    controller.startRound();
    expect(voteService.getVoteState().active).toBe(true);

    const result = controller.debugResolveVote('HIT');
    expect(result.ok).toBe(true);
    expect(controller.engine.getPublicState().playerHand.cards.length).toBeGreaterThan(2);
  });

  it('debug STAND resolves current vote as STAND', () => {
    const voteService = new MockVoteService();
    const controller = new GameController(
      createTestConfig({ overlayDebugControlsEnabled: true }),
      voteService,
    );

    let ready = false;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      controller.resetGame();
      controller.startRound();
      if (voteService.getVoteState().active) {
        ready = true;
        break;
      }
    }
    expect(ready).toBe(true);

    const result = controller.debugResolveVote('STAND');
    expect(result.ok).toBe(true);
    expect(voteService.getVoteState().resolvedAction).toBe('STAND');
  });

  it('rejects debug action outside voting phase', () => {
    const controller = new GameController(createTestConfig({ overlayDebugControlsEnabled: true }));
    const result = controller.debugResolveVote('HIT');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_PHASE');
    }
  });
});

describe('MockVoteService.resolveVoteWithAction', () => {
  it('instantly finishes vote with chosen action', () => {
    const voteService = new MockVoteService();
    let resolvedAction: string | null = null;

    voteService.startVote(
      [
        { id: 'HIT', label: 'HIT' },
        { id: 'STAND', label: 'STAND' },
      ],
      15,
      'STAND_ON_TIE',
      (resolution) => {
        resolvedAction = resolution.action;
      },
    );

    expect(voteService.resolveVoteWithAction('HIT')).toBe(true);
    expect(resolvedAction).toBe('HIT');
    expect(voteService.getVoteState().active).toBe(false);
  });
});
