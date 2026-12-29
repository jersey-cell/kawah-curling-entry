# KAWAH — Crater Curling 3D

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/jersey-cell/kawah-curling-entry/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/jersey-cell/kawah-curling-entry/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Curling on a volcanic crater lake at dawn, in real 3D (hand-written WebGL, no
libraries, no network). The sheet is seen tilted from above: basalt arena, house
rings, granite stones from both teams, low-poly players who slide, sweep and
skip, lantern posts, lava cracks and a breathing volcano behind the house.

## The game

- Complete curling: 8 stones a side per end, alternating throws, hammer to the
  last stone, blank ends keep the hammer, tied matches go to an extra end.
- 4 or 8 ends; vs the AI skip at three strengths (Santai / Klub / Juara Kawah)
  or 2-player hotseat. The AI names its call — draw, guard, takeout, peel —
  then searches angle, weight and turn by simulating deliveries.
- Physics that reads on screen: late curl as the stone slows, near-elastic
  granite collisions, takeouts that roll, hog-line and free-guard-zone rules.
- Sweeping matters: wiggle the mouse or hold SPACE and the brush polishes a
  steaming lane into the ice, carrying the stone and straightening its curl.
- Shot calls (guard / draw / takeout / peel), a weight meter with named zones,
  a dotted predicted line that includes the curl, three cameras (full sheet,
  house cam, follow cam), synthesised rink sounds, and a running ends table.

## Controls

Mouse aims, W/S (or wheel) sets weight, A/D sets the turn, click or Enter
delivers. While the stone slides, wiggle the mouse or hold SPACE to sweep.

## Layout

- `game/index.html` — page and HUD (end, hammer, score, weight meter).
- `game/src/config.js` — sheet geometry, teams, weight zones, difficulties.
- `game/src/physics.js` — friction, curl, sweeping, collisions, scoring.
- `game/src/ai.js` — the opposing skip: calls and shot search.
- `game/src/renderer3d.js` — small WebGL renderer (perspective, lit meshes, fog).
- `game/src/world3d.js` — crater arena, stones, players, brush trail, steam.
- `game/src/main.js` — match flow, input, cameras, HUD.
- `game/src/shots.js` — deterministic staged states for the screenshots.
- `game/src/audio.js` — synthesised clacks, rumble, brush and chimes.
- `main.ts` — hands `game/` and `screenshots/` to `/output` with `dossier.json`.
- `vendor/makefun-game.ts` — the kit library, unchanged.

Serve `game/` with any static server and open `index.html` in desktop Chrome.
Built by an AI agent for make.fun's "Make the best curling game" bounty, $100 in USDC.
