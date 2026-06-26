import type { HandDto } from '@21twitch/shared';
import { Card } from './Card';

interface CommunityHandProps {
  hand: HandDto;
  isActive: boolean;
  dealingCardIds: Set<string>;
  flippingCardIds: Set<string>;
  scoreBump: boolean;
}

export function CommunityHand({
  hand,
  isActive,
  dealingCardIds,
  flippingCardIds,
  scoreBump,
}: CommunityHandProps) {
  return (
    <section className={`hand-zone hand-zone--community ${isActive ? 'hand-zone--active' : ''}`}>
      <div className="hand-zone__header">
        <h2 className="hand-zone__label">COMMUNITY</h2>
        <p className={`hand-zone__score ${scoreBump ? 'hand-zone__score--bump' : ''}`}>
          <span className="hand-zone__score-value">{hand.value}</span>
          {hand.isSoft && <span className="hand-zone__soft">soft</span>}
        </p>
      </div>
      <div className="hand-zone__cards hand-zone__cards--dominant">
        {hand.cards.map((card, index) => (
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
