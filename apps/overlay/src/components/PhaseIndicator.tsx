import type { GamePhaseDto } from '@21twitch/shared';

interface PhaseIndicatorProps {
  phase: GamePhaseDto;
  connected: boolean;
}

const PHASE_LABELS: Record<GamePhaseDto, string> = {
  IDLE: 'Waiting for round',
  ROUND_STARTING: 'Round starting',
  INITIAL_DEAL: 'Dealing cards',
  WAITING_FOR_PLAYER_DECISION: 'Chat decides next move',
  VOTING_OPEN: 'Vote open',
  APPLYING_PLAYER_ACTION: 'Applying action',
  DEALER_TURN: 'Dealer turn',
  ROUND_FINISHED: 'Round finished',
  COOLDOWN: 'Cooldown',
};

export function PhaseIndicator({ phase, connected }: PhaseIndicatorProps) {
  return (
    <div className="phase-indicator">
      <span className={`connection-dot ${connected ? 'is-online' : ''}`} />
      <span>{PHASE_LABELS[phase]}</span>
    </div>
  );
}
