import type { CSSProperties } from 'react';
import type { SceneEffect } from '../hooks/useOverlayVisuals';

interface EventEffectsLayerProps {
  effect: SceneEffect;
}

const FLASH_EFFECTS: SceneEffect[] = [
  'player-bust',
  'win',
  'blackjack',
  'lose',
  'draw',
  'dealer-reveal',
];

const PARTICLE_EFFECTS: SceneEffect[] = ['win', 'blackjack', 'player-bust'];

/** Momentary FX for impactful game events only — no decorative full-screen flashes. */
export function EventEffectsLayer({ effect }: EventEffectsLayerProps) {
  if (!effect || !FLASH_EFFECTS.includes(effect)) return null;

  const showParticles = PARTICLE_EFFECTS.includes(effect);

  return (
    <div className={`fx-layer fx-layer--${effect}`} aria-hidden>
      <div className="fx-layer__flash" />
      {showParticles && (
        <div className="fx-layer__particles">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="fx-layer__pixel" style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
      )}
    </div>
  );
}
