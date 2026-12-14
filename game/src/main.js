// main.js — NIGHTFALL TACTICS game shell: screen state (campaign / battle / pause / end),
// mouse + keyboard input, the animation job queue (unit slides, projectiles,
// floaters, banners), enemy-phase driver using enemy-ai.js, undo-move, and the
// deterministic ?shot= states used for the entry screenshots.

import { COLS, ROWS } from './maps.js';
import { CLASSES, living, unitAt } from './units.js';
import { reachableTiles, pathTo, rangeTiles, key } from './pathfinding.js';
import { canTarget, preview, resolveAction, modeRange } from './combat.js';
import { createBattle, currentUnit, advanceTurn, applyMove, checkEnd } from './battle-engine.js';
import { chooseAction, forecastIntent } from './enemy-ai.js';
import { BOARD, tileCenter, drawBoard } from './board-painter.js';
import { BTN, inRect, drawBackdrop, drawTopBar, drawOmenBossStrip, drawSidePanel, drawPreviewChip, drawLegend, drawBanner } from './hud-panels.js';
import { CAMPAIGN_CARDS, DIFF_RECTS, END_BTNS, drawCampaign, drawEndScreen, drawPause } from './screens.js';
import { sfx, setMuted, isMuted } from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const G = {
  screen: 'campaign', diffIdx: 1, hoverCard: -1,
  state: null, mode: 'attack', hoverTile: null, cursor: null,
  jobs: [], floaters: [], explosions: [], projectiles: [], offsets: new Map(),
  banner: null, undoSnap: null, paused: false, enemyTimer: 0, time: 0,
  callouts: null, shotPreviewTarget: null, shotPath: null, intentCache: null,
};

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
addEventListener('resize', resize); resize();

const active = () => (G.state ? currentUnit(G.state) : null);
const heroTurn = () => G.state && G.state.phase === 'battle' && active()?.side === 'hero';
const busy = () => G.jobs.length > 0;

// ------------------------------------------------------------ battle flow ---
function startBattle(mapIdx) {
  G.state = createBattle(mapIdx, G.diffIdx, 7);
  G.screen = 'battle'; G.mode = 'attack'; G.undoSnap = null;
  G.floaters = []; G.explosions = []; G.projectiles = []; G.jobs = [];
  G.callouts = null; G.shotPreviewTarget = null; G.shotPath = null;
  announceTurn();
}
function announceTurn() {
  const u = active();
  if (!u || G.state.phase !== 'battle') return;
  G.mode = 'attack'; G.undoSnap = null;
  G.cursor = { x: u.x, y: u.y };
  statusEl.textContent = `${u.name}'s turn. ${G.state.log[G.state.log.length - 1] || ''}`;
  if (u.side === 'enemy') {
    G.banner = { text: 'ENEMY PHASE', sub: `${u.name} is moving…`, color: 'rgba(127,29,29,0.95)', t: 0, dur: 0.9 };
    G.enemyTimer = 0.85;
  } else {
    sfx.turn();
  }
}
function endCurrentTurn() {
  if (!G.state || G.state.phase !== 'battle') return;
  advanceTurn(G.state);
  if (G.state.phase !== 'battle') { finishBattle(); return; }
  announceTurn();
}
function finishBattle() {
  G.banner = null;
  if (G.state.phase === 'victory') sfx.victory(); else sfx.defeat();
  statusEl.textContent = G.state.phase === 'victory' ? 'Victory!' : 'Defeat.';
}
function maybeAutoEnd() {
  const u = active();
  if (u && u.side === 'hero' && u.acted && u.moveLeft <= 0 && !busy())
    G.jobs.push({ t: 0.45, update() {}, done: endCurrentTurn });
}

// ------------------------------------------------------------- animation ----
function slideUnit(unit, path, cost, done) {
  const pts = path.map(p => tileCenter(p.x, p.y));
  const job = { t: 0, dur: Math.max(0.18, (path.length - 1) * 0.13),
    update(dt) {
      job.t += dt;
      const k = Math.min(1, job.t / job.dur) * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(k));
      const frac = k - i;
      const x = pts[i].x + (pts[i + 1].x - pts[i].x) * frac;
      const y = pts[i].y + (pts[i + 1].y - pts[i].y) * frac;
      const home = tileCenter(unit.x, unit.y);
      G.offsets.set(unit.id, { x: x - home.x, y: y - home.y });
      if (job.t >= job.dur) { G.offsets.delete(unit.id); job.finished = true; }
    },
    done };
  applyMove(G.state, unit, path, cost); // logical position first; offset animates the rest
  sfx.move();
  G.jobs.push(job);
}
function shootFx(from, to, color) {
  const a = tileCenter(from.x, from.y), b = tileCenter(to.x, to.y);
  const proj = { x1: a.x, y1: a.y - 30, x2: b.x, y2: b.y - 30, t: 0, color };
  G.projectiles.push(proj);
  G.jobs.push({ t: 0, dur: 0.32,
    update(dt) { proj.t += dt / 0.32; if (proj.t >= 1) this.finished = true; },
    done() { G.projectiles = G.projectiles.filter(p => p !== proj); } });
}
function applyEvents(events, attacker) {
  for (const ev of events) {
    const c = ev.unit ? tileCenter(ev.unit.x, ev.unit.y) : null;
    if (ev.type === 'damage') {
      G.floaters.push({ x: c.x, y: c.y - 44, text: `-${ev.amount}`, color: '#dc2626', size: 30, t: 0 });
      sfx.clang();
    } else if (ev.type === 'heal') {
      G.floaters.push({ x: c.x, y: c.y - 44, text: `+${ev.amount}`, color: '#16a34a', size: 28, t: 0 });
      sfx.heal();
    } else if (ev.type === 'miss') {
      G.floaters.push({ x: c.x, y: c.y - 48, text: ev.text, color: '#ffffff', size: 24, t: 0 });
      sfx.miss();
    } else if (ev.type === 'status') {
      G.floaters.push({ x: c.x, y: c.y - 66, text: ev.text, color: '#facc15', size: 21, t: 0 });
    } else if (ev.type === 'death') {
      G.floaters.push({ x: c.x, y: c.y - 30, text: '☠', color: '#f3ead2', size: 34, t: 0 });
      sfx.death();
    } else if (ev.type === 'banner') {
      G.banner = { text: ev.text, sub: 'MARKED + PINNED = +4 DMG combo',
                   color: 'rgba(154,52,18,0.95)', t: 0, dur: 1.3 };
      if (attacker) G.explosions.push({ x: ev.unit?.x ?? attacker.x, y: ev.unit?.y ?? attacker.y, t: 0 });
      sfx.boom();
    }
  }
  checkEnd(G.state);
}
function performAction(unit, target, mode, after) {
  const ranged = modeRange(unit, mode)[1] > 1 || unit.cls === 'mage';
  const doResolve = () => {
    if (unit.cls === 'mage' && mode === 'ability')
      G.explosions.push({ x: target.x, y: target.y, t: 0 });
    const events = resolveAction(G.state, unit, target, mode, G.state.rng);
    applyEvents(events, unit);
    G.jobs.push({ t: 0, dur: 0.55, update(dt) { if ((this.t += dt) >= this.dur) this.finished = true; },
                  done: after });
  };
  if (ranged && target.id !== unit.id) {
    sfx.shoot();
    shootFx(unit, target, unit.cls === 'mage' ? '#f97316' : unit.cls === 'hexer' ? '#a855f7' : '#facc15');
    G.jobs.push({ t: 0, dur: 0.01, update() { this.finished = true; }, done: doResolve });
  } else doResolve();
}

// -------------------------------------------------------------- enemy AI ----
function runEnemyTurn() {
  const unit = active();
  if (!unit || unit.side !== 'enemy' || G.state.phase !== 'battle') return;
  const plan = chooseAction(G.state, unit);
  const act = () => {
    if (plan.action.mode === 'wait' || G.state.phase !== 'battle') { endCurrentTurn(); return; }
    const target = G.state.units.find(u => u.id === plan.action.targetId);
    if (target && canTarget(G.state, unit, target, plan.action.mode))
      performAction(unit, target, plan.action.mode, endCurrentTurn);
    else endCurrentTurn();
  };
  if (plan.moveTo) slideUnit(unit, plan.moveTo.path, plan.moveTo.cost, act);
  else act();
}

// ----------------------------------------------------------------- input ----
function tileAt(px, py) {
  const x = Math.floor((px - BOARD.x) / BOARD.tileW);
  const y = Math.floor((py - BOARD.y) / BOARD.tileH);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}
function heroClickTile(tile) {
  const unit = active();
  if (!unit || busy() || G.state.phase !== 'battle') return;
  const target = unitAt(G.state, tile.x, tile.y);
  if (target && canTarget(G.state, unit, target, G.mode)) {
    performAction(unit, target, G.mode, () => { G.mode = 'attack'; maybeAutoEnd(); });
    return;
  }
  if (G.mode === 'ability') { G.mode = 'attack'; return; }
  if (unit.moveLeft > 0 && !target) {
    const reach = reachableTiles(G.state, unit);
    const node = reach.get(key(tile.x, tile.y));
    if (node && node.cost > 0) {
      if (!unit.acted && !G.undoSnap)
        G.undoSnap = { x: unit.x, y: unit.y, moveLeft: unit.moveLeft,
                       movedDist: unit.movedDist, hasMoved: unit.hasMoved };
      slideUnit(unit, pathTo(reach, tile.x, tile.y), node.cost, maybeAutoEnd);
    }
  }
}
function toggleAbility() {
  const unit = active();
  if (!heroTurn() || busy() || unit.acted) return;
  const ability = CLASSES[unit.cls].ability;
  if (ability.cd === 0 || unit.cd > 0) { sfx.miss(); return; }
  if (ability.instant) { // Renew fires immediately
    performAction(unit, unit, 'ability', maybeAutoEnd);
    return;
  }
  G.mode = G.mode === 'ability' ? 'attack' : 'ability';
  sfx.select();
}
function undoMove() {
  const unit = active();
  if (!heroTurn() || busy() || !G.undoSnap || unit.acted) return;
  Object.assign(unit, G.undoSnap);
  G.undoSnap = null;
  sfx.select();
}

canvas.addEventListener('pointermove', e => {
  const { x, y } = toGame(e);
  G.hoverTile = tileAt(x, y);
  G.hoverCard = CAMPAIGN_CARDS.findIndex(r => inRect(r, x, y));
});
canvas.addEventListener('pointerdown', e => {
  const { x, y } = toGame(e);
  if (G.screen === 'campaign') {
    const di = DIFF_RECTS.findIndex(r => inRect(r, x, y));
    if (di >= 0) { G.diffIdx = di; sfx.select(); return; }
    const ci = CAMPAIGN_CARDS.findIndex(r => inRect(r, x, y));
    if (ci >= 0) startBattle(ci);
    return;
  }
  if (inRect(BTN.pause, x, y)) { G.paused = !G.paused; return; }
  if (inRect(BTN.mute, x, y)) { setMuted(!isMuted()); return; }
  if (G.paused) return;
  if (G.state.phase !== 'battle') {
    if (inRect(END_BTNS.next, x, y))
      (G.state.phase === 'victory' && G.state.mapIdx < 2) ? startBattle(G.state.mapIdx + 1)
                                                           : (G.screen = 'campaign');
    else if (inRect(END_BTNS.replay, x, y)) startBattle(G.state.mapIdx);
    else if (inRect(END_BTNS.menu, x, y)) G.screen = 'campaign';
    return;
  }
  if (!heroTurn() || busy()) return;
  if (inRect(BTN.ability, x, y)) { toggleAbility(); return; }
  if (inRect(BTN.endTurn, x, y)) { endCurrentTurn(); return; }
  if (inRect(BTN.undo, x, y)) { undoMove(); return; }
  const tile = tileAt(x, y);
  if (tile) { G.cursor = tile; heroClickTile(tile); }
});
function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * 1280,
           y: (e.clientY - rect.top) / rect.height * 480 };
}

addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (G.screen === 'campaign') {
    if (['1', '2', '3'].includes(k)) G.diffIdx = Number(k) - 1;
    if (k === 'a') startBattle(0);
    if (k === 's') startBattle(1);
    if (k === 'd') startBattle(2);
    return;
  }
  if (k === 'p' || k === 'escape') { G.paused = !G.paused; return; }
  if (G.paused) return;
  if (k === 'r') { startBattle(G.state.mapIdx); return; }
  if (G.state.phase !== 'battle') {
    if (k === 'enter' || k === ' ')
      (G.state.phase === 'victory' && G.state.mapIdx < 2) ? startBattle(G.state.mapIdx + 1)
                                                           : (G.screen = 'campaign');
    return;
  }
  if (!heroTurn() || busy()) return;
  const cursor = G.cursor || { x: active().x, y: active().y };
  if (k === 'arrowleft') cursor.x = Math.max(0, cursor.x - 1);
  else if (k === 'arrowright') cursor.x = Math.min(COLS - 1, cursor.x + 1);
  else if (k === 'arrowup') cursor.y = Math.max(0, cursor.y - 1);
  else if (k === 'arrowdown') cursor.y = Math.min(ROWS - 1, cursor.y + 1);
  else if (k === 'enter' || k === ' ') { heroClickTile(cursor); e.preventDefault(); }
  else if (k === 'q') toggleAbility();
  else if (k === 'e') endCurrentTurn();
  else if (k === 'u') undoMove();
  else if (k === 'tab') {
    e.preventDefault();
    const targets = living(G.state, 'enemy').filter(t => canTarget(G.state, active(), t, G.mode));
    if (targets.length) {
      const idx = targets.findIndex(t => t.x === cursor.x && t.y === cursor.y);
      const next = targets[(idx + 1) % targets.length];
      G.cursor = { x: next.x, y: next.y };
    }
    return;
  } else return;
  G.cursor = cursor;
  G.hoverTile = cursor;
});

// ------------------------------------------------------------------ view ----
function buildView() {
  const state = G.state, unit = active();
  const view = { state, active: unit, mode: G.mode, time: G.time, muted: isMuted(),
                 floaters: G.floaters, explosions: G.explosions, projectiles: G.projectiles,
                 offsets: G.offsets, hoverTile: G.hoverTile, cursor: G.cursor, banner: G.banner,
                 activeId: unit?.id, callouts: G.callouts, canUndo: !!G.undoSnap && !unit?.acted };
  if (state.phase === 'battle') {
    // Enemy-intent telegraphs, recomputed only when the board actually changes.
    const sig = state.round + '|' + state.units.map(u =>
      `${u.id}:${u.x},${u.y},${u.hp},${u.marked},${u.pinned},${u.cursed}`).join('|');
    if (!G.intentCache || G.intentCache.sig !== sig) {
      G.intentCache = { sig, intents: living(state, 'enemy')
        .filter(u => u.id !== unit?.id)
        .map(u => forecastIntent(state, u)).filter(Boolean) };
    }
    view.intents = G.intentCache.intents;
  }
  if (state.phase === 'battle' && unit && unit.side === 'hero' && !busy()) {
    if (unit.moveLeft > 0 && G.mode === 'attack') {
      view.moveTiles = reachableTiles(state, unit);
      if (G.shotPath) view.pathTiles = G.shotPath;
      else if (G.hoverTile && !unitAt(state, G.hoverTile.x, G.hoverTile.y)) {
        const node = view.moveTiles.get(key(G.hoverTile.x, G.hoverTile.y));
        if (node && node.cost > 0) view.pathTiles = pathTo(view.moveTiles, G.hoverTile.x, G.hoverTile.y);
      }
    }
    if (!unit.acted) view.rangeTiles = rangeTiles(unit.x, unit.y, modeRange(unit, G.mode));
    const hoverUnit = G.shotPreviewTarget ||
      (G.hoverTile ? unitAt(state, G.hoverTile.x, G.hoverTile.y) : null);
    if (hoverUnit && !unit.acted && canTarget(state, unit, hoverUnit, G.mode)) {
      view.preview = { p: preview(state, unit, hoverUnit, G.mode), target: hoverUnit };
      view.aimFrom = unit; view.aimTo = hoverUnit;
    }
  }
  return view;
}

function draw() {
  ctx.setTransform(canvas.width / 1280, 0, 0, canvas.height / 480, 0, 0);
  drawBackdrop(ctx, G.time);
  if (G.screen === 'campaign') { drawCampaign(ctx, G); return; }
  const view = buildView();
  drawTopBar(ctx, view);
  drawOmenBossStrip(ctx, view);
  drawBoard(ctx, view);
  drawLegend(ctx);
  if (G.state.phase === 'battle') drawSidePanel(ctx, view);
  drawPreviewChip(ctx, view);
  drawBanner(ctx, G.banner);
  if (G.state.phase !== 'battle') drawEndScreen(ctx, view);
  if (G.paused) drawPause(ctx);
}

// ------------------------------------------------------------------- loop ---
let last = performance.now();
function frame(now) {
  const dt = SHOT ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.paused && dt > 0) {
    G.time += dt;
    if (G.jobs.length) {
      const job = G.jobs[0];
      job.update(dt);
      if (job.finished) { G.jobs.shift(); job.done?.(); }
    } else if (G.screen === 'battle' && G.state?.phase === 'battle' &&
               active()?.side === 'enemy') {
      G.enemyTimer -= dt;
      if (G.enemyTimer <= 0) runEnemyTurn();
    }
    for (const f of G.floaters) f.t += dt;
    G.floaters = G.floaters.filter(f => f.t < 1.15);
    for (const ex of G.explosions) ex.t += dt * 1.6;
    G.explosions = G.explosions.filter(ex => ex.t < 1);
    if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
    if (G.state) for (const u of G.state.units) if (u.flash > 0) u.flash -= dt;
  }
  draw();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------- screenshot states --
// Deterministic staged battles for the entry screenshots (?shot=cover|combo|
// campaign|victory). Positions/statuses are set on real battle state, so every
// number on screen comes from the same preview maths the player uses.
function stageShot(name) {
  G.time = 1.0;
  if (name === 'campaign') { G.screen = 'campaign'; G.hoverCard = 2; return; }
  startBattle(name === 'combo' ? 2 : 0); // combo stages the boss map
  const s = G.state;
  const byCls = (cls, n = 0) => s.units.filter(u => u.cls === cls)[n];
  const place = (u, x, y, hp) => { u.x = x; u.y = y; if (hp) u.hp = hp; };
  const setActive = u => { s.turnIdx = s.queue.indexOf(u.id); };

  if (name === 'cover') {
    const archer = byCls('archer'), knight = byCls('knight');
    const mage = byCls('mage'), healer = byCls('healer'), brute = byCls('brute');
    place(archer, 1, 2);                 // on the hill: +1 dmg, +10 hit
    place(knight, 6, 2, 21);             // on the bridge, flanking the brute
    place(mage, 2, 4); place(healer, 0, 3, 15);
    place(brute, 5, 2, 22); brute.marked = 2;
    place(byCls('raider', 0), 8, 1); place(byCls('raider', 1), 8, 4, 12);
    place(byCls('slinger'), 10, 0); place(byCls('hexer'), 10, 5);
    place(byCls('lancer'), 9, 3, 16);
    s.round = 2; // ASH RAIN omen: ranged -10 hit, shown in the preview chip
    s.log = ['→ Intent: the night host converges on Kael!', 'Lyra marks the Brute: allies +4 dmg!'];
    setActive(archer);
    archer.moveLeft = CLASSES.archer.move; archer.acted = false; archer.cd = 0;
    G.shotPreviewTarget = brute;
    G.hoverTile = { x: brute.x, y: brute.y };
    G.cursor = null;
    const reach = reachableTiles(s, archer);
    G.shotPath = pathTo(reach, 2, 3);
    G.callouts = [
      { text: 'MOVE', color: '#60a5fa', x: 147, y: 119, tile: { x: 1, y: 1 } },
      { text: 'ATTACK RANGE', color: '#f87171', x: 424, y: 119, tile: { x: 4, y: 1 } },
    ];
  } else if (name === 'combo') {
    // Boss map: Ember Nova on the phase-2 Throne Guardian, MARKED + PINNED.
    const mage = byCls('mage'), knight = byCls('knight'), guardian = byCls('guardian');
    place(mage, 6, 2); place(knight, 6, 4, 19);
    place(byCls('archer'), 2, 2); place(byCls('healer'), 5, 5);
    place(guardian, 9, 2, 21); guardian.marked = 2; guardian.pinned = 2; // 21/42 = phase 2
    place(byCls('raider', 0), 8, 3, 9); place(byCls('lancer'), 8, 1, 11);
    place(byCls('brute'), 8, 4); place(byCls('raider', 1), 9, 5);
    place(byCls('slinger'), 10, 0);
    place(byCls('hexer', 0), 10, 3, 10); place(byCls('hexer', 1), 10, 5);
    s.round = 3; // EMBER WIND omen
    s.log = ['Guardian: PHASE 2 — ENRAGED +3 DMG!', 'Mira unleashes Ember Nova!'];
    setActive(mage);
    mage.acted = true; mage.cd = CLASSES.mage.ability.cd; mage.moveLeft = 2;
    G.cursor = null; G.hoverTile = null;
    G.explosions = [{ x: 9, y: 2, t: 0.09 }]; // small enough that the Guardian shows through
    const fc = (x, y) => tileCenter(x, y);
    G.floaters = [
      { x: fc(9, 2).x, y: fc(9, 2).y - 30, text: '-9', color: '#dc2626', size: 36, t: 0.15 },
      { x: fc(8, 3).x + 36, y: fc(8, 3).y - 24, text: '-5', color: '#dc2626', size: 30, t: 0.2 },
      { x: fc(8, 1).x + 36, y: fc(8, 1).y - 24, text: '-5', color: '#dc2626', size: 30, t: 0.25 },
    ];
    G.banner = { text: 'EMBER NOVA!', sub: 'MARKED + PINNED = +4 DMG combo',
                 color: 'rgba(154,52,18,0.95)', t: 0, dur: 99 };
  } else if (name === 'victory') {
    place(byCls('knight'), 2, 2, 19); place(byCls('archer'), 1, 2);
    place(byCls('mage'), 2, 4, 12); place(byCls('healer'), 0, 3);
    for (const u of living(s, 'enemy')) u.hp = 0;
    s.round = 5; s.stats.damage = 96;
    checkEnd(s);
    setActive(byCls('knight'));
    G.cursor = null;
  }
}
if (SHOT) stageShot(SHOT);
requestAnimationFrame(frame);
