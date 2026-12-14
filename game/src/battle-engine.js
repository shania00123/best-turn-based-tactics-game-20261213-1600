// battle-engine.js — battle state and turn flow: build a battle from a map, run the
// initiative queue (speed order, shown in the turn strip), start/end turns, tick
// status timers, and decide victory/defeat. No drawing, no input — fully testable.

import { MAPS, omenForRound } from './maps.js';
import { CLASSES, makeUnit, living, bossPhase } from './units.js';

export const DIFFICULTIES = [
  { name: 'Story',  enemyDmg: -1, enemyHit: -5, enemyHp: 0 },
  { name: 'Normal', enemyDmg: 0,  enemyHit: 0,  enemyHp: 0 },
  { name: 'Heroic', enemyDmg: 2,  enemyHit: 5,  enemyHp: 4 },
];

/** Deterministic RNG (mulberry32) so shot states and sims reproduce exactly. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fresh battle state for a campaign map at a difficulty. */
export function createBattle(mapIdx, diffIdx = 1, seed = 7) {
  const map = MAPS[mapIdx];
  const diff = DIFFICULTIES[diffIdx];
  const units = [];
  for (const [cls, x, y] of map.heroes) units.push(makeUnit(cls, x, y));
  const counts = {};
  for (const [cls, x, y] of map.enemies) {
    counts[cls] = (counts[cls] || 0) + 1;
    const u = makeUnit(cls, x, y, CLASSES[cls].boss ? CLASSES[cls].title
                                                    : CLASSES[cls].title + ' ' + counts[cls]);
    u.hp += diff.enemyHp; u.maxHp += diff.enemyHp;
    units.push(u);
  }
  const state = {
    map, mapIdx, diff, diffIdx, units,
    queue: [], turnIdx: 0, round: 1,
    phase: 'battle', // 'battle' | 'victory' | 'defeat'
    log: [`${map.name} — defeat all ${map.enemies.length} of the night host!`,
          `${omenForRound(1).icon} Omen: ${omenForRound(1).name} — ${omenForRound(1).text}`],
    stats: { damage: 0, kills: 0, turns: 0 },
    rng: makeRng(seed),
  };
  state.queue = buildQueue(state);
  startTurn(state, currentUnit(state));
  return state;
}

/** Initiative order: fastest first, heroes win ties. Rebuilt each round. */
export function buildQueue(state) {
  return living(state)
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed ||
                    (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1))
    .map(u => u.id);
}

export function currentUnit(state) {
  const id = state.queue[state.turnIdx];
  return state.units.find(u => u.id === id) || null;
}

/** Reset a unit for its turn: move points (0 if pinned), action, cooldown tick. */
export function startTurn(state, unit) {
  if (!unit) return;
  unit.acted = false;
  unit.hasMoved = false;
  unit.movedDist = 0;
  unit.moveLeft = unit.pinned > 0 ? 0
    : CLASSES[unit.cls].move + (bossPhase(unit) === 2 ? 1 : 0); // enraged boss strides further
  if (unit.pinned > 0) { unit.pinned = 0; state.log.push(`${unit.name} is PINNED — cannot move!`); }
  if (unit.cd > 0) unit.cd--;
  state.stats.turns++;
}

/** Move a unit along a path (list of tiles incl. start); cost = move points spent. */
export function applyMove(state, unit, path, cost) {
  const dest = path[path.length - 1];
  unit.x = dest.x; unit.y = dest.y;
  unit.moveLeft -= cost;
  unit.movedDist += path.length - 1;
  unit.hasMoved = true;
}

/** Advance to the next living unit; wraps into a new round (status timers tick). */
export function advanceTurn(state) {
  const cur = currentUnit(state);
  if (cur) cur.cursed = 0; // curse bites for exactly one of your turns
  checkEnd(state);
  if (state.phase !== 'battle') return currentUnit(state);
  for (let guard = 0; guard < 64; guard++) {
    state.turnIdx++;
    if (state.turnIdx >= state.queue.length) {
      state.round++;
      for (const u of state.units) if (u.marked > 0) u.marked--;
      state.queue = buildQueue(state);
      state.turnIdx = 0;
      const omen = omenForRound(state.round);
      state.log.push(`— Round ${state.round} · ${omen.icon} ${omen.name}: ${omen.text} —`);
    }
    const next = currentUnit(state);
    if (next && next.hp > 0) { startTurn(state, next); return next; }
  }
  return null;
}

/** Victory when every raider falls; defeat when every hero falls. */
export function checkEnd(state) {
  if (living(state, 'enemy').length === 0) state.phase = 'victory';
  else if (living(state, 'hero').length === 0) state.phase = 'defeat';
  state.stats.kills = state.units.filter(u => u.side === 'enemy' && u.hp <= 0).length;
  return state.phase;
}
