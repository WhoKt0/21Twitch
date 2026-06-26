import type { useAdminApi } from '../hooks/useAdminApi';

interface ControlButtonsProps {
  api: ReturnType<typeof useAdminApi>;
}

export function ControlButtons({ api }: ControlButtonsProps) {
  return (
    <section className="panel">
      <h2>Controls</h2>
      <div className="button-grid">
        <button type="button" onClick={() => void api.startRound()}>
          Start Round
        </button>
        <button type="button" className="secondary" onClick={() => void api.resetGame()}>
          Reset Game
        </button>
        <button type="button" onClick={() => void api.forceHit()}>
          Force HIT
        </button>
        <button type="button" onClick={() => void api.forceStand()}>
          Force STAND
        </button>
      </div>
    </section>
  );
}
