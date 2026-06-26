# 21 Twitch — Community Blackjack Overlay

A stream interaction mini-game where Twitch chat collectively controls one shared player hand against the dealer. **This is not gambling** — no real money, betting, or prizes.

## Stack

- **pnpm** monorepo (TypeScript)
- `@21twitch/core` — UI-agnostic game engine
- `@21twitch/shared` — shared DTOs
- `@21twitch/server` — Fastify + WebSocket backend
- `@21twitch/overlay` — OBS browser overlay (React + Vite)
- `@21twitch/admin` — streamer control panel (React + Vite)

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io/) 9+

## Setup

```bash
pnpm install
```

## Development

Start server, overlay, and admin together:

```bash
pnpm dev
```

Or run individually:

```bash
pnpm --filter @21twitch/server dev      # http://localhost:3001
pnpm --filter @21twitch/overlay dev     # http://localhost:3002
pnpm --filter @21twitch/admin dev       # http://localhost:3003
```

Build workspace packages first if you see module resolution errors:

```bash
pnpm --filter @21twitch/shared build
pnpm --filter @21twitch/core build
```

## OBS Setup

1. Start the server and overlay (`pnpm dev`).
2. In OBS, add a **Browser Source**.
3. URL: `http://localhost:3002`
4. Width: `1920`, Height: `1080`
5. Enable **Shutdown source when not visible** (optional).
6. Check **Refresh browser when scene becomes active** if needed.

The overlay is a layered 1920×1080 arcade-style scene (CSS-only, theme-ready) wrapped in a lightweight neon outer frame so it blends into a stream. Components live under `apps/overlay/src/components/` (`OverlayScene`, `SceneFrame`, `SoundToggle`, `TableBackground`, `TopHud`, `DealerHand`, `CommunityHand`, `VotePanel`, `ResultBanner`, `EventEffectsLayer`, `DebugControls`). Styling uses CSS modules via `apps/overlay/src/styles/` with shared palette variables in `variables.css`. State drives rendering; live WebSocket `GAME_EVENT` messages (carrying a client `seq`) drive momentary animations (`useOverlayVisuals`) and procedural sounds (`useOverlaySounds`).

### Overlay sound

The overlay synthesizes all sounds procedurally with the WebAudio API (`apps/overlay/src/audio/sound-engine.ts`) — **no audio files, no copyrighted samples**. Card cues (deal/flip) are soft filtered-noise taps/riffles; outcome cues are gentle sine tones. Cues: card deal, dealer flip, vote resolve, win, lose, draw, bust, blackjack, button click.

About 1s after a round is revealed, a cinematic outcome (`ResultBanner`) dims the screen and slams in a green **WIN** / red **LOSE** / neutral **DRAW** caption over animated speed lines, then fades back to the table. A small **SND/MUTED** toggle sits in the top-right frame corner; the preference is saved to `localStorage` (`21twitch.overlay.muted`). Browsers may keep audio suspended until the first user gesture; OBS Browser Source autoplays by default. Control overall volume from OBS Advanced Audio Properties for the source.

## Admin Panel

Open `http://localhost:3003` to:

- Start / reset rounds
- Mock chat votes (HIT / STAND)
- Force immediate actions

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/state` | Current game + vote snapshot |
| POST | `/api/admin/start-round` | Start a new round |
| POST | `/api/admin/reset` | Reset to IDLE |
| POST | `/api/admin/mock-vote` | Body: `{ "optionId": "HIT" \| "STAND" }` |
| POST | `/api/admin/force-action` | Body: `{ "action": "HIT" \| "STAND" }` |
| WS | `/ws` | Live state, vote, and event updates |

## Environment (server)

| Variable | Default | Description |
|----------|---------|-------------|
| `HOST` | `0.0.0.0` | Bind host |
| `PORT` | `3001` | HTTP/WS port |
| `POLL_DURATION_SECONDS` | `15` | Chat vote duration (min 15, configurable in admin) |
| `VOTE_BETWEEN_VOTES_DELAY_SECONDS` | `3` | Pause after a vote before the next vote in the same round |
| `DEFAULT_ROUND_BREAK_SECONDS` | `30` | Extra delay after result screen when continuous play is off |
| `CONTINUOUS_PLAY_DELAY_SECONDS` | `3` | Extra delay after result screen when continuous play is on |
| `CONTINUOUS_PLAY_ENABLED` | `true` | Use shorter restart delay (`3s` vs `30s`); both modes auto-start |
| `OVERLAY_DEBUG_CONTROLS` | `true` | DEBUG HIT/STAND on overlay (set `false` to disable) |
| `TIE_BREAK_POLICY` | `STAND_ON_TIE` | Vote tie-breaker (`STAND_ON_TIE`, `RANDOM_ON_TIE`, …) |
| `THEME` | `default` | Theme id (future) |

## Scripts

```bash
pnpm install   # install dependencies
pnpm dev       # run server + overlay + admin
pnpm test      # run core unit tests
pnpm build     # build all packages and apps
```

## Project Layout

```
apps/server     — game session, voting, REST + WebSocket
apps/overlay    — OBS overlay UI
apps/admin      — streamer controls
packages/core   — pure blackjack engine
packages/shared — DTOs for client/server
themes/default  — swappable assets (cards, table, sounds)
docs/           — architecture and flow docs
```

See `docs/architecture.md`, `docs/game-flow.md`, and `docs/future-twitch-integration.md` for design details.

## License

Private / project use.
