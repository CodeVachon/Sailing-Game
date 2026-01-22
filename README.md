# Sail Game

A 3D web-based sailing race simulator built with Three.js and Bun. Race against AI opponents on a triangular course with realistic wind mechanics and sailing physics.

## Features

- **Realistic Sailing Mechanics**: Wind-based performance with point of sail calculations, sail trim adjustments, and boat heeling
- **AI Racing**: Compete against AI boats with configurable difficulty levels (Easy, Medium, Hard)
- **Dynamic Wind System**: Wind direction shifts smoothly over time, requiring tactical adjustments
- **Race Tracking**: Lap timing with best 5 times displayed, real-time position ranking
- **3D Graphics**: Animated water with wave shaders, floating buoys with flags, island scenery with swaying trees

## Controls

| Key | Action |
|-----|--------|
| A/D or Left/Right Arrow | Steer (tiller) |
| W/S or Up/Down Arrow | Adjust sail trim |
| Space | Pause/Resume |
| R | Reset race |

## Installation

```bash
bun install
```

## Running

Development with hot reload:

```bash
bun run dev
```

Or directly:

```bash
bun --hot server.ts
```

The game runs at `http://localhost:3000`

## Project Structure

```
sail-game/
├── src/
│   ├── main.ts          # Game loop and state management
│   ├── boat.ts          # Player boat physics and rendering
│   ├── wind.ts          # Wind system
│   ├── course.ts        # Race course layout and markers
│   ├── camera.ts        # Chase camera
│   ├── ui.ts            # HUD and UI
│   └── ai/              # AI racing system
│       ├── AIBoat.ts
│       ├── AIController.ts
│       ├── SailingStrategy.ts
│       └── DifficultyPresets.ts
├── index.html           # Game HTML template
├── server.ts            # Bun web server
└── package.json
```

## Sailing Mechanics

The game simulates different points of sail:

- **In Irons** (<30° to wind): Minimal power, stalled
- **Close Hauled** (30-60°): Sailing upwind at tight angle
- **Beam Reach** (60-110°): Optimal performance, wind from the side
- **Broad Reach** (110-150°): Good downwind angle
- **Running** (>150°): Wind directly behind

Sail trim affects efficiency - keep your sail properly trimmed for maximum speed!

## Race Course

The triangular course consists of:
- **Start/Finish Line**: Cross to complete a lap
- **Windward Mark** (yellow): Upwind buoy
- **Wing Mark** (blue): Downwind buoy

Complete laps by crossing the start line after rounding both marks.

## Tech Stack

- [Three.js](https://threejs.org/) - 3D graphics
- [Bun](https://bun.sh/) - JavaScript runtime and build tool
- TypeScript
