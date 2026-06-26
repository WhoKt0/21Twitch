import type { CSSProperties } from 'react';
import type { CardDto } from '@21twitch/shared';

const SUIT_SYMBOL: Record<CardDto['suit'], string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

interface CardProps {
  card: CardDto;
  index?: number;
  isDealing?: boolean;
  isFlipping?: boolean;
  /** Future: path prefix like /themes/default/cards */
  themeAssetBase?: string;
}

export function Card({
  card,
  index = 0,
  isDealing = false,
  isFlipping = false,
  themeAssetBase,
}: CardProps) {
  const rotation = ((index % 5) - 2) * 2.5;
  const offsetY = Math.abs(index % 3) * 2;

  const classNames = [
    'card',
    card.hidden ? 'card--hidden' : `card--${card.suit === 'hearts' || card.suit === 'diamonds' ? 'red' : 'black'}`,
    isDealing ? 'card--dealing' : '',
    isFlipping ? 'card--flipping' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (card.hidden) {
    return (
      <div
        className={classNames}
        style={{ '--card-rot': `${rotation}deg`, '--card-y': `${offsetY}px` } as CSSProperties}
        data-theme-asset-base={themeAssetBase}
      >
        <div className="card__back">
          <span className="card__back-gem" />
          <span className="card__back-pattern" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={classNames}
      style={{ '--card-rot': `${rotation}deg`, '--card-y': `${offsetY}px` } as CSSProperties}
      data-card-id={card.id}
      data-theme-asset-base={themeAssetBase}
      aria-label={`${card.rank} of ${card.suit}`}
    >
      <div className="card__face">
        <span className="card__corner card__corner--tl">
          <span className="card__rank">{card.rank}</span>
          <span className="card__suit">{SUIT_SYMBOL[card.suit]}</span>
        </span>
        <span className="card__suit card__suit--center">{SUIT_SYMBOL[card.suit]}</span>
        <span className="card__corner card__corner--br">
          <span className="card__rank">{card.rank}</span>
          <span className="card__suit">{SUIT_SYMBOL[card.suit]}</span>
        </span>
        <span className="card__shine" />
      </div>
    </div>
  );
}
