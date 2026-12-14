# NIGHTFALL TACTICS — Siege of the Ember Throne

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shania00123/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/shania00123/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A moonlit, cinematic turn-based tactics game. Four heroes — Ember Knight Kael,
Night Archer Lyra, Pyromancer Mira, Dawn Cleric Elian — hold three night
battlefields (the Ember Ford, the Drowned Ruins, the Ember Throne Gate) against
the night host: war brutes, ash raiders, void hexers, slingers, dread lancers —
and, at the Gate, the **Throne Guardian**, a crowned boss whose phase-2 enrage
at half HP adds +3 damage and +1 move under a full-width boss HP bar.

Four systems set the battle apart, all visible on the board at all times:

- **Enemy-intent telegraphs.** Every foe carries a pill — `→ Kael −8 · 95%` —
  with a dashed crimson arrow to the hero it will hit on its next turn, forecast
  by running the real tile-scoring AI (fresh move points, pin and enrage
  respected) through the exact preview maths. Foes that cannot reach anyone say
  `➤ advancing`; a hero several foes have converged on gets an
  `⚠ INCOMING −41 forecast` total, so you can move them out of the kill zone.
- **Weather omens.** Each round brings a rules-changing omen in the strip above
  the board, rotating deterministically: **MOONVEIL** (forest/ruin cover −10
  more hit), **ASH RAIN** (fire +2 dmg, ranged −10 hit), **EMBER WIND** (ranged
  +10 hit, charge +2 dmg). The omen is inside the preview maths, so the chip
  names it (`ash rain −10 hit`) before you commit.
- **Elevation.** Ember hills are badged `▲2 · +1/+10`: attacking down from ▲2
  grants +1 dmg/+10 hit, attacking uphill costs −10 hit — both named in the
  preview chip.
- **Boss phase 2.** The Guardian (42 HP) enrages at half health: `PHASE 2 ·
  ENRAGED +3 DMG` on the boss bar, a status callout, and a longer stride.

Positioning is still the game: flank for +2 damage, MARK a target so allies hit
it for +4, PIN the brute so it cannot charge, hide in pine forest (-20 enemy
hit) and broken ruins (-15), and never end a turn standing in the moonlit river
(-15 hit).

Entry for the make.fun bounty:
https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600

## How to play

- **Click a map** on the campaign screen (or press **A / S / D**); pick Story,
  Normal or Heroic difficulty with **1 / 2 / 3**.
- On a hero's turn, **blue tiles are MOVE** (gold dotted path preview) and **red
  corner brackets are ATTACK RANGE** — overlays stay translucent so the board
  always reads. Click a blue tile to move, click a foe in range to attack.
  Hovering a target shows the exact preview chip — damage, hit chance, and every
  named modifier (high ground, flank, MARK combo, forest/ruin cover) — before
  you commit. Misses announce exactly which modifier saved the target.
- **Q** arms the hero's ability (Aegis Slam pins, Doom Mark marks, Ember Nova
  blasts a 3x3, Dawn Renew heals adjacent allies); cooldown pips show its return.
- **E** ends the turn, **U** undoes a move, **arrows + Enter** play by keyboard,
  **Tab** cycles targets, **P** pauses, **R** restarts the map, **M** mutes.
- The strip across the top is the initiative order — fastest acts first, your
  active hero glows gold. The strip under it is the round's omen (and the boss
  HP bar at the Gate). Read the intent pills before you end a turn: they are
  what the night host will do if the board does not change. Defeat the whole
  night host to win the map; lose all four heroes and the Ember Throne falls.

Terrain matters: forest and ruins slow and cover, hills boost ranged fire,
rivers are slow and slippery, the stone ford is a dry crossing, and obsidian
walls block shots. The night host fights back with tile-scoring AI — they finish
wounded heroes, take cover and high ground, charge for bonus damage, and void
hexers curse your aim.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
node main.ts           # hand-in: copies game/ + screenshots/ to /output + dossier.json
```

No assets, no network, no build step: one 1280x480 canvas, hand-drawn cloaked
silhouettes with glowing weapons, drifting embers and low fog, WebAudio synth
sound, deterministic seeded battles. Screenshot states live at
`?shot=cover|combo|campaign|victory` (see `shots.json`).

## Layout

- `game/index.html` — the page
- `game/src/maps.js` — three campaign maps, terrain/elevation rules, weather omens
- `game/src/units.js` — four hero classes, six night-host types (incl. the boss), abilities
- `game/src/pathfinding.js` — Dijkstra move range, path arrow, range rings, LOS
- `game/src/combat.js` — exact damage/hit preview with named modifiers, resolution
- `game/src/battle-engine.js` — battle state, initiative queue, status timers
- `game/src/enemy-ai.js` — tile-scoring AI + intent forecast (the telegraph pills)
- `game/src/board-painter.js` — moonlit terrain, MOVE/range overlays, silhouettes
- `game/src/hud-panels.js` — backdrop, objective, turn strip, omen/boss strip, preview chip
- `game/src/screens.js` — campaign select, victory/defeat, pause
- `game/src/audio-synth.js` — WebAudio synth effects, no audio files
- `game/src/main.js` — input, animation queue, enemy phase, screenshot states
- `main.ts` — deterministic hand-in program; `vendor/makefun-game.ts` — make.fun lib

MIT licensed.
