import { useGameSocket } from './hooks/useGameSocket';
import { DealerArea } from './components/DealerArea';
import { PlayerArea } from './components/PlayerArea';
import { PhaseIndicator } from './components/PhaseIndicator';
import { VotePanel } from './components/VotePanel';
import { ResultBanner } from './components/ResultBanner';
import { DebugControls } from './components/DebugControls';

export function App() {
  const { gameState, voteState, settings, connected } = useGameSocket();

  if (!gameState) {
    return (
      <div className="overlay">
        <div className="status-pill">{connected ? 'Loading…' : 'Connecting…'}</div>
      </div>
    );
  }

  return (
    <div className="overlay">
      <header className="overlay-header">
        <h1 className="game-title">Community 21</h1>
        <PhaseIndicator phase={gameState.phase} connected={connected} />
      </header>

      <main className="table-layout">
        <DealerArea hand={gameState.dealerHand} />
        <PlayerArea hand={gameState.playerHand} />
      </main>

      <VotePanel voteState={voteState} phase={gameState.phase} />
      <ResultBanner result={gameState.result} phase={gameState.phase} />
      <DebugControls enabled={settings.overlayDebugControlsEnabled} phase={gameState.phase} />
    </div>
  );
}
