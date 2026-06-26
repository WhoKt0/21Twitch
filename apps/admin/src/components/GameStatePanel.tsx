import type { PublicGameStateDto } from '@21twitch/shared';

interface GameStatePanelProps {
  gameState: PublicGameStateDto | null;
}

export function GameStatePanel({ gameState }: GameStatePanelProps) {
  if (!gameState) {
    return (
      <section className="panel">
        <h2>Game State</h2>
        <p>Waiting for server…</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>Game State</h2>
      <dl className="state-list">
        <div>
          <dt>Phase</dt>
          <dd>{gameState.phase}</dd>
        </div>
        <div>
          <dt>Round</dt>
          <dd>{gameState.roundId ?? '—'}</dd>
        </div>
        <div>
          <dt>Player score</dt>
          <dd>{gameState.playerHand.value}</dd>
        </div>
        <div>
          <dt>Dealer score</dt>
          <dd>{gameState.dealerHand.value}</dd>
        </div>
        <div>
          <dt>Result</dt>
          <dd>{gameState.result ?? '—'}</dd>
        </div>
      </dl>
    </section>
  );
}
