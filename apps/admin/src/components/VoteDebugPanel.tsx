import type { VoteStateDto } from '@21twitch/shared';
import type { useAdminApi } from '../hooks/useAdminApi';

interface VoteDebugPanelProps {
  voteState: VoteStateDto;
  api: ReturnType<typeof useAdminApi>;
}

export function VoteDebugPanel({ voteState, api }: VoteDebugPanelProps) {
  return (
    <section className="panel">
      <h2>Mock Voting</h2>
      <p className="hint">Simulate chat votes during VOTING_OPEN phase.</p>
      <div className="button-grid">
        <button type="button" onClick={() => void api.mockVoteHit()}>
          Mock Vote HIT
        </button>
        <button type="button" onClick={() => void api.mockVoteStand()}>
          Mock Vote STAND
        </button>
      </div>
      <dl className="state-list compact">
        <div>
          <dt>Active</dt>
          <dd>{voteState.active ? 'Yes' : 'No'}</dd>
        </div>
        <div>
          <dt>Remaining</dt>
          <dd>{voteState.remainingSeconds}s</dd>
        </div>
        <div>
          <dt>Total votes</dt>
          <dd>{voteState.totalVotes}</dd>
        </div>
      </dl>
    </section>
  );
}
