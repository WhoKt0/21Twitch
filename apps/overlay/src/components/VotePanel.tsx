import type { GamePhaseDto, VoteStateDto } from '@21twitch/shared';

interface VotePanelProps {
  voteState: VoteStateDto;
  phase: GamePhaseDto;
}

export function VotePanel({ voteState, phase }: VotePanelProps) {
  const show = phase === 'VOTING_OPEN' || voteState.active;

  const showTieMessage =
    !voteState.active &&
    voteState.isTie &&
    voteState.resolvedByTieBreaker &&
    voteState.resolvedAction === 'STAND' &&
    voteState.tieBreakPolicy === 'STAND_ON_TIE';

  if (!show && !showTieMessage) return null;

  return (
    <section className="vote-panel">
      {show && (
        <>
          <div className="vote-timer">
            Vote ends in <strong>{voteState.remainingSeconds}s</strong>
          </div>
          <div className="vote-options">
            {voteState.options.map((option) => (
              <div key={option.id} className="vote-option">
                <span className="vote-label">{option.label}</span>
                <div className="vote-bar-track">
                  <div className="vote-bar-fill" style={{ width: `${option.percentage}%` }} />
                </div>
                <span className="vote-percent">{option.percentage}%</span>
              </div>
            ))}
          </div>
          <p className="vote-total">Total votes: {voteState.totalVotes}</p>
        </>
      )}
      {showTieMessage && (
        <p className="vote-tie-notice" role="status">
          Tie detected — defaulting to STAND
        </p>
      )}
    </section>
  );
}
