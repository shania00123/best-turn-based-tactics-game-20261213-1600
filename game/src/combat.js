// combat.js — the exact maths behind every swing: damage/hit preview with named
// modifiers (flank, mark, high ground, forest cover, river footing, curse, charge),
// target legality, and resolving attacks/abilities into events the UI can animate.
// The preview the player sees is the same object the resolver rolls against — no lies.

import { terrainAt, elevationAt, omenForRound } from './maps.js';
import { stats, living, bossPhase } from './units.js';
import { manhattan, hasLineOfSight } from './pathfinding.js';

/** True when an ally of `attacker` stands on the far side of `target` (flanking). */
export function isFlanking(state, attacker, target) {
  const ax = attacker.x - target.x, ay = attacker.y - target.y;
  return living(state, attacker.side).some(u =>
    u.id !== attacker.id &&
    manhattan(u.x, u.y, target.x, target.y) === 1 &&
    (u.x - target.x) * ax + (u.y - target.y) * ay < 0);
}

/** Weapon/ability range for a unit in a given mode ('attack' | 'ability'). */
export function modeRange(unit, mode) {
  const c = stats(unit);
  return mode === 'ability' ? c.ability.range : c.range;
}

/** Can `unit` legally target `target` right now in this mode? */
export function canTarget(state, unit, target, mode = 'attack') {
  if (!target || target.hp <= 0 || target.id === unit.id) return false;
  const c = stats(unit);
  const healing = mode === 'attack' && c.heal;
  if (healing ? target.side !== unit.side : target.side === unit.side) return false;
  const d = manhattan(unit.x, unit.y, target.x, target.y);
  const [lo, hi] = modeRange(unit, mode);
  if (d < lo || d > hi) return false;
  if (hi > 1 && !hasLineOfSight(state.map, unit.x, unit.y, target.x, target.y)) return false;
  return true;
}

/**
 * Exact preview: { kind, dmg, hit, mods: [{label, dmg, hit}], lethal }.
 * Every modifier that applies is named, so the chip can explain itself.
 */
export function preview(state, attacker, target, mode = 'attack') {
  const c = stats(attacker);
  if (mode === 'attack' && c.heal) {
    return { kind: 'heal', dmg: c.heal, hit: 100, mods: [{ label: 'mend', dmg: 0, hit: 0 }],
             lethal: false };
  }
  let dmg = mode === 'ability'
    ? { knight: 5, archer: 3, mage: 5 }[attacker.cls] ?? c.dmg
    : c.dmg;
  let hit = 85;
  const mods = [{ label: c.weapon.toLowerCase(), dmg, hit: 0 }];
  const add = (label, d, h) => { dmg += d; hit += h; mods.push({ label, dmg: d, hit: h }); };

  const omen = omenForRound(state.round);
  if (attacker.side === 'enemy' && state.diff.enemyDmg) add(state.diff.name, state.diff.enemyDmg, state.diff.enemyHit);
  if (omen.id === 'ash' && (attacker.cls === 'mage' || attacker.cls === 'knight'))
    add('ash rain fire', 2, 0);
  if (omen.id === 'ash' && c.range[1] > 1) add('ash rain', 0, -10);
  if (omen.id === 'ember' && c.range[1] > 1) add('ember wind', 0, 10);
  const elevA = elevationAt(state.map, attacker.x, attacker.y);
  const elevT = elevationAt(state.map, target.x, target.y);
  if (elevA > elevT) add(`▲${elevA} high ground`, 1, 10);
  if (elevA < elevT) add(`uphill ▲${elevA}<${elevT}`, 0, -10);
  if (terrainAt(state.map, attacker.x, attacker.y) === '~') add('river footing', 0, -15);
  if (isFlanking(state, attacker, target)) add('flank', 2, 10);
  if (target.marked > 0 && mode === 'attack') add('MARK combo', 4, 0);
  if (c.charge && attacker.movedDist >= 3)
    add(attacker.cls === 'lancer' ? 'momentum' : 'charge',
        (attacker.cls === 'lancer' ? 2 : 3) + (omen.id === 'ember' ? 2 : 0), 0);
  const moonCover = omen.id === 'moon' ? 10 : 0;
  if (terrainAt(state.map, target.x, target.y) === 'F') add('forest cover', 0, -20 - moonCover);
  if (terrainAt(state.map, target.x, target.y) === 'R') add('ruin cover', 0, -15 - moonCover);
  if (attacker.cursed > 0) add('cursed', 0, -15);
  if (bossPhase(attacker) === 2) add('ENRAGED phase 2', 3, 0);

  dmg = Math.max(1, dmg);
  hit = Math.max(35, Math.min(98, hit));
  return { kind: 'damage', dmg, hit, mods, lethal: dmg >= target.hp };
}

/** One-line explanation for the preview chip, e.g. "flank +2 · MARK combo +4". */
export function explainMods(p) {
  return p.mods.slice(1)
    .map(m => m.label +
      (m.dmg ? ` ${m.dmg > 0 ? '+' : ''}${m.dmg}` : '') +
      (m.hit ? ` ${m.hit > 0 ? '+' : ''}${m.hit} hit` : ''))
    .join(' · ');
}

function hurt(state, events, target, amount, source) {
  const phaseBefore = bossPhase(target);
  target.hp = Math.max(0, target.hp - amount);
  if (phaseBefore === 1 && bossPhase(target) === 2 && target.hp > 0) {
    events.push({ type: 'status', unit: target, text: '☠ PHASE 2: ENRAGED +3 DMG!' });
    state.log.push(`${target.name}: PHASE 2 — ENRAGED (+3 DMG, +1 MOVE)!`);
  }
  target.flash = 0.35;
  events.push({ type: 'damage', unit: target, amount, source });
  if (target.hp <= 0) events.push({ type: 'death', unit: target });
}

/**
 * Resolve one attack or ability. `rng` is a () => [0,1) function.
 * Returns animation/log events; mutates hp and statuses. Marks attacker as acted.
 */
export function resolveAction(state, attacker, target, mode, rng) {
  const c = stats(attacker);
  const events = [];
  attacker.acted = true;
  if (mode === 'ability') attacker.cd = c.ability.cd;

  if (mode === 'ability' && attacker.cls === 'healer') { // Renew: instant, no target
    for (const ally of living(state, 'hero')) {
      if (manhattan(ally.x, ally.y, attacker.x, attacker.y) <= 1 && ally.hp < ally.maxHp) {
        const healed = Math.min(6, ally.maxHp - ally.hp);
        ally.hp += healed; ally.cursed = 0; ally.pinned = 0;
        events.push({ type: 'heal', unit: ally, amount: healed });
      }
    }
    events.push({ type: 'banner', text: 'DAWN RENEW!' });
    return events;
  }

  const p = preview(state, attacker, target, mode);
  if (p.kind === 'heal') {
    const healed = Math.min(p.dmg, target.maxHp - target.hp);
    target.hp += healed;
    events.push({ type: 'heal', unit: target, amount: healed });
    state.log.push(`${attacker.name} mends ${target.name} +${healed}`);
    return events;
  }

  const roll = Math.floor(rng() * 100);
  if (roll >= p.hit) {
    const why = p.mods.find(m => m.hit < 0);
    events.push({ type: 'miss', unit: target, text: why ? `MISSED — ${why.label}!` : 'MISSED!' });
    state.log.push(`${attacker.name} misses ${target.name} (${p.hit}% hit)`);
    return events;
  }

  const wasMarked = target.marked > 0;
  hurt(state, events, target, p.dmg, attacker);
  state.log.push(`${attacker.name} hits ${target.name} for ${p.dmg}` +
                 (wasMarked && mode === 'attack' ? ' (MARK combo +4)' : ''));

  if (mode === 'ability' && attacker.cls === 'knight') {
    target.pinned = 2;
    events.push({ type: 'status', unit: target, text: 'PINNED!' });
  }
  if (mode === 'ability' && attacker.cls === 'archer') {
    target.marked = 2;
    events.push({ type: 'status', unit: target, text: 'MARKED! +4 dmg taken' });
  }
  if (c.curse && target.hp > 0) {
    target.cursed = 1;
    events.push({ type: 'status', unit: target, text: 'CURSED -15 hit' });
  }
  // Mage splash: Ember Bolt singes neighbours, Ember Nova blasts the whole 3x3.
  if (attacker.cls === 'mage') {
    const radius = mode === 'ability' ? 1 : 1;
    const splashDmg = mode === 'ability' ? p.dmg : Math.ceil(p.dmg / 2);
    for (const foe of living(state, 'enemy')) {
      if (foe.id === target.id) continue;
      const inBlast = mode === 'ability'
        ? Math.abs(foe.x - target.x) <= radius && Math.abs(foe.y - target.y) <= radius
        : manhattan(foe.x, foe.y, target.x, target.y) === 1;
      if (inBlast) hurt(state, events, foe, splashDmg, attacker);
    }
    if (mode === 'ability') events.push({ type: 'banner', text: 'EMBER NOVA!' });
  }
  state.stats.damage += p.dmg;
  return events;
}
