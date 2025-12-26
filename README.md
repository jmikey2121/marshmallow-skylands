# Marshmallow Skylands

A small 3D platformer built with Next.js + React Three Fiber.

This project was originally started inside the AI Ticker Analyzer repo and has been extracted into its own standalone project folder.

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:3000

## What’s In Here

- Landing page with quick settings (character + graphics)
- Play route that boots the 3D scene, HUD, and pause menu
- Level definitions + goal/collectible requirements
- Persisted player settings (stored locally)

## Tech Stack

- Framework: Next.js (App Router)
- Language: TypeScript
- UI: React + Tailwind CSS
- 3D Rendering: Three.js via @react-three/fiber + @react-three/drei
- Physics: @react-three/rapier
- Post FX: @react-three/postprocessing + postprocessing
- Audio: howler
- State: zustand (with persisted settings)
- Tooling: ESLint, Vitest (jsdom)

## Routes

- `/` — Home / settings (character + graphics), “Play” link
- `/play` — Game runtime: canvas + HUD + pause menu

## Controls

Shown on the home screen:

- Move: WASD
- Move (also supported): Arrow keys
- Jump: Space
- Run: Shift
- Restart: R
- Pause: Esc

## Project Layout

- `app/` — Next.js App Router pages and global layout/styles
	- `app/page.tsx` — home/settings
	- `app/play/page.tsx` — game screen
- `src/game/` — game code
	- `canvas/` — React Three Fiber canvas bootstrap (`GameCanvas.tsx`)
	- `scene/` — scene building blocks (sky, lighting, world)
	- `player/` — player controller + camera rig
	- `level/` — level definitions + helpers (`levels.ts`)
	- `entities/` — checkpoint/collectible/hazard/portal
	- `input/` — keyboard input handling
	- `state/` — zustand store + types
	- `ui/` — HUD, pause menu, error boundary
	- `audio/` — audio helpers
	- `utils/` — small utilities (math/perf)
- `public/` — static assets
- `test/` — test setup

## Runtime Architecture (High Level)

- `app/play/page.tsx` mounts the runtime UI: `GameCanvas` + `HUD` + `PauseMenu` inside `GameErrorBoundary`.
- `GameCanvas` creates the React Three Fiber `<Canvas>`, wraps the scene in Rapier `<Physics>`, and conditionally enables post-processing based on the `graphicsMode` setting.
- `LevelManager` computes/loads the active level from `src/game/level/levels.ts` and renders it via `MarshmallowWorld`.
	- Islands are Rapier rigid bodies (fixed or kinematic for moving/rotating platforms).
	- Collectibles, hazards, checkpoint, and portal are spawned from the level definition.
- `Player`:
	- Polls keyboard input each frame (`pollKeyboard`) and applies movement via `stepController` (ground/air accel, coyote time, jump buffer).
	- Uses a downward Rapier raycast for ground detection.
	- Handles pause/resume (Esc), restart/respawn (R), and fall reset.
	- Updates a follow camera each frame, including simple camera clip avoidance via raycast.
- Game timing: `GameCanvas` runs a per-frame store `tick(dt)` while status is `playing` to increment the timer.

## Getting Started

Install dependencies:

```bash
npm install
```

Run the dev server:

```bash
npm run dev
```

Open http://localhost:3000

## Scripts

```bash
npm run dev        # start Next.js dev server
npm run build      # production build
npm run start      # run production server
npm run lint       # eslint
npm test           # vitest (single run)
npm run test:watch # vitest in watch mode
```

## Notes

- Settings persistence is handled by zustand’s `persist` middleware (character, graphics mode, FPS toggle).
- The `/play` route is client-rendered and mounts the WebGL canvas.
