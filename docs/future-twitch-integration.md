# Future Twitch Integration

## Principle

Twitch Polls, Channel Points, chat commands, and EventSub **must not** be implemented inside `@21twitch/core`. The game engine only understands `HIT` and `STAND`.

All external input flows through an **input adapter** on the server.

## Planned architecture

```
Twitch Polls / Channel Points / Chat
              │
              ▼
    ┌─────────────────────┐
    │  TwitchInputAdapter │  (future)
    │  - normalize votes  │
    │  - rate limits      │
    │  - auth             │
    └──────────┬──────────┘
               │ optionId: HIT | STAND
               ▼
    ┌─────────────────────┐
    │    VoteService       │  (interface-compatible)
    │  or direct action    │
    └──────────┬──────────┘
               ▼
         GameController
               ▼
          GameEngine
```

## Mock voting today

`VoteProvider` in `apps/server/src/voting/vote-provider.ts` defines the replaceable interface. `MockVoteService` is the current implementation.

- `startVote(options, durationSeconds, onFinish)`
- `addVote(optionId)`
- `finishVote()`
- `cancelVote()`
- `getVoteState()`

The admin panel calls `POST /api/admin/mock-vote` to simulate chat participation.

## Replacing with Twitch Polls

1. Create `TwitchPollAdapter` that implements the same vote lifecycle.
2. On `VOTING_OPEN`, create a Twitch Poll via Helix API instead of starting the local timer.
3. Poll webhook or polling maps choices → `addVote`.
4. On poll end, call the same `onFinish(winnerId)` callback.

Core and overlay remain unchanged — they only consume `VoteStateDto` and `GameEventDto`.

## Channel Points

Channel Point redemptions can:

- Cast an extra vote weight
- Trigger “force HIT” / “force STAND” (streamer-configurable)
- Unlock cosmetic themes (overlay only)

These map to existing admin endpoints or weighted vote logic in the adapter, not the engine.

## EventSub / chat

Optional future path for chat commands (`!hit`, `!stand`) with per-user cooldowns. Votes would still aggregate into `VoteService.addVote`.

## OBS

Current integration: **Browser Source** pointing at the overlay URL. No native OBS plugin required for MVP.

## Security notes (future)

- Validate Twitch OAuth tokens server-side
- Verify EventSub signatures
- Rate-limit vote endpoints
- Never expose internal game state on public WebSocket without filtering

## What stays stable

| Layer | Change when adding Twitch? |
|-------|---------------------------|
| `@21twitch/core` | No |
| `@21twitch/shared` DTOs | Minimal (optional new vote source metadata) |
| Overlay / Admin UI | No (same WebSocket) |
| Server | Add adapter module only |
