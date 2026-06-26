import { useCallback, useState } from 'react';
import type { GamePhaseDto } from '@21twitch/shared';
import { useOverlayApi } from '../hooks/useOverlayApi';

interface DebugControlsProps {
  enabled: boolean;
  phase: GamePhaseDto;
}

const DECISION_PHASES: GamePhaseDto[] = ['WAITING_FOR_PLAYER_DECISION', 'VOTING_OPEN'];

/**
 * Local/dev visual testing controls only — not final Twitch viewer input.
 * Hidden unless enabled from the admin panel.
 */
export function DebugControls({ enabled, phase }: DebugControlsProps) {
  const api = useOverlayApi();
  const [debugMessage, setDebugMessage] = useState<string | null>(null);

  const canAct = DECISION_PHASES.includes(phase);

  const resolve = useCallback(
    async (action: 'HIT' | 'STAND') => {
      setDebugMessage(null);
      const result = await api.debugResolveVote(action);
      if (!result.ok) {
        setDebugMessage(result.error.message);
        setTimeout(() => setDebugMessage(null), 3000);
      }
    },
    [api],
  );

  if (!enabled) return null;

  return (
    <footer className="debug-controls">
      <p className="debug-controls-label">DEV / local testing only</p>
      <div className="debug-controls-buttons">
        <button
          type="button"
          className="debug-btn debug-btn--hit"
          disabled={!canAct}
          onClick={() => void resolve('HIT')}
        >
          DEBUG HIT
        </button>
        <button
          type="button"
          className="debug-btn debug-btn--stand"
          disabled={!canAct}
          onClick={() => void resolve('STAND')}
        >
          DEBUG STAND
        </button>
      </div>
      {debugMessage && <p className="debug-controls-error">{debugMessage}</p>}
    </footer>
  );
}
