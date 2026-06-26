import { useEffect, useRef, useState } from 'react';
import {
  applyWsMessage,
  parseWsMessage,
  type AppSettingsDto,
  type GameEventDto,
  type PublicGameStateDto,
  type VoteStateDto,
} from '@21twitch/shared';

const WS_URL =
  import.meta.env.VITE_WS_URL ??
  `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;

const EMPTY_VOTE: VoteStateDto = {
  active: false,
  options: [],
  totalVotes: 0,
  hitVotes: 0,
  standVotes: 0,
  isTie: false,
  leadingOption: null,
  tieBreakPolicy: 'STAND_ON_TIE',
  resolvedAction: null,
  resolvedByTieBreaker: false,
  durationSeconds: 0,
  remainingSeconds: 0,
  winnerId: null,
};

const DEFAULT_SETTINGS: AppSettingsDto = {
  overlayDebugControlsEnabled: true,
};

const RECONNECT_MS = 2000;

/** Capped event log size — enough to never drop unprocessed live events. */
const MAX_EVENTS = 40;

/** Live game event with a monotonic client sequence so consumers never reprocess. */
export interface OverlayEvent extends GameEventDto {
  seq: number;
}

export function useGameSocket() {
  const [gameState, setGameState] = useState<PublicGameStateDto | null>(null);
  const [voteState, setVoteState] = useState<VoteStateDto>(EMPTY_VOTE);
  const [settings, setSettings] = useState<AppSettingsDto>(DEFAULT_SETTINGS);
  const [events, setEvents] = useState<OverlayEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const eventSeqRef = useRef(0);

  useEffect(() => {
    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    function scheduleReconnect(): void {
      if (disposed) return;
      const delay = Math.min(RECONNECT_MS * (reconnectAttemptRef.current + 1), 10_000);
      reconnectTimer = setTimeout(connect, delay);
      reconnectAttemptRef.current += 1;
    }

    function connect(): void {
      const socket = new WebSocket(WS_URL);
      socketRef.current = socket;

      socket.onopen = () => {
        if (!disposed) {
          setConnected(true);
          reconnectAttemptRef.current = 0;
        }
      };

      socket.onclose = () => {
        if (!disposed) {
          setConnected(false);
          scheduleReconnect();
        }
      };

      socket.onerror = () => {
        socket.close();
      };

      socket.onmessage = (message) => {
        const parsed = parseWsMessage(message.data as string);
        if (!parsed) return;

        applyWsMessage(parsed, {
          onStateSync: (nextGameState, nextVoteState, nextSettings) => {
            setGameState(nextGameState);
            setVoteState(nextVoteState);
            setSettings(nextSettings);
          },
          onVoteUpdate: setVoteState,
          onGameEvent: (event) => {
            eventSeqRef.current += 1;
            const seq = eventSeqRef.current;
            setEvents((prev) => [...prev.slice(-(MAX_EVENTS - 1)), { ...event, seq }]);
          },
          onError: (_code, errorMessage) => {
            setLastError(errorMessage);
          },
        });
      };
    }

    connect();

    return () => {
      disposed = true;
      clearTimeout(reconnectTimer);
      socketRef.current?.close();
    };
  }, []);

  return { gameState, voteState, settings, events, connected, lastError };
}
