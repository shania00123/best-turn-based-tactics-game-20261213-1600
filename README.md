# EMBERLINE — Ashes of the Ninth Ford

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shania00123/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shania00123/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
Bounty: https://make.fun/c/best-turn-based-tactics-game-20261213-1600

An original turn-based tactics campaign in three maps. Four heroes —
Sera the Lancer, Tomas the Longbow, Ilya the Pyremancer, Wren the
Mender — hold a river ford, an ashwood ambush and a beacon stair
against ash-raiders, slingers, cinder brutes, hexers and the
Ashwarden. It runs offline from static files with no network request.

## Play

Open `game/index.html` in a desktop browser. Pick a map and a
difficulty (Story / Veteran / Ashen).

- **Turn order** — initiative by speed, shown as a strip across the
  top; heroes and enemies interleave. The active unit is ringed gold.
- **Move** — blue tiles are reachable; forest, hills and river cost
  more than plain or ford, walls block. Undo a move with U.
- **Attack** — red outline is weapon range (the Longbow needs range
  2-3, +1 from a hill). Hover an enemy for an exact preview: damage,
  hit chance, and every modifier named — base, high ground, cover,
  long shot. A miss log line tells you why.
- **Abilities** — Piercing Charge (ignores cover), Pinning Shot
  (-2 enemy move), Ember Nova (splash), Mend (heal 10), each on a
  cooldown shown on the unit card.
- **Terrain** — ashwood is cover (-25 to be hit), hills grant range
  and accuracy, rivers slow and expose, fords are safe crossings.
- **Enemy AI** — scores every reachable tile by the shot it enables,
  cover, and finishing wounded heroes; it hunts your Mender.
- **Keys** — mouse click, arrows + Enter, A attack, Q ability,
  Space wait, U undo, P pause, R restart, M mute.

All art is drawn in code; all sound is synthesised with WebAudio.

## Files

- `game/index.html` — the page; opens the campaign
- `game/src/maps.js` — three campaign maps, terrain table
- `game/src/units.js` — nine unit classes, weapons, abilities
- `game/src/pathfinding.js` — Dijkstra movement, range geometry
- `game/src/combat.js` — hit maths with named reasons, previews
- `game/src/enemy-ai.js` — tile-scoring enemy planner
- `game/src/board-painter.js` — terrain, overlays, silhouettes
- `game/src/hud-panels.js` — turn-order strip, preview, log, buttons
- `game/src/screens.js` — title/campaign, victory, defeat, pause
- `game/src/audio-synth.js` — WebAudio effects, no assets
- `game/src/main.js` — state machine, initiative turns, input
- `main.ts` — copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json`
- `vendor/` — make.fun game dossier library copy
- `screenshots/` — browser renders of the game; first by name is cover
- `LICENSE` — MIT license

## Originality

Name, heroes, maps, art drawn in code and sounds generated in code
are original to this entry.
