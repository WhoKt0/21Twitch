import type { HandDto } from '@21twitch/shared';
import { Card } from './Card';
import { scoreCards } from '../utils/score';

interface DealerHandProps {
  hand: HandDto;
  isActive: boolean;
  dealingCardIds: Set<string>;
  flippingCardIds: Set<string>;
  scoreBump: boolean;
  /** Number of dealer cards to show during the staggered reveal (null = all). */
  visibleCount: number | null;
}

export function DealerHand({
  hand,
  isActive,
  dealingCardIds,
  flippingCardIds,
  scoreBump,
  visibleCount,
}: DealerHandProps) {
  const total = hand.cards.length;
  const sequencing = visibleCount != null && visibleCount < total;
  const visibleCards = sequencing ? hand.cards.slice(0, visibleCount ?? total) : hand.cards;

  // While revealing, show the progressively building total of revealed cards.
  const displayValue = sequencing ? scoreCards(visibleCards) : hand.value;

  return (
    <section className={`hand-zone hand-zone--dealer ${isActive ? 'hand-zone--active' : ''}`}>
      <div className="hand-zone__header hand-zone__header--dealer">
        <h2 className="hand-zone__label">DEALER</h2>
        <p className={`hand-zone__score ${scoreBump ? 'hand-zone__score--bump' : ''}`}>
          <span className="hand-zone__score-value">{displayValue}</span>
          {!sequencing && hand.isSoft && <span className="hand-zone__soft">soft</span>}
        </p>
      </div>
      <div className="hand-zone__cards">
        {visibleCards.map((card, index) => (
          <Card
            key={card.id}
            card={card}
            index={index}
            isDealing={dealingCardIds.has(card.id)}
            isFlipping={flippingCardIds.has(card.id)}
            themeAssetBase="/themes/default/cards"
          />
        ))}
      </div>
    </section>
  );
}
