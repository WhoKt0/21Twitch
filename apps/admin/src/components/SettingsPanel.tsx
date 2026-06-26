import { useCallback, useEffect, useState } from 'react';
import type { ApiResponse, ServerConfigDto } from '@21twitch/shared';
import { useAdminApi } from '../hooks/useAdminApi';

const DEFAULT_CONFIG: ServerConfigDto = {
  pollDurationSeconds: 15,
  defaultRoundBreakSeconds: 30,
  continuousPlayDelaySeconds: 3,
  continuousPlayEnabled: true,
  tieBreakPolicy: 'STAND_ON_TIE',
  theme: 'default',
  overlayDebugControlsEnabled: true,
};

export function SettingsPanel() {
  const api = useAdminApi();
  const [config, setConfig] = useState<ServerConfigDto>(DEFAULT_CONFIG);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void api.getConfig().then((result) => {
      if (result.ok) {
        setConfig(result.data);
      }
    });
  }, [api]);

  const saveConfig = useCallback(
    async (next: ServerConfigDto) => {
      setSaving(true);
      setMessage(null);
      const result: ApiResponse<ServerConfigDto> = await api.updateConfig(next);
      setSaving(false);
      if (result.ok) {
        setConfig(result.data);
        setMessage('Settings saved');
      } else {
        setMessage(result.error.message);
      }
    },
    [api],
  );

  return (
    <section className="panel">
      <h2>Settings</h2>
      <div className="settings-grid">
        <label>
          Round break delay (seconds)
          <input
            type="number"
            min={1}
            max={600}
            value={config.defaultRoundBreakSeconds}
            disabled={saving}
            onChange={(e) => {
              const value = Number(e.target.value);
              setConfig((prev) => ({ ...prev, defaultRoundBreakSeconds: value }));
            }}
            onBlur={() => void saveConfig(config)}
          />
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={config.continuousPlayEnabled}
            disabled={saving}
            onChange={(e) => {
              const next = { ...config, continuousPlayEnabled: e.target.checked };
              setConfig(next);
              void saveConfig(next);
            }}
          />
          Безостановочный режим / Continuous play
        </label>
        <p className="hint">
          Continuous play: next round auto-starts after {config.continuousPlayDelaySeconds}s.
          When off, rounds return to idle after {config.defaultRoundBreakSeconds}s break.
        </p>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={config.overlayDebugControlsEnabled}
            disabled={saving}
            onChange={(e) => {
              const next = { ...config, overlayDebugControlsEnabled: e.target.checked };
              setConfig(next);
              void saveConfig(next);
            }}
          />
          Показывать тестовые кнопки в overlay / Show overlay debug controls
        </label>
        <p className="hint">
          Local/dev only — adds DEBUG HIT / DEBUG STAND on the OBS overlay. Not for production
          viewer input.
        </p>
        <label>
          Tie behavior
          <input type="text" value={config.tieBreakPolicy} disabled readOnly />
        </label>
        <p className="hint">Tie behavior: STAND_ON_TIE (REVOTE / STREAMER_DECIDES coming later)</p>
        <label>
          Theme
          <select disabled defaultValue="default">
            <option value="default">default</option>
          </select>
        </label>
      </div>
      {message && <p className="settings-message">{message}</p>}
    </section>
  );
}
