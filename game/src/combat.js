// EMBERLINE combat maths: hit chance with named reasons, damage preview,
// abilities. Every modifier is explained so a miss never feels random.
'use strict';
function hitBreakdown(map, attacker, defender, ability) {
  const c = unitClass(attacker);
  const parts = [{ label: c.weapon + ' base', value: c.hit }];
  let chance = c.hit;
  if (terrainCode(map, attacker.x, attacker.y) === 'H') {
    parts.push({ label: 'high ground', value: 10 }); chance += 10;
  }
  let cover = terrainAt(map, defender.x, defender.y).cover;
  if (attacker.kind === 'hexer' && cover > 0) cover = Math.floor(cover / 2);
  if (ability === 'charge') cover = Math.min(cover, 0);
  if (cover !== 0) {
    parts.push({ label: cover > 0 ? 'target in cover' : 'target exposed', value: -cover });
    chance -= cover;
  }
  if (manhattan(attacker, defender) >= 3) {
    parts.push({ label: 'long shot', value: -8 }); chance -= 8;
  }
  chance = Math.max(5, Math.min(97, chance));
  return { chance, parts };
}
function damagePreview(map, attacker, defender, ability) {
  const c = unitClass(attacker);
  let dmg = c.dmg + (ability === 'charge' ? 5 : 0);
  const { chance, parts } = hitBreakdown(map, attacker, defender, ability);
  const kills = dmg >= defender.hp;
  return { dmg, chance, parts, kills, expected: (dmg * chance / 100).toFixed(1) };
}
function rollHit(chance, rng) { return rng() * 100 < chance; }
function applyDamage(state, target, dmg, sourceLabel) {
  target.hp -= dmg;
  target.flash = 12;
  state.floaters.push({ x: target.x, y: target.y, text: '-' + dmg, color: '#ff6b6b', ttl: 50 });
  if (target.hp <= 0 && !target.dead) {
    target.dead = true; target.hp = 0;
    state.log.push(unitLabel(target) + ' falls to ' + sourceLabel + '.');
    state.floaters.push({ x: target.x, y: target.y, text: 'FALLEN', color: '#ffffff', ttl: 70 });
  }
}
function resolveAttack(state, attacker, defender, ability) {
  const prev = damagePreview(state.map, attacker, defender, ability);
  const hit = rollHit(prev.chance, state.rng);
  const c = unitClass(attacker);
  if (!hit) {
    state.log.push(unitLabel(attacker) + ' misses ' + unitLabel(defender) +
      ' (' + prev.chance + '% — ' + missReason(prev) + ').');
    state.floaters.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#cfd8dc', ttl: 50 });
    return { hit: false, prev };
  }
  state.log.push(unitLabel(attacker) + ' hits ' + unitLabel(defender) +
    ' for ' + prev.dmg + ' (' + prev.chance + '%).');
  applyDamage(state, defender, prev.dmg, c.weapon);
  if (ability === 'pin' && !defender.dead) {
    defender.pinned = 2;
    state.log.push(unitLabel(defender) + ' is pinned: -2 move next turn.');
  }
  if (ability === 'nova') {
    for (const u of state.units) {
      if (u.dead || u.side !== defender.side || u.id === defender.id) continue;
      if (manhattan(u, defender) === 1) applyDamage(state, u, 6, 'Ember Nova splash');
    }
    state.log.push('Ember Nova splashes the tiles around ' + unitLabel(defender) + '.');
  }
  return { hit: true, prev };
}
function missReason(prev) {
  const worst = prev.parts.filter(p => p.value < 0).sort((a, b) => a.value - b.value)[0];
  return worst ? worst.label + ' ' + worst.value : 'the dice turned';
}
function abilityFor(unit) {
  return { lancer: 'charge', longbow: 'pin', pyre: 'nova', mender: 'mend' }[unit.kind] || null;
}
function abilityReady(unit) { return abilityFor(unit) && unit.cdLeft <= 0; }
