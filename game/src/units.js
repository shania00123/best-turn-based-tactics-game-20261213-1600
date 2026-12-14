// units.js — every class in NIGHTFALL TACTICS: four heroes of the Ember Throne and
// five night-host types. Stats, weapon ranges, one signature ability each (with
// cooldown), initiative speed, and the dark-premium colours the board painter uses
// so each silhouette reads at a glance: gold/teal/violet heroes vs crimson/ash foes.

export const CLASSES = {
  knight: {
    side: 'hero', title: 'Ember Knight', hp: 32, move: 4, speed: 6,
    weapon: 'Emberbrand', dmg: 9, range: [1, 1],
    ability: { name: 'Aegis Slam', cd: 3, range: [1, 1],
      text: '5 dmg and PIN: the target cannot move next turn.' },
    colors: { main: '#2a4d7d', trim: '#e8b34b', skin: '#e8b98a', glow: '#f59e0b' },
  },
  archer: {
    side: 'hero', title: 'Night Archer', hp: 20, move: 5, speed: 9,
    weapon: 'Moonbow', dmg: 8, range: [2, 4],
    ability: { name: 'Doom Mark', cd: 2, range: [2, 4],
      text: '3 dmg and MARK: allies deal +4 dmg to the target.' },
    colors: { main: '#155e4b', trim: '#7dd3c8', skin: '#c68642', glow: '#2dd4bf' },
  },
  mage: {
    side: 'hero', title: 'Pyromancer', hp: 19, move: 4, speed: 7,
    weapon: 'Ember Bolt', dmg: 7, range: [1, 2], splash: true,
    ability: { name: 'Ember Nova', cd: 4, range: [1, 3], area: true,
      text: '5 dmg to every foe in a 3x3 blast.' },
    colors: { main: '#6b2a52', trim: '#fb923c', skin: '#8d5524', glow: '#f97316' },
  },
  healer: {
    side: 'hero', title: 'Dawn Cleric', hp: 22, move: 5, speed: 8,
    weapon: 'Dawn Mend', dmg: 0, heal: 9, range: [1, 3],
    ability: { name: 'Dawn Renew', cd: 4, range: [0, 0], instant: true,
      text: 'Heal every adjacent ally for 6 and cleanse curse/pin.' },
    colors: { main: '#e8e3d5', trim: '#c9a227', skin: '#f2c184', glow: '#fde68a' },
  },
  brute: {
    side: 'enemy', title: 'War Brute', hp: 26, move: 3, speed: 4,
    weapon: 'Siege Maul', dmg: 9, range: [1, 1], charge: true,
    ability: { name: 'Charge', cd: 0, text: '+3 dmg after moving 3+ tiles.' },
    colors: { main: '#3f2a1e', trim: '#b45309', skin: '#8a6a4a', glow: '#ef4444' },
  },
  raider: {
    side: 'enemy', title: 'Ash Raider', hp: 16, move: 5, speed: 7,
    weapon: 'Ash Axe', dmg: 6, range: [1, 1],
    ability: { name: '—', cd: 0, text: 'Fast axe, no tricks.' },
    colors: { main: '#7a2424', trim: '#1f2937', skin: '#c68642', glow: '#ef4444' },
  },
  hexer: {
    side: 'enemy', title: 'Void Hexer', hp: 14, move: 4, speed: 8,
    weapon: 'Void Bolt', dmg: 6, range: [2, 3], curse: true,
    ability: { name: 'Curse', cd: 0, text: 'Hits also curse: -15 hit next turn.' },
    colors: { main: '#3f1a7d', trim: '#a78bfa', skin: '#c4b5fd', glow: '#a855f7' },
  },
  slinger: {
    side: 'enemy', title: 'Slinger', hp: 14, move: 5, speed: 9,
    weapon: 'Sling', dmg: 5, range: [2, 3],
    ability: { name: '—', cd: 0, text: 'Stones from the back rank.' },
    colors: { main: '#44403c', trim: '#a8a29e', skin: '#8d5524', glow: '#f87171' },
  },
  guardian: {
    side: 'enemy', title: 'Throne Guardian', hp: 42, move: 3, speed: 5, boss: true,
    weapon: 'Throne Maul', dmg: 10, range: [1, 1], charge: true,
    ability: { name: 'Enrage', cd: 0,
      text: 'BOSS. Phase 2 at half HP: +3 DMG, +1 MOVE, enraged.' },
    colors: { main: '#4a1030', trim: '#e8b34b', skin: '#c9a189', glow: '#ef4444' },
  },
  lancer: {
    side: 'enemy', title: 'Dread Lancer', hp: 18, move: 6, speed: 8,
    weapon: 'Dread Lance', dmg: 6, range: [1, 1], charge: true,
    ability: { name: 'Momentum', cd: 0, text: '+2 dmg after moving 3+ tiles.' },
    colors: { main: '#134e4a', trim: '#5eead4', skin: '#f2c184', glow: '#f87171' },
  },
};

const HERO_NAMES = { knight: 'Kael', archer: 'Lyra', mage: 'Mira', healer: 'Elian' };
let nextId = 1;

/** Build one living unit instance from a class key and a spawn tile. */
export function makeUnit(cls, x, y, nameOverride) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side: c.side, title: c.title,
    name: nameOverride || HERO_NAMES[cls] || c.title,
    x, y, hp: c.hp, maxHp: c.hp,
    moveLeft: c.move, movedDist: 0, acted: false, hasMoved: false,
    cd: 0, marked: 0, pinned: 0, cursed: 0,
    flash: 0,
  };
}

export function stats(unit) { return CLASSES[unit.cls]; }

/** Boss phase: 0 for non-bosses, 1 above half HP, 2 (enraged) at half HP or less. */
export function bossPhase(unit) {
  if (!CLASSES[unit.cls].boss) return 0;
  return unit.hp <= unit.maxHp / 2 ? 2 : 1;
}

export function living(state, side) {
  return state.units.filter(u => u.hp > 0 && (!side || u.side === side));
}

export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}
