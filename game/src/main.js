// EMBERLINE main: state machine, initiative turns, input, shot staging.
'use strict';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const state = {
  screen: 'title', mapIndex: 0, map: MAPS[0], units: [], queue: [], active: null,
  round: 1, mode: 'move', reach: null, hover: null, inspect: null, previewTarget: null,
  log: [], floaters: [], buttons: [], banner: null, frame: 0, difficulty: 2,
  unlocked: 0, paused: false, enemyTimer: 0, rng: mulberry(20261213),
  undoFrom: null, cursor: [1, 3],
};
function startMap(index) {
  state.mapIndex = index;
  state.map = MAPS[index];
  state.units = [];
  PARTY_ORDER.forEach((kind, i) => {
    const [x, y] = state.map.party[i];
    state.units.push(makeUnit(kind, x, y, state.difficulty));
  });
  for (const [kind, x, y] of state.map.foes) state.units.push(makeUnit(kind, x, y, state.difficulty));
  state.round = 1;
  state.log = [state.map.brief, 'Objective: ' + state.map.objective + '.'];
  state.floaters = [];
  state.screen = 'battle';
  state.paused = false;
  beginRound();
  showBanner(state.map.name);
}
function beginRound() {
  state.queue = state.units.filter(u => !u.dead)
    .sort((a, b) => unitClass(b).speed - unitClass(a).speed || a.id - b.id);
  for (const u of state.units) { u.moved = false; u.acted = false; }
  nextTurn();
}
function showBanner(text) { state.banner = { text, ttl: 85 }; }
function nextTurn() {
  if (checkEnd()) return;
  state.queue = state.queue.filter(u => !u.dead);
  if (!state.queue.length) {
    state.round++;
    for (const u of state.units) if (u.cdLeft > 0) u.cdLeft--;
    state.log.push('— Round ' + state.round + ' —');
    beginRound();
    return;
  }
  state.active = state.queue[0];
  state.mode = 'move';
  state.previewTarget = null;
  state.inspect = state.active;
  state.undoFrom = null;
  state.reach = reachableTiles(state.map, state.units, state.active);
  state.cursor = [state.active.x, state.active.y];
  if (state.active.side === 'foe') {
    state.enemyTimer = params.has('shot') ? 0 : 42;
    if (state.enemyTimer === 0) runEnemyTurn();
  } else {
    SoundKit.turn();
  }
}
function endActiveTurn() {
  const u = state.active;
  if (u && u.pinned > 0) u.pinned = 0;
  state.queue.shift();
  state.active = null;
  nextTurn();
}
function checkEnd() {
  const foes = state.units.some(u => u.side === 'foe' && !u.dead);
  const heroes = state.units.some(u => u.side === 'party' && !u.dead);
  if (state.screen !== 'battle') return true;
  if (!foes) {
    state.screen = 'victory';
    state.unlocked = Math.max(state.unlocked, Math.min(2, state.mapIndex + 1));
    SoundKit.victory();
    return true;
  }
  if (!heroes) { state.screen = 'defeat'; SoundKit.defeat(); return true; }
  return false;
}
function runEnemyTurn() {
  const foe = state.active;
  if (!foe || foe.dead) { endActiveTurn(); return; }
  const plan = planEnemyTurn(state, foe);
  foe.x = plan.moveTo[0]; foe.y = plan.moveTo[1]; foe.moved = true;
  SoundKit.step();
  if (plan.target && !plan.target.dead) {
    SoundKit.swing();
    const res = resolveAttack(state, foe, plan.target, null);
    if (res.hit) SoundKit.hit(); else SoundKit.miss();
  } else {
    state.log.push(unitLabel(foe) + ' advances.');
  }
  foe.acted = true;
  if (!checkEnd()) endActiveTurn();
}
function tryMove(x, y) {
  const u = state.active;
  if (!u || u.side !== 'party' || u.moved || !state.reach) return false;
  if (!state.reach.dist.has(tileKey(x, y))) return false;
  state.undoFrom = [u.x, u.y];
  u.x = x; u.y = y; u.moved = true;
  state.mode = 'attack';
  SoundKit.step();
  state.log.push(unitLabel(u) + ' moves to ' + terrainAt(state.map, x, y).name.toLowerCase() + '.');
  return true;
}
function tryStrike(target) {
  const u = state.active;
  if (!u || u.side !== 'party' || u.acted || !target || target.dead) return false;
  const ability = state.mode === 'ability' ? abilityFor(u) : null;
  if (ability === 'mend') {
    if (target.side !== 'party' || manhattan(u, target) > 2) return false;
    target.hp = Math.min(target.maxHp, target.hp + 10);
    target.flash = 10;
    state.floaters.push({ x: target.x, y: target.y, text: '+10', color: '#7ee08a', ttl: 50 });
    state.log.push(unitLabel(u) + ' mends ' + unitLabel(target) + ' for 10.');
    SoundKit.heal();
  } else {
    if (target.side !== 'foe' || !inWeaponRange(state.map, u, target)) return false;
    SoundKit.swing();
    if (ability === 'nova') SoundKit.nova();
    const res = resolveAttack(state, u, target, ability);
    if (res.hit) SoundKit.hit(); else SoundKit.miss();
  }
  if (ability) u.cdLeft = unitClass(u).cd;
  u.acted = true;
  state.previewTarget = null;
  if (!checkEnd()) endActiveTurn();
  return true;
}
function pressButton(id) {
  const u = state.active;
  SoundKit.select();
  if (id.startsWith('map')) { startMap(Number(id.slice(3))); return; }
  if (id === 'next') { startMap(Math.min(2, state.mapIndex + 1)); return; }
  if (id === 'retry') { startMap(state.mapIndex); return; }
  if (id === 'title') { state.screen = 'title'; return; }
  if (!u || u.side !== 'party') return;
  if (id === 'attack') state.mode = 'attack';
  if (id === 'ability' && abilityReady(u)) state.mode = 'ability';
  if (id === 'wait') { state.log.push(unitLabel(u) + ' waits.'); endActiveTurn(); }
  if (id === 'undo' && state.undoFrom && !u.acted) {
    u.x = state.undoFrom[0]; u.y = state.undoFrom[1];
    u.moved = false; state.mode = 'move';
    state.reach = reachableTiles(state.map, state.units, u);
  }
}
function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const px = (e.clientX - r.left) * (1280 / r.width);
  const py = (e.clientY - r.top) * (480 / r.height);
  return [px, py];
}
canvas.addEventListener('mousemove', e => {
  const [px, py] = tileFromEvent(e);
  const tx = Math.floor((px - OX) / TILE), ty = Math.floor((py - OY) / TILE);
  if (tx >= 0 && tx < 12 && ty >= 0 && ty < 8) {
    state.hover = [tx, ty];
    state.cursor = [tx, ty];
    updateHoverTarget(tx, ty);
  } else state.hover = null;
});
function updateHoverTarget(tx, ty) {
  const u = state.active;
  const occ = unitAt(state.units, tx, ty);
  if (occ) state.inspect = occ;
  state.previewTarget = null;
  if (!u || u.side !== 'party' || u.acted || !occ) return;
  const ability = state.mode === 'ability' ? abilityFor(u) : null;
  if (ability === 'mend') {
    if (occ.side === 'party' && manhattan(u, occ) <= 2) state.previewTarget = occ;
  } else if (occ.side === 'foe' && inWeaponRange(state.map, u, occ) &&
             (state.mode === 'attack' || state.mode === 'ability' || u.moved)) {
    state.previewTarget = occ;
  }
}
canvas.addEventListener('click', e => {
  SoundKit.ensure();
  const [px, py] = tileFromEvent(e);
  for (const b of state.buttons) {
    if (b.enabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      pressButton(b.id); return;
    }
  }
  if (state.screen !== 'battle' || state.paused) return;
  const tx = Math.floor((px - OX) / TILE), ty = Math.floor((py - OY) / TILE);
  if (tx < 0 || tx >= 12 || ty < 0 || ty >= 8) return;
  const occ = unitAt(state.units, tx, ty);
  if (occ) state.inspect = occ;
  if (state.previewTarget && occ && occ.id === state.previewTarget.id) { tryStrike(occ); return; }
  if (occ && occ.side === 'foe' && tryStrike(occ)) return;
  if (occ && state.mode === 'ability' && tryStrike(occ)) return;
  tryMove(tx, ty);
});
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'm') { SoundKit.muted = !SoundKit.muted; return; }
  if (state.screen === 'title') {
    if (k === '1' || k === '2' || k === '3') state.difficulty = Number(k);
    if (k === 'enter') startMap(state.unlocked);
    return;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    if (k === 'enter') pressButton(state.screen === 'victory' && state.mapIndex < 2 ? 'next' : 'retry');
    if (k === 'escape') state.screen = 'title';
    return;
  }
  if (k === 'p') { state.paused = !state.paused; return; }
  if (state.paused) {
    if (k === 'r') startMap(state.mapIndex);
    if (k === 'escape') { state.paused = false; state.screen = 'title'; }
    return;
  }
  if (k === 'r') { startMap(state.mapIndex); return; }
  if (k === 'escape') { state.mode = 'move'; state.previewTarget = null; return; }
  const dirs = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1],
    a: null, d: null, w: null, s: null };
  if (dirs[k]) {
    state.cursor = [Math.max(0, Math.min(11, state.cursor[0] + dirs[k][0])),
                    Math.max(0, Math.min(7, state.cursor[1] + dirs[k][1]))];
    state.hover = state.cursor;
    updateHoverTarget(state.cursor[0], state.cursor[1]);
    e.preventDefault();
    return;
  }
  if (k === 'a') pressButton('attack');
  else if (k === 'q') pressButton('ability');
  else if (k === 'u') pressButton('undo');
  else if (k === ' ' || k === 'enter') {
    const [tx, ty] = state.cursor;
    const occ = unitAt(state.units, tx, ty);
    if (k === 'enter' && occ && tryStrike(occ)) return;
    if (k === 'enter' && tryMove(tx, ty)) return;
    if (k === ' ') pressButton('wait');
    e.preventDefault();
  }
});
function draw() {
  state.frame++;
  ctx.fillStyle = '#141a20'; ctx.fillRect(0, 0, 1280, 480);
  if (state.screen === 'title') { drawTitle(ctx, state); return; }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    drawTurnOrder(ctx, state);
    drawEndScreen(ctx, state);
    return;
  }
  drawTurnOrder(ctx, state);
  drawTerrain(ctx, state.map, state.frame);
  drawOverlays(ctx, state);
  drawUnits(ctx, state);
  drawSidePanel(ctx, state);
  drawBanner(ctx, state);
  if (state.paused) drawPause(ctx, state);
}
function tick() {
  if (state.banner && state.banner.ttl > 0) state.banner.ttl--;
  for (const f of state.floaters) f.ttl--;
  state.floaters = state.floaters.filter(f => f.ttl > 0);
  for (const u of state.units) if (u.flash > 0) u.flash--;
  if (state.screen === 'battle' && !state.paused && state.active &&
      state.active.side === 'foe' && state.enemyTimer > 0) {
    state.enemyTimer--;
    if (state.enemyTimer === 0) runEnemyTurn();
  }
  draw();
  requestAnimationFrame(tick);
}
// Deterministic staged scenes for screenshots: real game state, real renders.
function stageShot(name) {
  state.rng = mulberry(42);
  if (name === 'title') { state.unlocked = 2; state.screen = 'title'; return; }
  if (name === 'battle') {
    startMap(0);
    state.banner = null;
    // Advance to Tomas (longbow) with a raider in range for the preview.
    const tomas = state.units.find(u => u.kind === 'longbow');
    const raider = state.units.find(u => u.kind === 'raider');
    tomas.x = 1; tomas.y = 3;               // on the hill: +1 range
    raider.x = 4; raider.y = 2; raider.hp = 13;
    const brute = state.units.find(u => u.kind === 'brute');
    brute.x = 8; brute.y = 5;
    const sera = state.units.find(u => u.kind === 'lancer');
    sera.x = 2; sera.y = 4; sera.hp = 19;
    state.queue = state.units.filter(u => !u.dead)
      .sort((a, b) => unitClass(b).speed - unitClass(a).speed || a.id - b.id);
    state.active = tomas;
    tomas.moved = false;
    state.mode = 'attack';
    state.reach = reachableTiles(state.map, state.units, tomas);
    state.inspect = raider;
    state.previewTarget = raider;
    state.hover = [4, 2];
    state.log = ['Wren mends Sera for 10.', 'Ash-raider hits Sera for 7 (80%).',
      'Tomas takes the hill: +1 range, +10 hit.', 'Preview the shot before you loose.'];
    return;
  }
  if (name === 'nova') {
    startMap(1);
    state.banner = null;
    const ilya = state.units.find(u => u.kind === 'pyre');
    ilya.x = 6; ilya.y = 3;
    const foes = state.units.filter(u => u.side === 'foe');
    foes[0].x = 8; foes[0].y = 3; foes[0].hp = 9;
    foes[3].x = 8; foes[3].y = 4; foes[3].hp = 12;
    foes[4].x = 9; foes[4].y = 3;
    state.queue = state.units.filter(u => !u.dead)
      .sort((a, b) => unitClass(b).speed - unitClass(a).speed || a.id - b.id);
    state.active = ilya;
    state.mode = 'ability';
    state.reach = reachableTiles(state.map, state.units, ilya);
    state.inspect = foes[0];
    state.previewTarget = foes[0];
    state.hover = [8, 3];
    state.log = ['Slinger stones Tomas for 6 (78%).', 'Raiders cluster in the ashwood…',
      'Ilya readies Ember Nova — splash hits neighbours.'];
    return;
  }
  if (name === 'victory') {
    startMap(0);
    state.banner = null;
    for (const u of state.units) if (u.side === 'foe') { u.dead = true; u.hp = 0; }
    state.units.find(u => u.kind === 'lancer').hp = 19;
    state.units.find(u => u.kind === 'longbow').hp = 18;
    state.units.find(u => u.kind === 'pyre').hp = 11;
    state.units.find(u => u.kind === 'mender').hp = 20;
    state.round = 6;
    state.screen = 'victory';
    state.unlocked = 1;
    return;
  }
}
if (params.has('shot')) stageShot(params.get('shot'));
window.__ember = { state, startMap, tryMove, tryStrike, pressButton, stageShot };
requestAnimationFrame(tick);
