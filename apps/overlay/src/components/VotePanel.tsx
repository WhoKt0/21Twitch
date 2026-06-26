import { useEffect, useRef, useState } from 'react';
import type { GamePhaseDto, PlayerActionDto, VoteStateDto } from '@21twitch/shared';

interface VotePanelProps {
  voteState: VoteStateDto;
  phase: GamePhaseDto;
}

interface ResolvedState {
  winner: PlayerActionDto;
  byTie: boolean;
  key: number;
}

export function VotePanel({ voteState, phase }: VotePanelProps) {
  const show = phase === 'VOTING_OPEN' || voteState.active;

  const hitOption = voteState.options.find((o) => o.id === 'HIT');
  const standOption = voteState.options.find((o) => o.id === 'STAND');
  const hitVotes = hitOption?.votes ?? voteState.hitVotes;
  const standVotes = standOption?.votes ?? voteState.standVotes;
  const hitPct = hitOption?.percentage ?? 0;
  const standPct = standOption?.percentage ?? 0;

  // Snapshot the final tallies so the resolve animation keeps showing them
  // even after the server clears the live vote.
  const snapshotRef = useRef({ hitVotes, standVotes, hitPct, standPct, leading: voteState.leadingOption });
  if (show) {
    snapshotRef.current = { hitVotes, standVotes, hitPct, standPct, leading: voteState.leadingOption };
  }

  const [resolved, setResolved] = useState<ResolvedState | null>(null);
  // Bumped when the hold ends so the next live vote replays its entrance.
  const [voteRound, setVoteRound] = useState(0);
  const prevActiveRef = useRef(voteState.active);

  // Vote ended → capture the winner to display.
  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = voteState.active;

    if (wasActive && !voteState.active && voteState.resolvedAction) {
      snapshotRef.current = {
        hitVotes,
        standVotes,
        hitPct,
        standPct,
        leading: voteState.leadingOption,
      };
      setResolved({
        winner: voteState.resolvedAction,
        byTie: voteState.isTie && voteState.resolvedByTieBreaker,
        key: Date.now(),
      });
    }
  }, [
    voteState.active,
    voteState.resolvedAction,
    voteState.isTie,
    voteState.resolvedByTieBreaker,
    hitVotes,
    standVotes,
    hitPct,
    standPct,
    voteState.leadingOption,
  ]);

  // New vote → switch to live countdown.
  useEffect(() => {
    if (voteState.active && resolved) {
      setResolved(null);
      setVoteRound((n) => n + 1);
    }
  }, [voteState.active, resolved?.key]);

  // STAND / bust / round end — no next vote in this round.
  useEffect(() => {
    if (!resolved) return;
    if (phase === 'DEALER_TURN' || phase === 'COOLDOWN' || phase === 'IDLE') {
      setResolved(null);
    }
  }, [phase, resolved?.key]);

  if (!show && !resolved) return null;

  const snap = snapshotRef.current;
  const counts = resolved
    ? { hitVotes: snap.hitVotes, standVotes: snap.standVotes, hitPct: snap.hitPct, standPct: snap.standPct }
    : { hitVotes, standVotes, hitPct, standPct };
  const leading = resolved ? resolved.winner : voteState.leadingOption;

  const cardClass = (option: PlayerActionDto): string => {
    const base = `vote-card vote-card--${option.toLowerCase()}`;
    const lead = leading === option ? ' vote-card--leading' : '';
    if (!resolved) return base + lead;
    return `${base}${lead} ${resolved.winner === option ? 'vote-card--winner' : 'vote-card--out'}`;
  };

  return (
    <section
      key={voteRound}
      className={`vote-panel vote-panel--live ${resolved ? 'vote-panel--resolved' : ''}`}
    >
      <div className="vote-panel__header">
        <span className="vote-panel__title">{resolved ? "CHAT'S CHOICE" : 'CHAT VOTE'}</span>
        {!resolved && (
          <span className="vote-panel__timer">
            {voteState.remainingSeconds}
            <small>s</small>
          </span>
        )}
        {resolved?.byTie && <span className="vote-panel__tie-tag">tie → default {resolved.winner}</span>}
      </div>

      <div className={`vote-panel__options ${resolved ? 'vote-panel__options--resolved' : ''}`}>
        <div className={cardClass('HIT')}>
          <div className="vote-card__row">
            <span className="vote-card__label">HIT</span>
            <div className="vote-card__stats">
              <span className="vote-card__count">{counts.hitVotes}</span>
              <span className="vote-card__pct">{counts.hitPct}%</span>
            </div>
          </div>
          <div className="vote-card__track">
            <div
              className="vote-card__fill vote-card__fill--hit"
              style={{ width: `${resolved ? (resolved.winner === 'HIT' ? 100 : 0) : counts.hitPct}%` }}
            />
          </div>
          {resolved?.winner === 'HIT' && <span className="vote-card__win">WINS</span>}
        </div>

        <div className={cardClass('STAND')}>
          <div className="vote-card__row">
            <span className="vote-card__label">STAND</span>
            <div className="vote-card__stats">
              <span className="vote-card__count">{counts.standVotes}</span>
              <span className="vote-card__pct">{counts.standPct}%</span>
            </div>
          </div>
          <div className="vote-card__track">
            <div
              className="vote-card__fill vote-card__fill--stand"
              style={{ width: `${resolved ? (resolved.winner === 'STAND' ? 100 : 0) : counts.standPct}%` }}
            />
          </div>
          {resolved?.winner === 'STAND' && <span className="vote-card__win">WINS</span>}
        </div>
      </div>
    </section>
  );
}
