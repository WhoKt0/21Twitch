import type { PlayerActionDto, TieBreakPolicyDto } from '@21twitch/shared';

export interface VoteOption {
  id: string;
  label: string;
}

export type VoteEventType = 'VOTING_STARTED' | 'VOTING_UPDATED' | 'VOTING_FINISHED';

export interface VoteResolutionResult {
  action: PlayerActionDto;
  winnerId: string | null;
  hitVotes: number;
  standVotes: number;
  totalVotes: number;
  isTie: boolean;
  leadingOption: PlayerActionDto | null;
  tieBreakPolicy: TieBreakPolicyDto;
  resolvedByTieBreaker: boolean;
}

export type VoteListener = (state: import('@21twitch/shared').VoteStateDto, eventType: VoteEventType) => void;

/** Replaceable by a future Twitch Poll adapter without changing GameController. */
export interface VoteProvider {
  subscribe(listener: VoteListener): () => void;
  startVote(
    options: VoteOption[],
    durationSeconds: number,
    tieBreakPolicy: TieBreakPolicyDto,
    onFinish: (result: VoteResolutionResult) => void,
  ): void;
  addVote(optionId: string): boolean;
  finishVote(): void;
  cancelVote(): void;
  /** Dev/debug: instantly finish active vote with explicit action (not a vote increment). */
  resolveVoteWithAction(action: PlayerActionDto): boolean;
  getVoteState(): import('@21twitch/shared').VoteStateDto;
  reset(): void;
}

export interface VoteTallyOption {
  id: string;
  votes: number;
}

function countVotes(options: VoteTallyOption[]): { hitVotes: number; standVotes: number } {
  const hitVotes = options.find((o) => o.id === 'HIT')?.votes ?? 0;
  const standVotes = options.find((o) => o.id === 'STAND')?.votes ?? 0;
  return { hitVotes, standVotes };
}

/** Resolves vote outcome with explicit tie-breaker policy. Never defaults to HIT on tie/zero. */
export function resolveVoteResult(
  options: VoteTallyOption[],
  policy: TieBreakPolicyDto,
  random: () => number = Math.random,
): VoteResolutionResult {
  const { hitVotes, standVotes } = countVotes(options);
  const totalVotes = hitVotes + standVotes;
  const base = {
    hitVotes,
    standVotes,
    totalVotes,
    tieBreakPolicy: policy,
  };

  if (hitVotes > standVotes) {
    return {
      ...base,
      action: 'HIT',
      winnerId: 'HIT',
      isTie: false,
      leadingOption: 'HIT',
      resolvedByTieBreaker: false,
    };
  }

  if (standVotes > hitVotes) {
    return {
      ...base,
      action: 'STAND',
      winnerId: 'STAND',
      isTie: false,
      leadingOption: 'STAND',
      resolvedByTieBreaker: false,
    };
  }

  // Tie or zero votes
  if (policy === 'RANDOM_ON_TIE') {
    const action: PlayerActionDto = random() < 0.5 ? 'HIT' : 'STAND';
    return {
      ...base,
      action,
      winnerId: action,
      isTie: true,
      leadingOption: null,
      resolvedByTieBreaker: true,
    };
  }

  // STAND_ON_TIE, REVOTE_ON_TIE and STREAMER_DECIDES placeholders → STAND
  return {
    ...base,
    action: 'STAND',
    winnerId: 'STAND',
    isTie: true,
    leadingOption: null,
    resolvedByTieBreaker: true,
  };
}

/** @deprecated Use resolveVoteResult */
export function resolveVoteWinner(options: VoteTallyOption[]): string | null {
  return resolveVoteResult(options, 'STAND_ON_TIE').winnerId;
}
