import { GameEngine, GameEngineError, isPlayerActionPhase, isRoundInProgress } from '@21twitch/core';
import type {
  ApiResponse,
  AppSettingsDto,
  GameSnapshotDto,
  PlayerActionDto,
  ServerConfigDto,
  WsMessage,
} from '@21twitch/shared';
import type { ServerConfig } from '../config/index.js';
import { toAppSettingsDto, toServerConfigDto } from '../config/index.js';
import {
  apiError,
  apiSuccess,
  assertPublicSnapshot,
  buildSnapshot,
  mapEngineError,
  mapGameEvent,
  serializeWsMessage,
} from '../game/game-session.js';
import { MockVoteService } from '../voting/mock-vote-service.js';
import type { VoteProvider } from '../voting/vote-provider.js';
import type { WebSocket } from 'ws';

const VOTE_OPTIONS = [
  { id: 'HIT', label: 'HIT' },
  { id: 'STAND', label: 'STAND' },
] as const;

export class GameController {
  readonly engine = new GameEngine();
  private readonly voteProvider: VoteProvider;
  private clients = new Set<WebSocket>();
  private config: ServerConfig;
  private roundBreakTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(config: ServerConfig, voteProvider: VoteProvider = new MockVoteService()) {
    this.config = config;
    this.voteProvider = voteProvider;

    this.engine.subscribeToEvents((event) => {
      this.broadcast({
        type: 'GAME_EVENT',
        event: mapGameEvent(event),
      });
      this.broadcastState();

      if (event.type === 'ROUND_FINISHED') {
        this.scheduleRoundBreak();
      }

      if (
        event.type === 'PHASE_CHANGED' &&
        event.payload.phase === 'WAITING_FOR_PLAYER_DECISION'
      ) {
        this.openVoting();
      }
    });

    this.voteProvider.subscribe((_state, eventType) => {
      this.broadcast({
        type: 'GAME_EVENT',
        event: {
          type: eventType,
          timestamp: Date.now(),
          payload: {},
        },
      });
      this.broadcastVote();
    });
  }

  updateConfig(partial: Partial<ServerConfig>): ApiResponse<ServerConfigDto> {
    if (partial.defaultRoundBreakSeconds !== undefined) {
      if (partial.defaultRoundBreakSeconds < 1 || partial.defaultRoundBreakSeconds > 600) {
        return apiError('INVALID_INPUT', 'defaultRoundBreakSeconds must be between 1 and 600');
      }
    }
    if (partial.continuousPlayDelaySeconds !== undefined) {
      if (partial.continuousPlayDelaySeconds < 1 || partial.continuousPlayDelaySeconds > 120) {
        return apiError('INVALID_INPUT', 'continuousPlayDelaySeconds must be between 1 and 120');
      }
    }
    if (partial.pollDurationSeconds !== undefined) {
      if (partial.pollDurationSeconds < 5 || partial.pollDurationSeconds > 300) {
        return apiError('INVALID_INPUT', 'pollDurationSeconds must be between 5 and 300');
      }
    }

    this.config = { ...this.config, ...partial };
    this.broadcastState();
    return apiSuccess(this.getConfigDto());
  }

  getSettingsDto() {
    return toAppSettingsDto(this.config);
  }

  updateSettings(
    partial: Partial<AppSettingsDto>,
  ): ApiResponse<ServerConfigDto> {
    return this.updateConfig(partial);
  }

  getConfig(): ServerConfig {
    return { ...this.config };
  }

  getConfigDto(): ServerConfigDto {
    return toServerConfigDto(this.config);
  }

  getSnapshot(): GameSnapshotDto {
    return assertPublicSnapshot(
      buildSnapshot(this.engine, this.voteProvider, toAppSettingsDto(this.config)),
    );
  }

  private syncStateTo(socket: WebSocket): void {
    const snapshot = this.getSnapshot();
    this.sendTo(socket, {
      type: 'STATE_SYNC',
      gameState: snapshot.gameState,
      voteState: snapshot.voteState,
      settings: snapshot.settings,
    });
  }

  addClient(socket: WebSocket): void {
    this.clients.add(socket);
    this.syncStateTo(socket);
  }

  removeClient(socket: WebSocket): void {
    this.clients.delete(socket);
  }

  private sendTo(socket: WebSocket, message: WsMessage): void {
    if (socket.readyState === socket.OPEN) {
      socket.send(serializeWsMessage(message));
    }
  }

  broadcast(message: WsMessage): void {
    const payload = serializeWsMessage(message);
    for (const client of this.clients) {
      if (client.readyState === client.OPEN) {
        client.send(payload);
      }
    }
  }

  broadcastState(): void {
    const snapshot = this.getSnapshot();
    this.broadcast({
      type: 'STATE_SYNC',
      gameState: snapshot.gameState,
      voteState: snapshot.voteState,
      settings: snapshot.settings,
    });
  }

  broadcastVote(): void {
    this.broadcast({
      type: 'VOTE_UPDATE',
      voteState: this.voteProvider.getVoteState(),
    });
  }

  startRound(): ApiResponse<GameSnapshotDto> {
    this.clearRoundBreakTimer();
    this.voteProvider.reset();

    if (isRoundInProgress(this.engine.getPublicState().phase)) {
      return apiError(
        'ROUND_ALREADY_ACTIVE',
        `Cannot start round while phase is ${this.engine.getPublicState().phase}`,
      );
    }

    try {
      this.engine.startRound();
      return apiSuccess(this.getSnapshot());
    } catch (error) {
      if (error instanceof GameEngineError) {
        return mapEngineError(error);
      }
      return apiError('INTERNAL_ERROR', 'Failed to start round');
    }
  }

  resetGame(): ApiResponse<GameSnapshotDto> {
    this.clearRoundBreakTimer();
    this.voteProvider.reset();
    this.engine.resetGame();
    this.broadcastState();
    return apiSuccess(this.getSnapshot());
  }

  mockVote(optionId: string): ApiResponse<GameSnapshotDto> {
    if (optionId !== 'HIT' && optionId !== 'STAND') {
      return apiError('INVALID_INPUT', 'optionId must be HIT or STAND');
    }

    if (!this.voteProvider.getVoteState().active) {
      return apiError('VOTE_NOT_ACTIVE', 'No active vote to record');
    }

    const added = this.voteProvider.addVote(optionId);
    if (!added) {
      return apiError('INVALID_INPUT', `Unknown vote option: ${optionId}`);
    }

    return apiSuccess(this.getSnapshot());
  }

  forceAction(action: PlayerActionDto): ApiResponse<GameSnapshotDto> {
    const phase = this.engine.getPublicState().phase;

    if (!isPlayerActionPhase(phase)) {
      return apiError(
        'ADMIN_OVERRIDE_REQUIRED',
        `Force action only allowed during player decision (current phase: ${phase})`,
      );
    }

    this.voteProvider.cancelVote();

    try {
      this.engine.applyPlayerAction(action);
    } catch (error) {
      if (error instanceof GameEngineError) {
        return mapEngineError(error);
      }
      return apiError('INTERNAL_ERROR', 'Failed to apply forced action');
    }

    this.broadcastState();
    return apiSuccess(this.getSnapshot());
  }

  /**
   * Overlay dev/debug only — instantly resolves the current vote as HIT or STAND.
   * Not intended for final Twitch viewer input.
   */
  debugResolveVote(action: PlayerActionDto): ApiResponse<GameSnapshotDto> {
    if (!this.config.overlayDebugControlsEnabled) {
      return apiError('INVALID_INPUT', 'Overlay debug controls are disabled');
    }

    const phase = this.engine.getPublicState().phase;
    if (!isPlayerActionPhase(phase)) {
      return apiError(
        'INVALID_PHASE',
        `Debug resolve only allowed during voting (current phase: ${phase})`,
      );
    }

    if (this.voteProvider.getVoteState().active) {
      const resolved = this.voteProvider.resolveVoteWithAction(action);
      if (!resolved) {
        return apiError('VOTE_NOT_ACTIVE', 'No active vote to resolve');
      }
      return apiSuccess(this.getSnapshot());
    }

    try {
      this.engine.applyPlayerAction(action);
    } catch (error) {
      if (error instanceof GameEngineError) {
        return mapEngineError(error);
      }
      return apiError('INTERNAL_ERROR', 'Failed to apply debug action');
    }

    this.broadcastState();
    return apiSuccess(this.getSnapshot());
  }

  private openVoting(): void {
    if (this.engine.getPublicState().phase !== 'WAITING_FOR_PLAYER_DECISION') {
      return;
    }

    if (this.voteProvider.getVoteState().active) {
      return;
    }

    try {
      this.engine.enterVotingPhase();
    } catch (error) {
      console.error('[GameController] enterVotingPhase failed', {
        phase: this.engine.getPublicState().phase,
        reason: error instanceof Error ? error.message : String(error),
      });
      return;
    }

    this.broadcastState();

    this.voteProvider.startVote(
      [...VOTE_OPTIONS],
      this.config.pollDurationSeconds,
      this.config.tieBreakPolicy,
      (resolution) => {
        this.applyVoteWinner(resolution.action);
      },
    );
  }

  private applyVoteWinner(action: PlayerActionDto): void {
    try {
      this.engine.applyPlayerAction(action);
    } catch (error) {
      console.error('[GameController] applyPlayerAction failed', {
        action,
        phase: this.engine.getPublicState().phase,
        reason: error instanceof Error ? error.message : String(error),
      });
      this.broadcast({
        type: 'ERROR',
        code: 'INVALID_PHASE',
        message: error instanceof Error ? error.message : 'Failed to apply vote winner',
      });
    }
    this.broadcastState();
  }

  private scheduleRoundBreak(): void {
    this.clearRoundBreakTimer();
    this.voteProvider.cancelVote();
    this.engine.enterCooldown();
    this.broadcastState();

    const delaySeconds = this.config.continuousPlayEnabled
      ? this.config.continuousPlayDelaySeconds
      : this.config.defaultRoundBreakSeconds;

    this.roundBreakTimer = setTimeout(() => {
      this.roundBreakTimer = null;

      if (this.config.continuousPlayEnabled) {
        if (!isRoundInProgress(this.engine.getPublicState().phase)) {
          this.startRound();
        }
        return;
      }

      this.engine.resetGame();
      this.broadcastState();
    }, delaySeconds * 1000);
  }

  clearRoundBreakTimer(): void {
    if (this.roundBreakTimer) {
      clearTimeout(this.roundBreakTimer);
      this.roundBreakTimer = null;
    }
  }

  hasPendingRoundBreakTimer(): boolean {
    return this.roundBreakTimer !== null;
  }
}
