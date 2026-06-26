/** Lightweight neon outer frame — pixel-style corner brackets + thin glow edge. */
export function SceneFrame() {
  return (
    <div className="scene-frame" aria-hidden>
      <span className="scene-frame__edge" />
      <span className="scene-frame__corner scene-frame__corner--tl" />
      <span className="scene-frame__corner scene-frame__corner--tr" />
      <span className="scene-frame__corner scene-frame__corner--bl" />
      <span className="scene-frame__corner scene-frame__corner--br" />
    </div>
  );
}
