import type { GamePhaseDto } from '@21twitch/shared';
import { formatRoundId, PHASE_LABELS } from '../utils/labels';

interface TopHudProps {
  roundId: string | null;
  phase: GamePhaseDto;
  connected: boolean;
}

/** Slim, minimal status bar — round id, current phase, live dot. */
export function TopHud({ roundId, phase, connected }: TopHudProps) {
  return (
    <header className="top-hud">
      <span className="top-hud__round">{formatRoundId(roundId)}</span>
      <span className="top-hud__phase">{PHASE_LABELS[phase]}</span>
      <span
        className={`top-hud__live ${connected ? 'is-online' : ''}`}
        title={connected ? 'Connected' : 'Offline'}
        aria-label={connected ? 'Connected' : 'Offline'}
      />
    </header>
  );
}
