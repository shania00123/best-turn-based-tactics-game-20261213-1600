// EMBERLINE enemy AI: score every reachable tile by the shot it enables,
// cover it grants, and distance to the weakest hero. Readable, not random.
'use strict';
function scoreEnemyTile(state, foe, x, y) {
  const ghost = { ...foe, x, y };
  let best = -999;
  for (const hero of state.units) {
    if (hero.dead || hero.side !== 'party') continue;
    if (!inWeaponRange(state.map, ghost, hero)) continue;
    const prev = damagePreview(state.map, ghost, hero, null);
    let score = Number(prev.expected) * 10;
    if (prev.kills) score += 120;
    score += (hero.maxHp - hero.hp) * 1.5;      // finish the wounded
    if (hero.kind === 'mender') score += 18;    // hunt the healer
    if (hero.kind === 'pyre') score += 10;
    best = Math.max(best, score);
  }
  const cover = terrainAt(state.map, x, y).cover;
  const nearest = Math.min(...state.units
    .filter(u => !u.dead && u.side === 'party')
    .map(u => Math.abs(u.x - x) + Math.abs(u.y - y)));
  return { shot: best, total: (best > -900 ? best : -nearest * 6) + cover * 0.35 };
}
function planEnemyTurn(state, foe) {
  const reach = reachableTiles(state.map, state.units, foe);
  const options = [[foe.x, foe.y], ...[...reach.dist.keys()].map(k => k.split(',').map(Number))];
  let bestTile = [foe.x, foe.y], bestScore = -Infinity;
  for (const [x, y] of options) {
    const s = scoreEnemyTile(state, foe, x, y).total;
    if (s > bestScore) { bestScore = s; bestTile = [x, y]; }
  }
  const ghost = { ...foe, x: bestTile[0], y: bestTile[1] };
  let target = null, targetScore = -Infinity;
  for (const hero of state.units) {
    if (hero.dead || hero.side !== 'party') continue;
    if (!inWeaponRange(state.map, ghost, hero)) continue;
    const prev = damagePreview(state.map, ghost, hero, null);
    const score = Number(prev.expected) * 10 + (prev.kills ? 120 : 0) + (hero.maxHp - hero.hp);
    if (score > targetScore) { targetScore = score; target = hero; }
  }
  return { moveTo: bestTile, target };
}
function describeEnemyIntent(state, foe) {
  const plan = planEnemyTurn(state, foe);
  if (plan.target) return 'aiming at ' + unitClass(plan.target).hero;
  return 'advancing';
}
