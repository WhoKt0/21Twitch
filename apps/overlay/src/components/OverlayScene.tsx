import type { AppSettingsDto, GamePhaseDto, PublicGameStateDto, VoteStateDto } from '@21twitch/shared';
import type { OverlayVisualState } from '../hooks/useOverlayVisuals';
import { SceneFrame } from './SceneFrame';
import { SoundToggle } from './SoundToggle';
import { TableBackground } from './TableBackground';
import { TopHud } from './TopHud';
import { DealerHand } from './DealerHand';
import { CommunityHand } from './CommunityHand';
import { VotePanel } from './VotePanel';
import { ResultBanner } from './ResultBanner';
import { EventEffectsLayer } from './EventEffectsLayer';
import { DebugControls } from './DebugControls';

interface OverlaySceneProps {
  gameState: PublicGameStateDto;
  voteState: VoteStateDto;
  settings: AppSettingsDto;
  connected: boolean;
  visuals: OverlayVisualState;
  muted: boolean;
  onToggleMuted: () => void;
}

export function OverlayScene({
  gameState,
  voteState,
  settings,
  connected,
  visuals,
  muted,
  onToggleMuted,
}: OverlaySceneProps) {
  const bustActive = visuals.sceneEffect === 'player-bust' || gameState.result === 'PLAYER_BUST';

  return (
    <div className={`overlay-scene ${bustActive ? 'overlay-scene--bust' : ''}`}>
      {/* Layer 0–1: table + ambient glow */}
      <TableBackground />
      <div className="table-glow" aria-hidden />

      {/* Layer 2–3: cards + minimal HUD */}
      <div className="scene-ui">
        <TopHud roundId={gameState.roundId} phase={gameState.phase} connected={connected} />

        <main className="playfield">
          <div className="playfield__dealer">
            <DealerHand
              hand={gameState.dealerHand}
              isActive={visuals.activeHand === 'dealer'}
              dealingCardIds={visuals.dealingCardIds}
              flippingCardIds={visuals.flippingCardIds}
              scoreBump={visuals.scoreBump === 'dealer'}
              visibleCount={visuals.dealerVisibleCount}
            />
          </div>

          <div className="playfield__divider" aria-hidden>
            <span className="playfield__divider-gem" />
          </div>

          <div className="playfield__community">
            <CommunityHand
              hand={gameState.playerHand}
              isActive={visuals.activeHand === 'player'}
              dealingCardIds={visuals.dealingCardIds}
              flippingCardIds={visuals.flippingCardIds}
              scoreBump={visuals.scoreBump === 'player'}
            />
          </div>
        </main>

        <footer className="scene-bottom">
          <VotePanel voteState={voteState} phase={gameState.phase} />
          <DebugControls
            enabled={settings.overlayDebugControlsEnabled}
            phase={gameState.phase as GamePhaseDto}
          />
        </footer>
      </div>

      {/* Layer 4: momentary FX */}
      <EventEffectsLayer effect={visuals.sceneEffect} />

      {/* Layer 5: result banner */}
      <ResultBanner
        result={gameState.result}
        phase={gameState.phase}
        outcomeBlocked={visuals.outcomeBlocked}
      />

      {/* Layer 6: outer frame + audio toggle */}
      <SceneFrame />
      <SoundToggle muted={muted} onToggle={onToggleMuted} />
    </div>
  );
}
