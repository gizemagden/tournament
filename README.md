# Tournament Bracket

An interactive tournament bracket visualization app built with React 19, Pixi.js, and TypeScript. Create brackets, click to advance teams through rounds, and share results via URL.

## Features

- **Interactive bracket management** — click match cards to advance teams round by round
- **GPU-accelerated rendering** — bracket canvas powered by Pixi.js (WebGL/WebGPU)
- **Smooth animations** — round transitions and connector animations via Anime.js
- **Champion celebration** — confetti burst when a winner is crowned
- **Pan & zoom** — drag to pan, scroll to zoom the bracket canvas
- **Shareable URLs** — full bracket state encoded as a base64 URL parameter
- **Read-only view mode** — share a non-editable snapshot via `?view=1`
- **Dark / light theme** — toggle with live preview across all canvas elements

## Tech Stack

| Layer              | Technology                        |
| ------------------ | --------------------------------- |
| Framework          | React 19                          |
| Language           | TypeScript 6 (strict mode)        |
| Build tool         | Vite 8                            |
| Canvas / rendering | Pixi.js 8                         |
| Animations         | Anime.js 4                        |
| Compiler           | React Compiler (auto-memoization) |
| Analytics          | Vercel Analytics                  |
| Linting            | ESLint 9 + typescript-eslint      |
| Package manager    | pnpm                              |

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm

### Install & run

```bash
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Scripts

| Command        | Description                                      |
| -------------- | ------------------------------------------------ |
| `pnpm dev`     | Start the Vite dev server with HMR               |
| `pnpm build`   | Type-check (`tsc -b`) then bundle for production |
| `pnpm preview` | Serve the production build locally               |
| `pnpm lint`    | Run ESLint across the project                    |

## Project Structure

```
src/
├── app/
│   └── App.tsx              # Root component, URL state encoding/decoding
├── features/
│   └── tournament/
│       ├── components/      # React UI components (AppBar, BracketSetup, etc.)
│       ├── data/            # Bracket factory (buildBracket) and sample data
│       ├── engine/          # Pixi.js rendering layer (TournamentEngine, BracketManager)
│       ├── hooks/           # useTheme, useTournamentEngine
│       └── types/           # TypeScript interfaces (BracketDefinition, BracketMatch, …)
└── lib/
    └── theme/               # Shared theme tokens
```

### Architecture

The rendering layer is fully decoupled from React:

- **`TournamentEngine`** — owns the Pixi.js `Application`, background grid, pan/zoom, and lifecycle (`init` / teardown).
- **`BracketManager`** — renders `MatchCard` instances and orthogonal `Connector` paths; fires callbacks on bracket changes and champion detection.
- **`AnimationEngine`** — centralizes Anime.js timelines used by the bracket and confetti effects.
- React components mount the canvas via `useTournamentEngine` and drive state changes through the engine's public API.

### URL State

Bracket state is serialized as URL-safe base64 and stored in the `?b=` query parameter. Append `&view=1` to share a read-only snapshot.
