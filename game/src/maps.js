// EMBERLINE campaign maps: terrain grids, objectives, enemy rosters.
// Terrain codes: . plain  F ashwood (cover)  H hill (+range, +hit)
// ~ river (slow, no cover)  = ford  # ruined wall (blocks)  B beacon
'use strict';
const MAPS = [
  {
    name: 'I · The Ninth Ford',
    brief: 'Hold the ford. Break the ash-raiders before they cross.',
    objective: 'Defeat every raider',
    rows: [
      '....F...~...',
      '..F.....~.F.',
      '....##..=...',
      '.H..##..=..F',
      '....F...=...',
      '..F.....~...',
      '....H...~.F.',
      '......F.~...',
    ],
    party: [[1, 3], [1, 5], [2, 4], [0, 4]],
    foes: [
      ['raider', 9, 2], ['raider', 10, 4], ['slinger', 11, 3],
      ['raider', 9, 5], ['brute', 10, 6],
    ],
  },
  {
    name: 'II · Ashwood Ambush',
    brief: 'The wood remembers fire. Use its cover — so will they.',
    objective: 'Defeat the ambush party',
    rows: [
      '.F.F....F.F.',
      '...##..F....',
      'F..##....H..',
      '....F.F.....',
      '..H....##.F.',
      '....F..##...',
      '.F......F.H.',
      '...F..F.....',
    ],
    party: [[1, 6], [2, 7], [1, 4], [0, 5]],
    foes: [
      ['raider', 8, 2], ['slinger', 10, 1], ['hexer', 11, 3],
      ['raider', 9, 5], ['brute', 8, 6], ['slinger', 11, 6],
    ],
  },
  {
    name: 'III · The Beacon Stair',
    brief: 'Light the beacon, or silence the Ashwarden who guards it.',
    objective: 'Defeat the Ashwarden',
    rows: [
      '....##..B...',
      '..F.##......',
      '....~~..H...',
      '.H..~~......',
      '....==..F...',
      '..F.~~......',
      '....~~..H.F.',
      '......F.....',
    ],
    party: [[1, 4], [1, 6], [2, 5], [0, 3]],
    foes: [
      ['raider', 8, 3], ['hexer', 10, 2], ['slinger', 11, 5],
      ['brute', 8, 5], ['warden', 10, 4], ['raider', 9, 6],
    ],
  },
];
const TERRAIN = {
  '.': { name: 'Ember plain', cost: 1, cover: 0, pass: true },
  'F': { name: 'Ashwood — cover', cost: 2, cover: 25, pass: true },
  'H': { name: 'Hill — +1 range, +10 hit', cost: 2, cover: 10, pass: true },
  '~': { name: 'River — slow, exposed', cost: 3, cover: -10, pass: true },
  '=': { name: 'Ford', cost: 1, cover: 0, pass: true },
  '#': { name: 'Ruined wall — blocks', cost: 99, cover: 0, pass: false },
  'B': { name: 'Beacon', cost: 1, cover: 10, pass: true },
};
function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= 12 || y >= 8) return null;
  return TERRAIN[map.rows[y][x]];
}
function terrainCode(map, x, y) { return map.rows[y][x]; }
