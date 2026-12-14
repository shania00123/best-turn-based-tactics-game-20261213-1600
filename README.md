# SUNSPEAR — Banners of the Glass Ford

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shania00123/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shania00123/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A bright, sunny turn-based tactics game. Four heroes — shield knight Bram, longbow
archer Wren, ember mage Ilsa, healer Noa — hold three river crossings against raider
bands of brutes, axe raiders, hexers, slingers and lancers. Positioning is the game:
flank for +2 damage, MARK a target so allies hit it for +4, PIN the brute so it
cannot charge, fight from hills (+1 dmg, +10 hit) and forest cover (-20 enemy hit),
and never end a turn standing in the river (-15 hit).

Entry for the make.fun bounty:
https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600

## How to play

- **Click a map** on the campaign screen (or press **A / S / D**); pick Story,
  Normal or Heroic difficulty with **1 / 2 / 3**.
- On a hero's turn, **blue tiles are MOVE** (dotted path preview) and **red corner
  brackets are ATTACK RANGE**. Click a blue tile to move, click a raider in range
  to attack. Hovering a target shows the exact preview chip — damage, hit chance,
  and every named modifier — before you commit.
- **Q** arms the hero's ability (Shield Slam pins, Mark Shot marks, Sunburst
  blasts a 3x3, Renew heals adjacent allies); cooldown pips show when it returns.
- **E** ends the turn, **U** undoes a move, **arrows + Enter** play by keyboard,
  **Tab** cycles targets, **P** pauses, **R** restarts the map, **M** mutes.
- The strip across the top is the initiative order — fastest acts first, your
  active hero is highlighted. Defeat every raider to win the map; lose all four
  heroes and the ford falls.

Terrain matters: forest slows and covers, hills boost ranged fire, rivers are
slow and slippery, bridges are dry crossings, and stone walls block shots.
Raiders fight back with tile-scoring AI — they finish wounded heroes, take cover
and high ground, charge for bonus damage, and hexers curse your aim.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
node main.ts           # hand-in: copies game/ + screenshots/ to /output + dossier.json
```

No assets, no network, no build step: one 1280x480 canvas, WebAudio synth sound,
deterministic seeded battles. Screenshot states live at `?shot=cover|combo|
campaign|victory` (see `shots.json`).

## Layout

- `game/index.html` — the page
- `game/src/maps.js` — three campaign maps and terrain rules
- `game/src/units.js` — four hero classes, five raider types, abilities
- `game/src/pathfinding.js` — Dijkstra move range, path arrow, range rings, LOS
- `game/src/combat.js` — exact damage/hit preview with named modifiers, resolution
- `game/src/battle-engine.js` — battle state, initiative queue, status timers
- `game/src/enemy-ai.js` — tile-scoring AI (damage, kills, cover, exposure, charge)
- `game/src/board-painter.js` — terrain, MOVE/range overlays, class silhouettes
- `game/src/hud-panels.js` — objective, turn-order strip, hero card, preview chip
- `game/src/screens.js` — campaign select, victory/defeat, pause
- `game/src/audio-synth.js` — WebAudio synth effects, no audio files
- `game/src/main.js` — input, animation queue, enemy phase, screenshot states
- `main.ts` — deterministic hand-in program; `vendor/makefun-game.ts` — make.fun lib

MIT licensed.
