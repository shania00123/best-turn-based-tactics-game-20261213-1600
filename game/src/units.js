// EMBERLINE unit classes: silhouettes, stats, weapons, abilities.
'use strict';
const CLASSES = {
  lancer: {
    name: 'Lancer', hero: 'Sera', side: 'party', hp: 26, move: 5, speed: 7,
    range: [1, 1], dmg: 9, hit: 88, color: '#ffd166', dark: '#8a5a12',
    weapon: 'Ember lance', ability: 'Piercing Charge', cd: 3,
    abilityText: 'Charge: +5 dmg, ignores cover',
    blurb: 'Front line. Holds the ford so others can shoot.',
  },
  longbow: {
    name: 'Longbow', hero: 'Tomas', side: 'party', hp: 18, move: 4, speed: 8,
    range: [2, 3], dmg: 8, hit: 84, color: '#7ee08a', dark: '#1e5c2e',
    weapon: 'Yew longbow', ability: 'Pinning Shot', cd: 3,
    abilityText: 'Pin: target loses 2 move next turn',
    blurb: 'Kills from the hill. Useless up close — keep range 2-3.',
  },
  pyre: {
    name: 'Pyremancer', hero: 'Ilya', side: 'party', hp: 16, move: 4, speed: 6,
    range: [1, 2], dmg: 7, hit: 82, color: '#ff8c5a', dark: '#7a2c0e',
    weapon: 'Cinder staff', ability: 'Ember Nova', cd: 4,
    abilityText: 'Nova: 6 dmg to target and neighbours',
    blurb: 'Splash fire breaks shield walls and clustered raiders.',
  },
  mender: {
    name: 'Mender', hero: 'Wren', side: 'party', hp: 20, move: 5, speed: 9,
    range: [1, 1], dmg: 5, hit: 86, color: '#8fd8ff', dark: '#14506e',
    weapon: 'River mace', ability: 'Mend', cd: 2,
    abilityText: 'Mend: heal an ally for 10 (range 2)',
    blurb: 'Fastest on the field. Keeps the line standing.',
  },
  raider: {
    name: 'Ash-raider', hero: 'Raider', side: 'foe', hp: 16, move: 5, speed: 6,
    range: [1, 1], dmg: 7, hit: 80, color: '#e05a6b', dark: '#5e1622',
    weapon: 'Notched axe', ability: '—', cd: 99, abilityText: '',
    blurb: 'Rushes the nearest hero.',
  },
  slinger: {
    name: 'Slinger', hero: 'Slinger', side: 'foe', hp: 14, move: 4, speed: 8,
    range: [2, 3], dmg: 6, hit: 78, color: '#c792ea', dark: '#45205e',
    weapon: 'Lead sling', ability: '—', cd: 99, abilityText: '',
    blurb: 'Stones from the treeline.',
  },
  brute: {
    name: 'Cinder brute', hero: 'Brute', side: 'foe', hp: 30, move: 3, speed: 4,
    range: [1, 1], dmg: 12, hit: 74, color: '#ff5a3c', dark: '#571a0c',
    weapon: 'Gate maul', ability: '—', cd: 99, abilityText: '',
    blurb: 'Slow wall of meat. Kite it, pin it, burn it.',
  },
  hexer: {
    name: 'Hexer', hero: 'Hexer', side: 'foe', hp: 15, move: 4, speed: 7,
    range: [1, 2], dmg: 8, hit: 80, color: '#b388ff', dark: '#33155e',
    weapon: 'Ash hex', ability: '—', cd: 99, abilityText: '',
    blurb: 'Hexes ignore half your cover.',
  },
  warden: {
    name: 'Ashwarden', hero: 'Ashwarden', side: 'foe', hp: 38, move: 4, speed: 5,
    range: [1, 2], dmg: 11, hit: 82, color: '#ff3c78', dark: '#4d0a24',
    weapon: 'Beaconbrand', ability: '—', cd: 99, abilityText: '',
    blurb: 'Guards the beacon. The map ends when he falls.',
  },
};
const PARTY_ORDER = ['lancer', 'longbow', 'pyre', 'mender'];
let nextUnitId = 1;
function makeUnit(kind, x, y, difficulty) {
  const c = CLASSES[kind];
  const hpBonus = c.side === 'foe' ? (difficulty - 1) * 3 : 0;
  return {
    id: nextUnitId++, kind, x, y, hp: c.hp + hpBonus, maxHp: c.hp + hpBonus,
    side: c.side, cdLeft: 0, pinned: 0, moved: false, acted: false,
    flash: 0, dead: false,
  };
}
function unitClass(u) { return CLASSES[u.kind]; }
function unitLabel(u) { const c = CLASSES[u.kind]; return c.hero + ' · ' + c.name; }
