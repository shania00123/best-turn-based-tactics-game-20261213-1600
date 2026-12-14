// enemy-ai.js — tile-scoring AI for the night host (and for AI-vs-AI balance sims).
// For every reachable tile it scores the best action from there: expected damage,
// kill bonus, mark/pin value, AoE value, healing value, terrain (forest cover and
// high ground good, river bad), exposure to next-turn retaliation, and closing
// distance. Brutes/lancers score their charge bonus, hexers curse healthy heroes,
// and everyone prefers finishing wounded targets.

import { COLS, ROWS, terrainAt, moveCost } from './maps.js';
import { stats, living, bossPhase } from './units.js';
import { reachableTiles, pathTo, manhattan, key } from './pathfinding.js';
import { canTarget, preview } from './combat.js';

/** Terrain-aware distance to the nearest anchor unit (Dijkstra over move costs,
 *  ignoring occupancy) — so units route over bridges instead of hugging a riverbank. */
function distanceField(state, anchors) {
  const dist = new Map(anchors.map(a => [key(a.x, a.y), 0]));
  const frontier = anchors.map(a => ({ x: a.x, y: a.y, cost: 0 }));
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const step = moveCost(state.map, nx, ny);
      if (step === Infinity) continue;
      const cost = cur.cost + step;
      if (!dist.has(key(nx, ny)) || cost < dist.get(key(nx, ny))) {
        dist.set(key(nx, ny), cost);
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  return dist;
}

function tileBonus(state, unit, x, y) {
  const t = terrainAt(state.map, x, y);
  const ranged = stats(unit).range[1] > 1;
  if (t === 'F') return 7;                 // cover: -20 enemy hit
  if (t === 'H') return ranged ? 9 : 5;    // high ground
  if (t === '~') return -9;                // slippery footing
  return 0;
}

function exposure(state, unit, x, y) {
  // Rough retaliation: foes who could reach + hit this tile next turn.
  let risk = 0;
  for (const foe of living(state, unit.side === 'hero' ? 'enemy' : 'hero')) {
    const reach = stats(foe).move + stats(foe).range[1];
    if (manhattan(foe.x, foe.y, x, y) <= reach) risk += stats(foe).dmg || 4;
  }
  const frail = unit.hp <= unit.maxHp * 0.4 ? 0.55 : 0.3;
  return risk * frail;
}

function actionScore(state, unit, target, mode) {
  const p = preview(state, unit, target, mode);
  if (p.kind === 'heal') {
    const missing = target.maxHp - target.hp;
    return missing <= 0 ? -50 : Math.min(p.dmg, missing) * 3 + (target.hp <= 6 ? 30 : 0);
  }
  let score = (p.hit / 100) * p.dmg * 3;
  if (p.lethal) score += 55;                              // finish them
  else if (target.hp <= p.dmg + 4) score += 14;           // nearly finish them
  if (target.cls === 'healer' || target.cls === 'mage') score += 6; // soft priority
  if (mode === 'ability' && unit.cls === 'knight' && target.pinned === 0) score += 16;
  if (mode === 'ability' && unit.cls === 'archer' && target.marked === 0 && target.hp > 12) score += 18;
  if (unit.cls === 'mage') {                              // splash / blast value
    const near = living(state, target.side).filter(f => f.id !== target.id &&
      (mode === 'ability'
        ? Math.abs(f.x - target.x) <= 1 && Math.abs(f.y - target.y) <= 1
        : manhattan(f.x, f.y, target.x, target.y) === 1)).length;
    score += near * (mode === 'ability' ? 15 : 7);
  }
  if (stats(unit).curse && target.cursed === 0 && target.hp > 8) score += 7;
  return score;
}

/**
 * Choose { moveTo: {x,y,path,cost}|null, action: {mode,targetId}|{mode:'wait'} }
 * for `unit`. Pure: restores the unit's position before returning.
 */
export function chooseAction(state, unit) {
  const reach = reachableTiles(state, unit);
  const foes = living(state, unit.side === 'hero' ? 'enemy' : 'hero');
  const allies = living(state, unit.side);
  const home = { x: unit.x, y: unit.y, movedDist: unit.movedDist };
  const foeField = distanceField(state, foes);
  const hurtAllies = allies.filter(a => a.hp < a.maxHp * 0.7);
  const allyField = unit.cls === 'healer' && hurtAllies.length
    ? distanceField(state, hurtAllies) : null;
  let best = { score: -Infinity, moveTo: null, action: { mode: 'wait' } };

  for (const node of reach.values()) {
    const path = pathTo(reach, node.x, node.y);
    unit.x = node.x; unit.y = node.y;
    unit.movedDist = home.movedDist + (path.length - 1);
    let score = tileBonus(state, unit, node.x, node.y) - exposure(state, unit, node.x, node.y);
    let action = { mode: 'wait' };

    const candidates = [];
    for (const t of [...foes, ...allies]) {
      if (canTarget(state, unit, t, 'attack')) candidates.push(['attack', t]);
      if (unit.cd === 0 && stats(unit).ability.cd > 0 && canTarget(state, unit, t, 'ability'))
        candidates.push(['ability', t]);
    }
    for (const [mode, t] of candidates) {
      const s = actionScore(state, unit, t, mode);
      if (s > (action.score ?? -Infinity)) action = { mode, targetId: t.id, score: s };
    }
    if (unit.cls === 'healer' && unit.cd === 0) { // Renew value from this tile
      const hurt = allies.filter(a => a.id !== unit.id && a.hp < a.maxHp &&
        manhattan(a.x, a.y, node.x, node.y) <= 1).length;
      if (hurt >= 2 && hurt * 16 > (action.score ?? -Infinity))
        action = { mode: 'ability', targetId: unit.id, score: hurt * 16 };
    }
    if (action.mode !== 'wait') score += action.score;
    else { // nothing to hit: close in along real terrain (bridges, not riverbanks)
      const field = allyField || foeField;
      score -= (field.get(key(node.x, node.y)) ?? 40) * 2.2;
    }
    if (node.x === home.x && node.y === home.y) score += 0.5; // prefer staying put on ties
    if (score > best.score) {
      best = { score, action,
               moveTo: (node.x === home.x && node.y === home.y)
                 ? null : { x: node.x, y: node.y, path, cost: node.cost } };
    }
  }
  unit.x = home.x; unit.y = home.y; unit.movedDist = home.movedDist;
  return best;
}

/**
 * Enemy-intent telegraph: run the real tile-scoring AI for `unit` as if its turn
 * started now (fresh move points, enrage bonus, pin respected) and report what it
 * would do — target hero + exact preview damage/hit, or where it would advance.
 * Restores the unit exactly; the forecast holds if the board does not change.
 */
export function forecastIntent(state, unit) {
  if (!unit || unit.hp <= 0) return null;
  const saved = { x: unit.x, y: unit.y, movedDist: unit.movedDist, moveLeft: unit.moveLeft };
  unit.moveLeft = unit.pinned > 0 ? 0
    : stats(unit).move + (bossPhase(unit) === 2 ? 1 : 0);
  unit.movedDist = 0;
  const plan = chooseAction(state, unit);
  let intent = { enemyId: unit.id, targetId: null,
                 advance: plan.moveTo ? { x: plan.moveTo.x, y: plan.moveTo.y } : null };
  if (plan.action.mode !== 'wait') {
    const target = state.units.find(u => u.id === plan.action.targetId);
    if (target && target.hp > 0) {
      if (plan.moveTo) {
        unit.x = plan.moveTo.x; unit.y = plan.moveTo.y;
        unit.movedDist = plan.moveTo.path.length - 1;
      }
      const p = preview(state, unit, target, plan.action.mode);
      intent = { enemyId: unit.id, targetId: target.id, targetName: target.name,
                 dmg: p.dmg, hit: p.hit, lethal: p.lethal,
                 advance: intent.advance };
    }
  }
  Object.assign(unit, saved);
  return intent;
}
