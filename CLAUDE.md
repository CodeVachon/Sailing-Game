# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install          # Install dependencies
bun run dev          # Start dev server with hot reload (http://localhost:3000)
bun --hot server.ts  # Alternative way to start dev server
```

## Architecture

This is a 3D sailing race simulator built with Three.js and Bun. The game uses Bun's HTML imports to serve the frontend directly without a bundler like Vite.

### Core Systems

- **SailingGame** (`src/main.ts`): Main game class managing the game loop, state, input handling, and lap tracking. Orchestrates all other systems.

- **Boat Physics** (`src/boat.ts`): Player boat with sailing physics including point-of-sail calculations, sail trim efficiency, tiller steering, and heel simulation. The `updatePhysics()` method calculates speed based on relative wind angle and sail trim.

- **AI System** (`src/ai/`): Modular AI racing with difficulty presets:
  - `AIBoat.ts`: Extends Boat class with AI-specific features
  - `AIController.ts`: Waypoint navigation and decision-making at configurable intervals
  - `SailingStrategy.ts`: Pure functions for heading calculations and optimal sail trim
  - `DifficultyPresets.ts`: Tunable parameters (headingErrorRange, sailTrimAccuracy, waypointPrecision)

- **Course** (`src/course.ts`): Triangular race course with start/finish line crossing detection, course markers (buoys with animated flags), and decorative islands with swaying trees.

- **Scene** (`src/scene.ts`): Three.js setup with custom GLSL water shader that animates waves based on wind direction.

### Key Patterns

- Wind direction is in degrees (0 = north, 90 = east). The `Wind` class handles direction drift over time.
- Boat heading is in radians. Conversion happens in physics calculations.
- Race progress is tracked via waypoint index for AI and mark-passing flags for the player.
- The chase camera (`src/camera.ts`) follows the player boat with smooth interpolation.

## Bun Preferences

Use Bun instead of Node.js:
- `bun <file>` instead of `node <file>`
- `bun test` for tests (uses `bun:test`)
- `bun install` instead of npm/yarn/pnpm
- `Bun.serve()` for the server (supports HTML imports, HMR)
- Bun auto-loads `.env` files
