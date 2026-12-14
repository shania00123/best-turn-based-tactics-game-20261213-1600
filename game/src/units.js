// units.js — every class in the game: four heroes, five raider types. Stats, weapon
// ranges, one signature ability each (with cooldown), initiative speed, and the bright
// colours the board painter uses so each silhouette reads at a glance.

export const CLASSES = {
  // ---- heroes -------------------------------------------------------------
  knight: {
    side: 'hero', title: 'Knight', hp: 32, move: 4, speed: 6,
    weapon: 'Sunsword', dmg: 9, range: [1, 1],
    ability: { name: 'Shield Slam', cd: 3, range: [1, 1],
      text: '5 dmg and PIN: the target cannot move next turn.' },
    colors: { main: '#2b6fe0', trim: '#ffd23e', skin: '#f2c184' },
  },
  archer: {
    side: 'hero', title: 'Archer', hp: 20, move: 5, speed: 9,
    weapon: 'Longbow', dmg: 8, range: [2, 4],
    ability: { name: 'Mark Shot', cd: 2, range: [2, 4],
      text: '3 dmg and MARK: allies deal +4 dmg to the target.' },
    colors: { main: '#1f9d55', trim: '#ffe066', skin: '#c68642' },
  },
  mage: {
    side: 'hero', title: 'Mage', hp: 19, move: 4, speed: 7,
    weapon: 'Ember Bolt', dmg: 7, range: [1, 2], splash: true,
    ability: { name: 'Sunburst', cd: 4, range: [1, 3], area: true,
      text: '5 dmg to every raider in a 3x3 blast.' },
    colors: { main: '#f97316', trim: '#7c2d12', skin: '#8d5524' },
  },
  healer: {
    side: 'hero', title: 'Healer', hp: 22, move: 5, speed: 8,
    weapon: 'Mend', dmg: 0, heal: 9, range: [1, 3],
    ability: { name: 'Renew', cd: 4, range: [0, 0], instant: true,
      text: 'Heal every adjacent ally for 6 and cleanse curse/pin.' },
    colors: { main: '#ffffff', trim: '#e11d48', skin: '#f2c184' },
  },
  // ---- raiders ------------------------------------------------------------
  brute: {
    side: 'enemy', title: 'Brute', hp: 26, move: 3, speed: 4,
    weapon: 'War Club', dmg: 9, range: [1, 1], charge: true,
    ability: { name: 'Charge', cd: 0, text: '+3 dmg after moving 3+ tiles.' },
    colors: { main: '#92400e', trim: '#fbbf24', skin: '#a16207' },
  },
  raider: {
    side: 'enemy', title: 'Raider', hp: 16, move: 5, speed: 7,
    weapon: 'Axe', dmg: 6, range: [1, 1],
    ability: { name: '—', cd: 0, text: 'Fast axe, no tricks.' },
    colors: { main: '#b91c1c', trim: '#111827', skin: '#c68642' },
  },
  hexer: {
    side: 'enemy', title: 'Hexer', hp: 14, move: 4, speed: 8,
    weapon: 'Hex Bolt', dmg: 6, range: [2, 3], curse: true,
    ability: { name: 'Curse', cd: 0, text: 'Hits also curse: -15 hit next turn.' },
    colors: { main: '#7c3aed', trim: '#e9d5ff', skin: '#d6bcfa' },
  },
  slinger: {
    side: 'enemy', title: 'Slinger', hp: 14, move: 5, speed: 9,
    weapon: 'Sling', dmg: 5, range: [2, 3],
    ability: { name: '—', cd: 0, text: 'Stones from the back rank.' },
    colors: { main: '#ca8a04', trim: '#713f12', skin: '#8d5524' },
  },
  lancer: {
    side: 'enemy', title: 'Lancer', hp: 18, move: 6, speed: 8,
    weapon: 'Lance', dmg: 6, range: [1, 1], charge: true,
    ability: { name: 'Momentum', cd: 0, text: '+2 dmg after moving 3+ tiles.' },
    colors: { main: '#0f766e', trim: '#99f6e4', skin: '#f2c184' },
  },
};

const HERO_NAMES = { knight: 'Bram', archer: 'Wren', mage: 'Ilsa', healer: 'Noa' };
let nextId = 1;

/** Build one living unit instance from a class key and a spawn tile. */
export function makeUnit(cls, x, y, nameOverride) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side: c.side, title: c.title,
    name: nameOverride || HERO_NAMES[cls] || c.title,
    x, y, hp: c.hp, maxHp: c.hp,
    moveLeft: c.move, movedDist: 0, acted: false, hasMoved: false,
    cd: 0, marked: 0, pinned: 0, cursed: 0, // status timers in rounds
    flash: 0, // hit-flash timer for the painter (seconds)
  };
}

/** Class stats shortcut. */
export function stats(unit) { return CLASSES[unit.cls]; }

/** Living units of one side ('hero' | 'enemy'). */
export function living(state, side) {
  return state.units.filter(u => u.hp > 0 && (!side || u.side === side));
}

/** The living unit standing on a tile, if any. */
export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}
