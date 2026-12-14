// maps.js — the three campaign maps of NIGHTFALL TACTICS: terrain grids, hero/enemy
// spawns, and what each terrain tile does (move cost, cover, high ground).
// Pure data + tiny lookups, no drawing.
//
// Terrain chars: '.' ash meadow  'F' pine forest (slow, cover)  'H' ember hill (high)
//                '~' moonlit river (very slow, slippery)  'B' stone ford / bridge
//                'R' ruins (slow, cover)  '#' obsidian wall (impassable, blocks shots)

export const COLS = 11;
export const ROWS = 6;

export const TERRAIN = {
  '.': { name: 'Ash Meadow', cost: 1, cover: 0,  elev: 1, label: 'open ground' },
  'F': { name: 'Pine Forest', cost: 2, cover: 20, elev: 1, label: 'cover: -20 enemy hit' },
  'H': { name: 'Ember Hill',  cost: 2, cover: 0,  elev: 2, label: '▲2 high ground: +1 dmg, +10 hit' },
  '~': { name: 'Moonlit River', cost: 3, cover: 0, elev: 1, label: 'slippery: -15 hit, slow' },
  'B': { name: 'Stone Ford',  cost: 1, cover: 0,  elev: 1, label: 'dry crossing' },
  'R': { name: 'Ruins',       cost: 2, cover: 15, elev: 1, label: 'ruin cover: -15 enemy hit' },
  '#': { name: 'Obsidian Wall', cost: Infinity, cover: 0, elev: 1, label: 'impassable, blocks shots' },
};

/** Elevation of a tile: ember hills are ▲2, everything else ▲1. Attacking down
 *  (▲2 → ▲1) grants +1 dmg/+10 hit; attacking uphill costs -10 hit (combat.js). */
export function elevationAt(map, x, y) {
  return TERRAIN[terrainAt(map, x, y)].elev;
}

/** Weather omens: one rules-changing omen per round, rotating deterministically.
 *  Applied inside combat.preview, so the preview chip and intent forecast show it. */
export const OMENS = [
  { id: 'moon',  icon: '☾', name: 'MOONVEIL',   text: 'forest/ruin cover −10 more HIT' },
  { id: 'ash',   icon: '☂', name: 'ASH RAIN',   text: 'fire +2 DMG · ranged −10 HIT' },
  { id: 'ember', icon: '≋', name: 'EMBER WIND', text: 'ranged +10 HIT · charge +2 DMG' },
];
export const omenForRound = round => OMENS[(round - 1) % OMENS.length];

export const MAPS = [
  {
    id: 'ember-ford',
    name: '1 · The Ember Ford',
    blurb: 'Hold the stone ford. Flank the war brute.',
    difficulty: 'Warm-up',
    sky: '#141b33',
    grid: [
      '....F.~.R..',
      '..F...~..H.',
      '.H....B....',
      '....F.~..F.',
      '..R...~....',
      '....H.~..F.',
    ],
    heroes: [
      ['knight', 2, 2], ['archer', 1, 1], ['mage', 1, 4], ['healer', 0, 3],
    ],
    enemies: [
      ['brute', 8, 2], ['raider', 8, 1], ['raider', 8, 4],
      ['slinger', 10, 0], ['hexer', 10, 5], ['lancer', 9, 3],
    ],
  },
  {
    id: 'drowned-ruins',
    name: '2 · The Drowned Ruins',
    blurb: 'Ruins and pines are your shield.',
    difficulty: 'Tricky',
    sky: '#101a2e',
    grid: [
      '.F..#..F.R.',
      '..F.~~..#F.',
      '.R..~~.....',
      '.#..BB..F..',
      '..F.~~..H..',
      '.H..~~.F.#.',
    ],
    heroes: [
      ['knight', 1, 2], ['archer', 0, 0], ['mage', 1, 4], ['healer', 0, 3],
    ],
    enemies: [
      ['brute', 8, 3], ['raider', 7, 1], ['raider', 9, 4], ['slinger', 10, 0],
      ['hexer', 10, 2], ['lancer', 8, 5], ['raider', 6, 2],
    ],
  },
  {
    id: 'ember-throne-gate',
    name: '3 · Ember Throne Gate',
    blurb: 'Slay the Throne Guardian — beware phase 2.',
    difficulty: 'Final stand',
    sky: '#1a1226',
    grid: [
      '....#..H.R.',
      '.F..#......',
      '..H....#F..',
      '.R..F..#...',
      '.F.....#H..',
      '....H..#...',
    ],
    heroes: [
      ['knight', 2, 2], ['archer', 1, 0], ['mage', 1, 5], ['healer', 0, 3],
    ],
    enemies: [
      ['guardian', 9, 2], ['brute', 8, 4], ['raider', 7, 1], ['raider', 7, 5],
      ['slinger', 10, 0], ['hexer', 10, 3], ['lancer', 6, 3], ['hexer', 10, 5],
    ],
  },
];

/** Terrain char at (x,y) on a map, or '#' outside the board. */
export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
  return map.grid[y][x];
}

/** Movement-point cost to enter a tile (Infinity for walls / off-board). */
export function moveCost(map, x, y) {
  return TERRAIN[terrainAt(map, x, y)].cost;
}

/** True when a unit may stand on the tile (terrain only; occupancy is separate). */
export function passable(map, x, y) {
  return moveCost(map, x, y) !== Infinity;
}
