# Bracket Studio

A tournament organizer built with React 19 and TypeScript. Set up a tournament in one of five formats, enter scores as matches are played, follow live standings and brackets, and share a read-only snapshot via URL. Everything runs in the browser — there is no backend.

## Features

- **Five formats** — single elimination, double elimination (optional grand-final reset), round robin, groups + knockout, and Swiss
- **Guided setup** — pick a format, configure teams, seeding and rules, and preview the result before creating
- **Seeding** — random, manual, or rating-based; byes go to the top seeds or are placed randomly
- **Flexible rules** — best-of series (separate for early rounds and the final), third-place match, home/away legs, custom points for win/draw/loss
- **Tie handling** — penalties, extra time, or manual pick for knockout ties; configurable standings tiebreakers (goal difference, goals for, head-to-head, opponent strength)
- **Groups** — automatic group draw, wildcards, group tie play-offs, manual ordering, and knockout generation from qualifiers
- **Swiss** — round-by-round pairing with bye handling
- **Scheduling** — optional pitch/time-slot schedule view
- **Live scores** — in-progress scores and per-game series results
- **Champion screen** — podium and winner celebration
- **Multiple tournaments** — saved locally in the browser, plus an auto-saved setup draft
- **Share links** — the whole tournament encoded in the URL (deflate-compressed when supported), opened read-only
- **Dark / light theme**

## Tech Stack

| Layer           | Technology                        |
| --------------- | --------------------------------- |
| Framework       | React 19                          |
| Language        | TypeScript 6 (strict mode)        |
| Build tool      | Vite 8                            |
| Styling         | Tailwind CSS 4 + tailwind-merge   |
| Compiler        | React Compiler (auto-memoization) |
| Analytics       | Vercel Analytics                  |
| Linting         | ESLint 9 + typescript-eslint      |
| Formatting      | Prettier + Tailwind plugin        |
| Package manager | pnpm                              |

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

| Command             | Description                                      |
| ------------------- | ------------------------------------------------ |
| `pnpm dev`          | Start the Vite dev server with HMR               |
| `pnpm build`        | Type-check (`tsc -b`) then bundle for production |
| `pnpm preview`      | Serve the production build locally               |
| `pnpm lint`         | Run ESLint across the project                    |
| `pnpm format`       | Format `src` with Prettier                       |
| `pnpm format:check` | Check formatting without writing                 |

## Project Structure

```
src/
├── main.tsx                 # Entry point
├── index.css                # Tailwind entry and theme tokens
├── app/
│   └── App.tsx              # Screen state, persistence, share-link handling
├── lib/
│   └── theme/               # Theme mode helpers (CSS class + localStorage)
└── features/tournament/
    ├── model/               # Pure tournament logic (no React)
    │   ├── types.ts         # Tournament, Match, Result, config types
    │   ├── core.ts          # createTournament, applyResult, resolveAll, standings,
    │   │                    #   groups, knockout, Swiss, podium/champion
    │   ├── elim.ts          # Single/double elimination bracket builders
    │   ├── league.ts        # Round-robin fixtures and standings computation
    │   ├── swiss.ts         # Swiss pairing
    │   └── storage.ts       # localStorage persistence, share-link encode/decode
    ├── hooks/
    │   └── useTheme.ts
    ├── types/
    │   └── theme.ts
    └── ui/
        ├── Home.tsx, TournamentPage.tsx, ChampionScreen.tsx, ScoreDialog.tsx, ...
        ├── BracketView / LeagueView / GroupsView / SwissView / ScheduleView
        ├── MatchCard, Standings, RowView, matchVm, bracketLayout
        ├── setup/           # Setup flow: FormatPicker, Configure, TeamsEditor,
        │                    #   option/format/group/schedule panels, Preview, draft state
        └── kit/             # Small UI component kit (buttons, dialog, form, layout, ...)
```

## Architecture

The app is a client-only, layered design:

- **Model (`model/`)** — all tournament rules live here as pure functions over a serializable `Tournament` object. A tournament is a list of `Match`es; each side of a match is a `Src` (a named team, a bye, the winner/loser of another match, or a league rank). `resolveAll` turns these references into concrete teams, and `applyResult` records a score and returns the updated tournament, which is how winners propagate through brackets and how follow-up stages (knockout after groups, next Swiss round, final after a league) are produced.
- **UI (`ui/`)** — React components that render a `Tournament` and call model functions on user actions. Each format has its own view (`BracketView`, `LeagueView`, `GroupsView`, `SwissView`), selected by `TournamentPage`. Bracket layout is computed by `bracketLayout.ts` and rendered as regular DOM/Tailwind, with view-model helpers in `matchVm.ts`.
- **Setup flow (`ui/setup/`)** — `FormatPicker` → `Configure`, backed by a `Draft` that is auto-saved to localStorage. `ProblemPanel` and `quickFixes` validate the configuration and suggest fixes.
- **App shell (`app/App.tsx`)** — a small state machine over screens (`home`, `pick`, `config`, `tournament`, `shared`) that owns the saved tournament list and syncs the URL.

### Persistence

All data is stored in `localStorage`:

| Key                          | Contents                |
| ---------------------------- | ----------------------- |
| `bracket-studio:tournaments` | Saved tournaments       |
| `bracket-studio:draft`       | In-progress setup draft |

If storage is unavailable the app still works for the session.

### URL State

| Parameter   | Meaning                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------- |
| `?t=<id>`   | Open a saved tournament from this browser                                                          |
| `?b=<data>` | Share payload: the full tournament, URL-safe base64 (`z` prefix = deflate-compressed, `p` = plain) |
| `&view=1`   | Marks the link as a read-only snapshot                                                             |
