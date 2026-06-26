import type { HandDto } from '@21twitch/shared';
import { Card } from './Card';

interface DealerAreaProps {
  hand: HandDto;
}

export function DealerArea({ hand }: DealerAreaProps) {
  return (
    <section className="hand-area hand-area--dealer">
      <h2 className="hand-label">Dealer</h2>
      <div className="hand-cards">
        {hand.cards.map((card) => (
          <Card key={card.id} card={card} themeAssetBase="/themes/default/cards" />
        ))}
      </div>
      <p className="hand-score">Score: {hand.value}</p>
    </section>
  );
}
