import type { HandDto } from '@21twitch/shared';
import { Card } from './Card';

interface PlayerAreaProps {
  hand: HandDto;
}

export function PlayerArea({ hand }: PlayerAreaProps) {
  return (
    <section className="hand-area hand-area--player">
      <h2 className="hand-label">Community</h2>
      <div className="hand-cards">
        {hand.cards.map((card) => (
          <Card key={card.id} card={card} themeAssetBase="/themes/default/cards" />
        ))}
      </div>
      <p className="hand-score">Score: {hand.value}</p>
    </section>
  );
}
