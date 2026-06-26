import type { TieBreakPolicyDto, ServerConfigDto, AppSettingsDto } from '@21twitch/shared';

export interface ServerConfig {
  host: string;
  port: number;
  pollDurationSeconds: number;
  voteBetweenVotesDelaySeconds: number;
  defaultRoundBreakSeconds: number;
  continuousPlayDelaySeconds: number;
  continuousPlayEnabled: boolean;
  tieBreakPolicy: TieBreakPolicyDto;
  theme: string;
  overlayDebugControlsEnabled: boolean;
}

const VALID_TIE_POLICIES: TieBreakPolicyDto[] = [
  'STAND_ON_TIE',
  'RANDOM_ON_TIE',
  'REVOTE_ON_TIE',
  'STREAMER_DECIDES',
];

export function loadConfig(): ServerConfig {
  const tieBreakPolicy = process.env.TIE_BREAK_POLICY ?? 'STAND_ON_TIE';

  return {
    host: process.env.HOST ?? '0.0.0.0',
    port: Number(process.env.PORT ?? 3001),
    pollDurationSeconds: Number(process.env.POLL_DURATION_SECONDS ?? 15),
    voteBetweenVotesDelaySeconds: Number(process.env.VOTE_BETWEEN_VOTES_DELAY_SECONDS ?? 3),
    defaultRoundBreakSeconds: Number(process.env.DEFAULT_ROUND_BREAK_SECONDS ?? 30),
    continuousPlayDelaySeconds: Number(process.env.CONTINUOUS_PLAY_DELAY_SECONDS ?? 3),
    continuousPlayEnabled: process.env.CONTINUOUS_PLAY_ENABLED !== 'false',
    tieBreakPolicy: VALID_TIE_POLICIES.includes(tieBreakPolicy as TieBreakPolicyDto)
      ? (tieBreakPolicy as TieBreakPolicyDto)
      : 'STAND_ON_TIE',
    theme: process.env.THEME ?? 'default',
    overlayDebugControlsEnabled: process.env.OVERLAY_DEBUG_CONTROLS !== 'false',
  };
}

export function toAppSettingsDto(config: ServerConfig): AppSettingsDto {
  return {
    overlayDebugControlsEnabled: config.overlayDebugControlsEnabled,
  };
}

export function toServerConfigDto(config: ServerConfig): ServerConfigDto {
  return {
    pollDurationSeconds: config.pollDurationSeconds,
    voteBetweenVotesDelaySeconds: config.voteBetweenVotesDelaySeconds,
    defaultRoundBreakSeconds: config.defaultRoundBreakSeconds,
    continuousPlayDelaySeconds: config.continuousPlayDelaySeconds,
    continuousPlayEnabled: config.continuousPlayEnabled,
    tieBreakPolicy: config.tieBreakPolicy,
    theme: config.theme,
    overlayDebugControlsEnabled: config.overlayDebugControlsEnabled,
  };
}
