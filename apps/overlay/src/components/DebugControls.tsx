import { useCallback, useState } from 'react';
import type { GamePhaseDto } from '@21twitch/shared';
import { useOverlayApi } from '../hooks/useOverlayApi';
import { soundEngine } from '../audio/sound-engine';

interface DebugControlsProps {
  enabled: boolean;
  phase: GamePhaseDto;
}

const DECISION_PHASES: GamePhaseDto[] = ['WAITING_FOR_PLAYER_DECISION', 'VOTING_OPEN'];

/**
 * LOCAL DEV ONLY — instant vote resolver for visual testing in OBS.
 * Not intended as final Twitch viewer input. Hidden when admin disables.
 */
export function DebugControls({ enabled, phase }: DebugControlsProps) {
  const api = useOverlayApi();
  const [debugMessage, setDebugMessage] = useState<string | null>(null);

  const canAct = DECISION_PHASES.includes(phase);

  const resolve = useCallback(
    async (action: 'HIT' | 'STAND') => {
      soundEngine.unlock();
      soundEngine.play('click');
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
    <footer className="debug-layer">
      <span className="debug-layer__tag">DEV</span>
      <div className="debug-layer__buttons">
        <button
          type="button"
          className="debug-layer__btn debug-layer__btn--hit"
          disabled={!canAct}
          onClick={() => void resolve('HIT')}
        >
          DEBUG HIT
        </button>
        <button
          type="button"
          className="debug-layer__btn debug-layer__btn--stand"
          disabled={!canAct}
          onClick={() => void resolve('STAND')}
        >
          DEBUG STAND
        </button>
      </div>
      {debugMessage && <p className="debug-layer__msg">{debugMessage}</p>}
    </footer>
  );
}
