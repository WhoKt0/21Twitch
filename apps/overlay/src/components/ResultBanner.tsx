import type { GamePhaseDto, RoundResultDto } from '@21twitch/shared';

interface ResultBannerProps {
  result: RoundResultDto | null;
  phase: GamePhaseDto;
}

const RESULT_LABELS: Record<RoundResultDto, string> = {
  PLAYER_WIN: 'Community Wins!',
  DEALER_WIN: 'Dealer Wins',
  DRAW: 'Push — Draw',
  PLAYER_BUST: 'Community Bust',
  DEALER_BUST: 'Dealer Bust — Community Wins!',
  PLAYER_BLACKJACK: 'Blackjack!',
  DEALER_BLACKJACK: 'Dealer Blackjack',
};

export function ResultBanner({ result, phase }: ResultBannerProps) {
  if (!result || phase === 'COOLDOWN') return null;

  return (
    <div className="result-banner" role="status">
      {RESULT_LABELS[result]}
    </div>
  );
}
