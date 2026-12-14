// maps.js — the three campaign maps: terrain grids, hero/enemy spawns, and what each
// terrain tile does (move cost, cover, high ground). Pure data + tiny lookups, no drawing.
//
// Terrain chars: '.' meadow  'F' forest (slow, cover)  'H' hill (slow, high ground)
//                '~' river (very slow, slippery)  'B' bridge  '#' stone wall (impassable)

export const COLS = 11;
export const ROWS = 6;

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, cover: 0,  label: 'open ground' },
  'F': { name: 'Forest', cost: 2, cover: 20, label: 'cover: -20 enemy hit' },
  'H': { name: 'Hill',   cost: 2, cover: 0,  label: 'high ground: +1 dmg, +10 hit' },
  '~': { name: 'River',  cost: 3, cover: 0,  label: 'slippery: -15 hit, slow' },
  'B': { name: 'Bridge', cost: 1, cover: 0,  label: 'dry crossing' },
  '#': { name: 'Wall',   cost: Infinity, cover: 0, label: 'impassable, blocks shots' },
};

export const MAPS = [
  {
    id: 'glass-ford',
    name: '1 · The Glass Ford',
    blurb: 'Cross the bridge. Flank the brute.',
    difficulty: 'Warm-up',
    sky: '#ffe9a8',
    grid: [
      '....F.~....',
      '..F...~..H.',
      '.H....B....',
      '....F.~..F.',
      '..F...~....',
      '....H.~..F.',
    ],
    heroes: [ // [class, x, y]
      ['knight', 2, 2], ['archer', 1, 1], ['mage', 1, 4], ['healer', 0, 3],
    ],
    enemies: [ // [class, x, y]
      ['brute', 8, 2], ['raider', 8, 1], ['raider', 8, 4],
      ['slinger', 10, 0], ['hexer', 10, 5], ['lancer', 9, 3],
    ],
  },
  {
    id: 'sunken-orchard',
    name: '2 · Sunken Orchard',
    blurb: 'Forest cover is your shield.',
    difficulty: 'Tricky',
    sky: '#d8f3b0',
    grid: [
      '.F..#..F...',
      '..F.~~..#F.',
      '....~~.....',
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
    id: 'bannerfall-keep',
    name: '3 · Bannerfall Keep',
    blurb: 'Break the keep wall line.',
    difficulty: 'Final stand',
    sky: '#ffd9a0',
    grid: [
      '....#..H...',
      '.F..#......',
      '..H....#F..',
      '....F..#...',
      '.F.....#H..',
      '....H..#...',
    ],
    heroes: [
      ['knight', 2, 2], ['archer', 1, 0], ['mage', 1, 5], ['healer', 0, 3],
    ],
    enemies: [
      ['brute', 9, 2], ['brute', 8, 4], ['raider', 7, 1], ['raider', 7, 5],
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
