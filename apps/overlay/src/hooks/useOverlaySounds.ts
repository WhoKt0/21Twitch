import { useEffect, useRef } from 'react';
import type { PublicGameStateDto } from '@21twitch/shared';
import { getResultBannerShowDelayMs } from '@21twitch/shared';
import { soundEngine } from '../audio/sound-engine';
import type { OverlayEvent } from './useGameSocket';

/**
 * Plays subtle procedural sounds in response to live game events.
 * State-sync replays never reach here — only live `GAME_EVENT`s carry a seq.
 */
export function useOverlaySounds(
  events: OverlayEvent[],
  gameState: PublicGameStateDto | null,
  muted: boolean,
): void {
  const lastSeqRef = useRef(0);
  const soundTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const roundCtxRef = useRef({ dealerRevealed: false });

  const clearSoundTimers = (): void => {
    for (const t of soundTimersRef.current) clearTimeout(t);
    soundTimersRef.current = [];
  };

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    return () => clearSoundTimers();
  }, []);

  useEffect(() => {
    const fresh = events.filter((e) => e.seq > lastSeqRef.current);
    if (fresh.length === 0) return;
    lastSeqRef.current = fresh[fresh.length - 1]!.seq;

    for (const event of fresh) {
      if (event.type === 'ROUND_STARTED') {
        clearSoundTimers();
        roundCtxRef.current.dealerRevealed = false;
      }

      switch (event.type) {
        case 'CARD_DEALT':
          // Dealer-turn draws are voiced by the staggered reveal sequence.
          if (event.payload.context !== 'dealer-turn') soundEngine.play('deal');
          break;
        case 'DEALER_REVEALED':
          roundCtxRef.current.dealerRevealed = true;
          // Flip sound is played by the reveal sequence (kept in sync with the flip).
          break;
        case 'VOTING_FINISHED':
          soundEngine.play('voteResolve');
          break;
        case 'PLAYER_BUST':
          soundEngine.play('bust');
          break;
        case 'ROUND_FINISHED': {
          const result = gameState?.result;
          if (!result || result === 'PLAYER_BUST') break;

          const delay = getResultBannerShowDelayMs({
            hasDealerReveal: roundCtxRef.current.dealerRevealed,
            dealerExtraHits: Math.max(0, (gameState?.dealerHand.cards.length ?? 2) - 2),
            isImmediateBust: false,
          });

          clearSoundTimers();
          const playOutcome = (): void => {
            if (result === 'PLAYER_BLACKJACK') soundEngine.play('blackjack');
            else if (result === 'PLAYER_WIN' || result === 'DEALER_BUST') soundEngine.play('win');
            else if (result === 'DRAW') soundEngine.play('draw');
            else soundEngine.play('lose');
          };

          if (delay <= 0) {
            playOutcome();
          } else {
            soundTimersRef.current.push(setTimeout(playOutcome, delay));
          }
          break;
        }
        default:
          break;
      }
    }
  }, [events, gameState]);
}
