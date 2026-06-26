import { useEffect, useState } from 'react';
import type { GamePhaseDto, RoundResultDto } from '@21twitch/shared';
import { OVERLAY_TIMING } from '@21twitch/shared';
import { OUTCOME_HEADLINE, outcomeCategory, RESULT_LABELS } from '../utils/labels';

interface ResultBannerProps {
  result: RoundResultDto | null;
  phase: GamePhaseDto;
  /** Wait until dealer reveal/hits finish before showing the banner. */
  outcomeBlocked: boolean;
}

const { RESULT_REVEAL_DELAY_MS, RESULT_HOLD_MS } = OVERLAY_TIMING;

export function ResultBanner({ result, phase, outcomeBlocked }: ResultBannerProps) {
  const [visible, setVisible] = useState(false);

  // Show only after dealer sequence completes; hold timer starts when visible.
  useEffect(() => {
    if (!result || phase === 'IDLE' || outcomeBlocked) {
      setVisible(false);
      return;
    }

    setVisible(false);
    const showTimer = setTimeout(() => setVisible(true), RESULT_REVEAL_DELAY_MS);
    return () => clearTimeout(showTimer);
  }, [result, phase, outcomeBlocked]);

  useEffect(() => {
    if (!visible) return;
    const hideTimer = setTimeout(() => setVisible(false), RESULT_HOLD_MS);
    return () => clearTimeout(hideTimer);
  }, [visible, result]);

  if (!result || !visible) return null;

  const category = outcomeCategory(result);

  return (
    <div className={`outcome outcome--${category}`} role="status">
      <div className="outcome__dim" />
      <div className="outcome__lines outcome__lines--a" />
      <div className="outcome__lines outcome__lines--b" />
      <div className="outcome__content">
        <span className="outcome__headline" data-text={OUTCOME_HEADLINE[category]}>
          {OUTCOME_HEADLINE[category]}
        </span>
        <span className="outcome__sub">{RESULT_LABELS[result]}</span>
      </div>
    </div>
  );
}
