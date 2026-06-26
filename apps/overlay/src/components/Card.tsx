import type { CardDto } from '@21twitch/shared';

const SUIT_SYMBOL: Record<CardDto['suit'], string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

const SUIT_COLOR: Record<CardDto['suit'], string> = {
  hearts: 'red',
  diamonds: 'red',
  clubs: 'black',
  spades: 'black',
};

interface CardProps {
  card: CardDto;
  /** Future: path prefix like /themes/default/cards */
  themeAssetBase?: string;
}

export function Card({ card, themeAssetBase }: CardProps) {
  if (card.hidden) {
    return (
      <div className="card card--hidden" data-theme-asset-base={themeAssetBase}>
        <span className="card-back">?</span>
      </div>
    );
  }

  const color = SUIT_COLOR[card.suit];
  return (
    <div
      className={`card card--${color}`}
      data-card-id={card.id}
      data-theme-asset-base={themeAssetBase}
      aria-label={`${card.rank} of ${card.suit}`}
    >
      <span className="card-rank">{card.rank}</span>
      <span className="card-suit">{SUIT_SYMBOL[card.suit]}</span>
    </div>
  );
}
