import { useGameSocket } from './hooks/useGameSocket';
import { useOverlayVisuals } from './hooks/useOverlayVisuals';
import { useOverlaySounds } from './hooks/useOverlaySounds';
import { useMuted } from './hooks/useMuted';
import { OverlayScene } from './components/OverlayScene';

export function App() {
  const { gameState, voteState, settings, events, connected } = useGameSocket();
  const visuals = useOverlayVisuals(gameState, events);
  const [muted, toggleMuted] = useMuted();

  useOverlaySounds(events, gameState, muted);

  if (!gameState) {
    return (
      <div className="overlay-scene overlay-scene--loading">
        <div className="loading-pill">{connected ? 'SYNCING TABLE…' : 'CONNECTING…'}</div>
      </div>
    );
  }

  return (
    <OverlayScene
      gameState={gameState}
      voteState={voteState}
      settings={settings}
      connected={connected}
      visuals={visuals}
      muted={muted}
      onToggleMuted={toggleMuted}
    />
  );
}
