import { useGameSocket } from './hooks/useGameSocket';
import { useAdminApi } from './hooks/useAdminApi';
import { GameStatePanel } from './components/GameStatePanel';
import { ControlButtons } from './components/ControlButtons';
import { SettingsPanel } from './components/SettingsPanel';
import { VoteDebugPanel } from './components/VoteDebugPanel';

export function App() {
  const { gameState, voteState, connected } = useGameSocket();
  const api = useAdminApi();

  return (
    <div className="admin-layout">
      <header className="admin-header">
        <h1>21 Twitch — Streamer Admin</h1>
        <span className={`status ${connected ? 'online' : 'offline'}`}>
          {connected ? 'Live' : 'Disconnected'}
        </span>
      </header>

      <div className="admin-grid">
        <GameStatePanel gameState={gameState} />
        <ControlButtons api={api} />
        <VoteDebugPanel voteState={voteState} api={api} />
        <SettingsPanel />
      </div>
    </div>
  );
}
