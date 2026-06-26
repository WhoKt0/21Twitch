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

The overlay uses a transparent-friendly layout (see `apps/overlay/src/styles/overlay.css`).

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
| `POLL_DURATION_SECONDS` | `15` | Mock vote duration |
| `DEFAULT_ROUND_BREAK_SECONDS` | `30` | Break after round when continuous play is off |
| `CONTINUOUS_PLAY_DELAY_SECONDS` | `3` | Auto-start delay when continuous play is on |
| `CONTINUOUS_PLAY_ENABLED` | `true` | Auto-start next round (set `false` to disable) |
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
