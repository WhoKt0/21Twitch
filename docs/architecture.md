# Architecture

## Overview

21 Twitch separates **pure domain logic**, **server orchestration**, **overlay rendering**, and **admin control**. Data crosses boundaries only as typed DTOs (`@21twitch/shared`).

```
┌──────────────────────────────────────────────────────────────┐
│                     Presentation layer                        │
│  ┌─────────────────┐              ┌─────────────────┐        │
│  │  apps/overlay   │              │   apps/admin    │        │
│  │  OBS Browser    │              │  streamer UI    │        │
│  │  React + Vite   │              │  React + Vite   │        │
│  └────────┬────────┘              └────────┬────────┘        │
│           │  WsMessage (typed)              │  REST + WS      │
└───────────┼─────────────────────────────────┼────────────────┘
            │                                 │
            ▼                                 ▼
┌──────────────────────────────────────────────────────────────┐
│                   apps/server (orchestration)                 │
│  GameController ──► GameEngine (@21twitch/core)             │
│       │                                                       │
│       └── VoteProvider interface ◄── MockVoteService (MVP)    │
│            (future: TwitchPollAdapter)                        │
│  mapPublicState() — never sends getInternalState() to clients │
└──────────────────────────────────────────────────────────────┘
            │
            ▼
┌──────────────────────────────────────────────────────────────┐
│              packages/core (pure domain — no I/O)               │
│  GameEngine, deck, scoring, dealer rules, round results       │
└──────────────────────────────────────────────────────────────┘
```

## Data flow

### Round start (admin → server → clients)

1. Admin `POST /api/admin/start-round`
2. `GameController.startRound()` validates phase, calls `GameEngine.startRound()`
3. Engine emits domain events (`ROUND_STARTED`, `CARD_DEALT`, `PHASE_CHANGED`)
4. Controller maps `getPublicState()` → `PublicGameStateDto`, broadcasts `STATE_SYNC` over WebSocket
5. Overlay/admin receive `STATE_SYNC` and re-render

### Community decision (vote → action)

1. Engine enters `WAITING_FOR_PLAYER_DECISION`
2. Controller calls `engine.enterVotingPhase()` → `VOTING_OPEN`
3. `VoteProvider.startVote()` runs countdown; mock votes via `POST /api/admin/mock-vote`
4. Vote updates broadcast as `VOTE_UPDATE`; lifecycle as `GAME_EVENT` (`VOTING_*`)
5. On finish, `resolveVoteWinner()` picks HIT or STAND (ties/zero votes → STAND)
6. Controller calls `engine.applyPlayerAction()` — engine enforces phase guards

### Force action (admin override)

1. Admin `POST /api/admin/force-action` with `{ action: "HIT" | "STAND" }`
2. Server validates phase is `WAITING_FOR_PLAYER_DECISION` or `VOTING_OPEN`
3. Active vote is cancelled; action applied through the same engine path as vote winner
4. Returns `409` with `ADMIN_OVERRIDE_REQUIRED` if phase is wrong

## Layer responsibilities

### Pure domain logic (`packages/core`)

- Standard 52-card deck, hand scoring (aces 1/11), bust/blackjack detection
- Dealer stands on **all 17s including soft 17** (`rules/dealer.ts`)
- `GameEngine` state machine with typed `GameEngineError`
- `getPublicState()` hides dealer hole card until reveal
- `getInternalState()` for server debugging only — never sent to clients
- **No** React, DOM, WebSocket, Fastify, Twitch, or OBS imports

### Shared contracts (`packages/shared`)

- DTOs: `PublicGameStateDto`, `VoteStateDto`, `GameEventDto`
- WebSocket: discriminated `WsMessage` union (`STATE_SYNC`, `GAME_EVENT`, `VOTE_UPDATE`, `ERROR`)
- REST: `ApiResponse<T>` with `{ ok, data }` or `{ ok, error }`
- `parseWsMessage()` / `applyWsMessage()` for client handlers

### Server orchestration (`apps/server`)

- Owns single `GameEngine` instance
- Depends on `VoteProvider` **interface**, not concrete mock
- `MockVoteService` implements local timer voting for MVP
- Cooldown timer, auto-next-round, config from env
- `assertPublicSnapshot()` guards against internal state leaks
- Broadcasts typed `WsMessage` payloads only

### Overlay rendering (`apps/overlay`)

- Subscribes to WebSocket; no direct `@21twitch/core` import
- Layered scene: table background → ambient glow → hands/cards → slim HUD → vote panel → event FX → result banner → neon outer frame
- Live `GAME_EVENT`s carry a monotonic client `seq` (assigned in `useGameSocket`); `useOverlayVisuals` and `useOverlaySounds` track the last seq so replays/capped logs never re-fire
- `useOverlayVisuals` maps events (`CARD_DEALT`, `DEALER_REVEALED`, `PLAYER_BUST`, `ROUND_FINISHED`, vote events) to deal/flip/bust/win animations
- Dealer reveal is paced client-side: on `DEALER_REVEALED` the hole card flips, then extra dealer cards are revealed one-by-one (`dealerVisibleCount`); the dealer total builds progressively via `utils/score.ts`
- Vote resolution animates the winning option expanding to push the losing option out (`VotePanel` winner/out states)
- `useOverlaySounds` + `audio/sound-engine.ts` synthesize subtle cues via WebAudio (no asset files); mute persists to `localStorage`
- Minimal HUD: round id, phase, connection dot — heavier dashboards intentionally removed for small-on-stream readability
- `Card` component is theme-ready (`data-theme-asset-base`); CSS-rendered faces/backs today
- Transparent 16:9 layout for OBS Browser Source (1920×1080)
- Reconnect with exponential backoff (cap 10s)

### Admin control (`apps/admin`)

- Same WebSocket feed as overlay
- REST commands for start/reset/mock-vote/force-action
- Settings UI placeholder (not wired yet)

## Voting abstraction

```typescript
// apps/server/src/voting/vote-provider.ts
interface VoteProvider {
  subscribe(listener): () => void;
  startVote(options, durationSeconds, onFinish): void;
  addVote(optionId): boolean;
  finishVote(): void;
  cancelVote(): void;
  getVoteState(): VoteStateDto;
  reset(): void;
}
```

`GameController` accepts `VoteProvider` via constructor injection (defaults to `MockVoteService`).

**Future Twitch Polls:** implement `TwitchPollAdapter implements VoteProvider`. Map poll choices → `addVote()`, poll end → `finishVote()`. Core and overlay unchanged.

## WebSocket message contract

| Type | Payload | When |
|------|---------|------|
| `STATE_SYNC` | `gameState`, `voteState` | Connect, phase change, action applied |
| `GAME_EVENT` | `event: GameEventDto` | Card dealt, round finished, voting lifecycle |
| `VOTE_UPDATE` | `voteState` | Vote tally or timer tick |
| `ERROR` | `code`, `message` | Server-side action failure |

## Themes

Assets under `/themes/{themeId}/` (cards, table, sounds, effects). Overlay CSS uses variables; future theme loader swaps asset URLs without touching core or server logic.

## Key files

| Path | Role |
|------|------|
| `packages/core/src/game/engine.ts` | State machine |
| `packages/core/src/game/errors.ts` | Typed errors and phase guards |
| `packages/core/src/rules/dealer.ts` | Soft-17 stand rule |
| `packages/shared/src/events/ws-messages.ts` | WebSocket contract |
| `apps/server/src/voting/vote-provider.ts` | Vote interface + winner resolution |
| `apps/server/src/game/game-controller.ts` | Orchestration + broadcast |
| `apps/server/src/game/game-session.ts` | DTO mapping + leak guard |

## Design principles

1. Core is UI-agnostic and I/O-free.
2. Server orchestrates voting, cooldowns, and future Twitch adapters.
3. DTOs at all client boundaries.
4. Domain events drive future overlay animations/effects.
