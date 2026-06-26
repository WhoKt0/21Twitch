import { soundEngine } from '../audio/sound-engine';

interface SoundToggleProps {
  muted: boolean;
  onToggle: () => void;
}

/** Tiny, unobtrusive audio toggle tucked into the frame corner. */
export function SoundToggle({ muted, onToggle }: SoundToggleProps) {
  return (
    <button
      type="button"
      className={`sound-toggle ${muted ? 'sound-toggle--muted' : ''}`}
      aria-label={muted ? 'Unmute overlay sounds' : 'Mute overlay sounds'}
      onClick={() => {
        soundEngine.unlock();
        if (muted) soundEngine.play('click');
        onToggle();
      }}
    >
      {muted ? 'MUTED' : 'SND'}
    </button>
  );
}
