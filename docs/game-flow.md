# Game Flow

## State machine phases

| Phase | Description |
|-------|-------------|
| `IDLE` | No active round |
| `ROUND_STARTING` | Round id assigned, deck shuffled |
| `INITIAL_DEAL` | Two cards each to player and dealer |
| `WAITING_FOR_PLAYER_DECISION` | Community may choose HIT or STAND |
| `VOTING_OPEN` | Mock vote timer running (server-driven) |
| `APPLYING_PLAYER_ACTION` | Resolving HIT or STAND |
| `DEALER_TURN` | Dealer reveals hole card and draws to 17+ |
| `ROUND_FINISHED` | Result calculated and shown |
| `COOLDOWN` | Brief pause before returning to IDLE |

## Round lifecycle

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> ROUND_STARTING: startRound()
    ROUND_STARTING --> INITIAL_DEAL
    INITIAL_DEAL --> WAITING_FOR_PLAYER_DECISION: normal hand
    INITIAL_DEAL --> ROUND_FINISHED: blackjack on deal
    WAITING_FOR_PLAYER_DECISION --> VOTING_OPEN: server opens vote
    VOTING_OPEN --> APPLYING_PLAYER_ACTION: vote ends / force action
    APPLYING_PLAYER_ACTION --> WAITING_FOR_PLAYER_DECISION: HIT, not bust
    APPLYING_PLAYER_ACTION --> ROUND_FINISHED: HIT bust or STAND
    APPLYING_PLAYER_ACTION --> DEALER_TURN: STAND
    DEALER_TURN --> ROUND_FINISHED
    ROUND_FINISHED --> COOLDOWN: server timer
    COOLDOWN --> IDLE
```

## Player actions

- **HIT** — deal one card to the community hand. If value > 21 → `PLAYER_BUST`, round ends.
- **STAND** — dealer reveals hidden card, draws until total ≥ 17, then result is computed.

## Dealer rule (soft 17)

The dealer **stands on all 17s**, including soft 17 (e.g. Ace + 6 = 17). The dealer only hits when total is 16 or below. Implemented in `packages/core/src/rules/dealer.ts`.

## Results

| Result | Condition |
|--------|-----------|
| `PLAYER_BLACKJACK` | Player 21 with two cards (dealer not blackjack) |
| `DEALER_BLACKJACK` | Dealer 21 with two cards (player not blackjack) |
| `DRAW` | Same value, or both blackjack |
| `PLAYER_BUST` | Player over 21 |
| `DEALER_BUST` | Dealer over 21 (player not bust) |
| `PLAYER_WIN` | Player higher than dealer |
| `DEALER_WIN` | Dealer higher than player |

## Public vs internal state

- **Public** (`getPublicState`): dealer’s second card is `hidden: true` until dealer turn.
- **Internal** (`getInternalState`): full deck and all cards visible — server/admin debugging only.

## Voting (MVP)

1. After each `WAITING_FOR_PLAYER_DECISION`, server sets phase to `VOTING_OPEN`.
2. `VoteService` runs a countdown (default 15s).
3. Admin mock buttons add votes for HIT or STAND.
4. When timer ends, `resolveVoteResult()` picks the action using `tieBreakPolicy`.
5. **STAND_ON_TIE** (default): ties and zero votes resolve to STAND — never HIT.
6. Vote state exposes `hitVotes`, `standVotes`, `isTie`, `leadingOption`, `resolvedAction`.

## Round break / continuous play

After `ROUND_FINISHED`, server enters `COOLDOWN` and schedules the next round:

```
nextRoundDelay = getRoundEndVisualDurationMs(...) + restartDelay
```

| Mode | `restartDelay` |
|------|----------------|
| Continuous play **off** | `defaultRoundBreakSeconds` (30s) |
| Continuous play **on** | `continuousPlayDelaySeconds` (3s) |

Both modes auto-start the next round after the overlay result sequence finishes plus the configured delay. Timers are cleared on reset. A new round cannot start while another is in progress.

Shared overlay timing lives in `packages/shared/src/timing/overlay-timeline.ts`.
