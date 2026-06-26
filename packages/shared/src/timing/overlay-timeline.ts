/** Shared overlay / round-end timing — single source of truth for server + overlay. */
export const OVERLAY_TIMING = {
  DEAL_ANIM_MS: 420,
  FLIP_ANIM_MS: 480,
  DEALER_FLIP_PAUSE_MS: 300,
  DEALER_STEP_MS: 600,
  DEALER_AFTER_LAST_CARD_PAUSE_MS: 500,
  RESULT_REVEAL_DELAY_MS: 500,
  RESULT_HOLD_MS: 3000,
  VOTE_RESOLVE_HOLD_MS: 1000,
  SCORE_BUMP_MS: 320,
  EFFECT_DURATION_MS: 480,
} as const;

export interface RoundEndVisualInput {
  hasDealerReveal: boolean;
  dealerExtraHits: number;
  isImmediateBust: boolean;
}

/** Total ms from round end until the result banner finishes (incl. hold). */
export function getRoundEndVisualDurationMs(input: RoundEndVisualInput): number {
  const {
    FLIP_ANIM_MS,
    DEALER_FLIP_PAUSE_MS,
    DEALER_STEP_MS,
    DEALER_AFTER_LAST_CARD_PAUSE_MS,
    RESULT_REVEAL_DELAY_MS,
    RESULT_HOLD_MS,
  } = OVERLAY_TIMING;

  if (!input.hasDealerReveal || input.isImmediateBust) {
    return RESULT_REVEAL_DELAY_MS + RESULT_HOLD_MS;
  }

  const extraHits = Math.max(0, input.dealerExtraHits);

  return (
    FLIP_ANIM_MS +
    DEALER_FLIP_PAUSE_MS +
    extraHits * DEALER_STEP_MS +
    DEALER_AFTER_LAST_CARD_PAUSE_MS +
    RESULT_REVEAL_DELAY_MS +
    RESULT_HOLD_MS
  );
}

/** Ms from round end until the result banner becomes visible (sound cue aligns here). */
export function getResultBannerShowDelayMs(input: RoundEndVisualInput): number {
  return getRoundEndVisualDurationMs(input) - OVERLAY_TIMING.RESULT_HOLD_MS;
}
