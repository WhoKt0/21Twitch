import type { PlayerActionDto, TieBreakPolicyDto, VoteStateDto } from '@21twitch/shared';
import type {
  VoteListener,
  VoteOption,
  VoteProvider,
  VoteResolutionResult,
} from './vote-provider.js';
import { resolveVoteResult } from './vote-provider.js';

const EMPTY_VOTE_FIELDS = {
  hitVotes: 0,
  standVotes: 0,
  isTie: false,
  leadingOption: null as PlayerActionDto | null,
  tieBreakPolicy: 'STAND_ON_TIE' as TieBreakPolicyDto,
  resolvedAction: null as PlayerActionDto | null,
  resolvedByTieBreaker: false,
};

export class MockVoteService implements VoteProvider {
  private state: VoteStateDto = {
    active: false,
    options: [],
    totalVotes: 0,
    durationSeconds: 0,
    remainingSeconds: 0,
    winnerId: null,
    ...EMPTY_VOTE_FIELDS,
  };

  private listeners: VoteListener[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private onFinish: ((result: VoteResolutionResult) => void) | null = null;
  private currentTieBreakPolicy: TieBreakPolicyDto = 'STAND_ON_TIE';
  private random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  subscribe(listener: VoteListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private emit(eventType: 'VOTING_STARTED' | 'VOTING_UPDATED' | 'VOTING_FINISHED'): void {
    for (const listener of this.listeners) {
      listener(this.getVoteState(), eventType);
    }
  }

  private recalculatePercentages(): void {
    const total = this.state.options.reduce((sum, o) => sum + o.votes, 0);
    this.state.totalVotes = total;
    this.state.hitVotes = this.state.options.find((o) => o.id === 'HIT')?.votes ?? 0;
    this.state.standVotes = this.state.options.find((o) => o.id === 'STAND')?.votes ?? 0;
    this.state.options = this.state.options.map((o) => ({
      ...o,
      percentage: total === 0 ? 0 : Math.round((o.votes / total) * 100),
    }));
  }

  startVote(
    options: VoteOption[],
    durationSeconds: number,
    tieBreakPolicy: TieBreakPolicyDto,
    onFinish: (result: VoteResolutionResult) => void,
  ): void {
    this.clearTimer();
    this.onFinish = onFinish;
    this.currentTieBreakPolicy = tieBreakPolicy;
    this.state = {
      active: true,
      options: options.map((o) => ({ ...o, votes: 0, percentage: 0 })),
      totalVotes: 0,
      durationSeconds,
      remainingSeconds: durationSeconds,
      winnerId: null,
      hitVotes: 0,
      standVotes: 0,
      isTie: false,
      leadingOption: null,
      tieBreakPolicy,
      resolvedAction: null,
      resolvedByTieBreaker: false,
    };
    this.emit('VOTING_STARTED');

    this.timer = setInterval(() => {
      this.state.remainingSeconds -= 1;
      if (this.state.remainingSeconds <= 0) {
        this.finishVote();
      } else {
        this.emit('VOTING_UPDATED');
      }
    }, 1000);
  }

  addVote(optionId: string): boolean {
    if (!this.state.active) return false;
    const option = this.state.options.find((o) => o.id === optionId);
    if (!option) return false;
    option.votes += 1;
    this.recalculatePercentages();
    this.emit('VOTING_UPDATED');
    return true;
  }

  finishVote(): void {
    if (!this.state.active) return;
    this.clearTimer();
    this.state.active = false;
    this.recalculatePercentages();

    const resolution = resolveVoteResult(
      this.state.options,
      this.currentTieBreakPolicy,
      this.random,
    );

    this.state.winnerId = resolution.winnerId;
    this.state.isTie = resolution.isTie;
    this.state.leadingOption = resolution.leadingOption;
    this.state.tieBreakPolicy = resolution.tieBreakPolicy;
    this.state.resolvedAction = resolution.action;
    this.state.resolvedByTieBreaker = resolution.resolvedByTieBreaker;
    this.state.hitVotes = resolution.hitVotes;
    this.state.standVotes = resolution.standVotes;
    this.state.totalVotes = resolution.totalVotes;

    this.emit('VOTING_FINISHED');

    const callback = this.onFinish;
    this.onFinish = null;
    callback?.(resolution);
  }

  cancelVote(): void {
    this.clearTimer();
    this.onFinish = null;
    this.state.active = false;
  }

  /** Instantly resolves an active vote with the given action (debug overlay path). */
  resolveVoteWithAction(action: PlayerActionDto): boolean {
    if (!this.state.active || !this.onFinish) return false;

    this.clearTimer();
    this.state.active = false;

    const hitVotes = action === 'HIT' ? 1 : 0;
    const standVotes = action === 'STAND' ? 1 : 0;
    const resolution: VoteResolutionResult = {
      action,
      winnerId: action,
      hitVotes,
      standVotes,
      totalVotes: 1,
      isTie: false,
      leadingOption: action,
      tieBreakPolicy: this.currentTieBreakPolicy,
      resolvedByTieBreaker: false,
    };

    this.state.winnerId = action;
    this.state.isTie = false;
    this.state.leadingOption = action;
    this.state.resolvedAction = action;
    this.state.resolvedByTieBreaker = false;
    this.state.hitVotes = hitVotes;
    this.state.standVotes = standVotes;
    this.state.totalVotes = 1;
    this.state.options = this.state.options.map((o) => ({
      ...o,
      votes: o.id === action ? 1 : 0,
      percentage: o.id === action ? 100 : 0,
    }));

    this.emit('VOTING_FINISHED');

    const callback = this.onFinish;
    this.onFinish = null;
    callback(resolution);
    return true;
  }

  getVoteState(): VoteStateDto {
    return {
      ...this.state,
      options: this.state.options.map((o) => ({ ...o })),
    };
  }

  reset(): void {
    this.clearTimer();
    this.onFinish = null;
    this.state = {
      active: false,
      options: [],
      totalVotes: 0,
      durationSeconds: 0,
      remainingSeconds: 0,
      winnerId: null,
      ...EMPTY_VOTE_FIELDS,
    };
  }

  private clearTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
