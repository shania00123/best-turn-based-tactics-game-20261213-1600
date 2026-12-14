// hud-panels.js — everything around the board in NIGHTFALL TACTICS, obsidian and
// gold: title + objective banner, the initiative turn-order strip (portrait, name,
// HP, active glowing), the active hero card with ability button + cooldown pips,
// the floating damage preview chip, terrain legend, battle log, phase banners.

import { BOARD, tileCenter, rr, label, drawUnitFigure } from './board-painter.js';
import { CLASSES, living, bossPhase } from './units.js';
import { omenForRound } from './maps.js';
import { explainMods } from './combat.js';

export const PANEL = { x: 1020, y: 79, w: 250, h: 379 }; // slim: the board gets the width
export const BTN = {
  ability: { x: 1032, y: 212, w: 226, h: 84 },
  endTurn: { x: 1032, y: 306, w: 146, h: 50 },
  undo:    { x: 1186, y: 306, w: 72, h: 50 },
  pause:   { x: 1172, y: 10, w: 42, h: 42 },
  mute:    { x: 1222, y: 10, w: 42, h: 42 },
};
export const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

const GOLD = '#e8b34b', PARCH = '#f3ead2', MUTED = '#a79f8d';

function pill(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = 2.5; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function panelBox(ctx, x, y, w, h, r = 14) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#161d30'); g.addColorStop(1, '#0b101f');
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#8a6d2f'; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, Math.max(4, r - 4));
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(232,179,75,0.35)'; ctx.stroke();
}

/** Night backdrop behind the whole battle screen: gradient, stars, moon, vignette. */
export function drawBackdrop(ctx, time = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#0d1428'); g.addColorStop(0.5, '#0a0f1e'); g.addColorStop(1, '#060912');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 480);
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173 + 41) % 1280, sy = (i * 97 + 13) % 200;
    ctx.fillStyle = `rgba(220,235,255,${0.25 + 0.45 * Math.abs(Math.sin(time * 0.8 + i))})`;
    ctx.fillRect(sx, sy, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  // moon top-right with halo
  ctx.beginPath(); ctx.arc(1246, 34, 46, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(226,240,255,0.10)'; ctx.fill();
  ctx.beginPath(); ctx.arc(1246, 34, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#e8eef7'; ctx.fill();
  ctx.beginPath(); ctx.arc(1256, 28, 19, 0, Math.PI * 2);
  ctx.fillStyle = '#0d1428'; ctx.fill();
  const v = ctx.createRadialGradient(640, 240, 320, 640, 240, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 1280, 480);
}

/** Top bar: NIGHTFALL title, objective, turn-order strip, round + icon buttons. */
export function drawTopBar(ctx, view) {
  const { state, active } = view;
  ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(0, 0, 1280, 76);
  ctx.fillStyle = '#8a6d2f'; ctx.fillRect(0, 74, 1280, 2);
  ctx.font = '900 25px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(2,6,16,0.9)';
  ctx.strokeText('NIGHTFALL', 16, 20);
  const tg = ctx.createLinearGradient(16, 8, 16, 38);
  tg.addColorStop(0, '#f7dc9a'); tg.addColorStop(1, '#c9922e');
  ctx.fillStyle = tg; ctx.fillText('NIGHTFALL', 16, 20);
  label(ctx, 'TACTICS', 176, 21, 13.5, MUTED, 'left', 800);
  const left = living(state, 'enemy').length;
  pill(ctx, 14, 38, 262, 32, 'rgba(127,29,29,0.92)', GOLD);
  const bossAlive = living(state, 'enemy').some(u => CLASSES[u.cls].boss);
  label(ctx, left === 0 ? 'THE NIGHT HOST IS BROKEN!' :
        bossAlive ? '☠ SLAY THE THRONE GUARDIAN' :
        `DEFEAT ALL ${left} OF THE NIGHT HOST`, 145, 55, 15, '#ffe9e9');

  const order = state.queue.slice(state.turnIdx).concat(state.queue.slice(0, state.turnIdx));
  const chipW = Math.min(74, 700 / Math.max(1, order.length));
  order.forEach((id, i) => {
    const u = state.units.find(v => v.id === id);
    if (!u) return;
    const x = 288 + i * (chipW + 4), y = 11, w = chipW, h = 57;
    const isActive = active && u.id === active.id;
    if (isActive) {
      rr(ctx, x - 4, y - 4, w + 8, h + 8, 13);
      ctx.fillStyle = 'rgba(232,179,75,0.28)'; ctx.fill();
    }
    rr(ctx, x, y, w, h, 10);
    const cg = ctx.createLinearGradient(x, y, x, y + h);
    if (u.hp <= 0) { cg.addColorStop(0, '#23262e'); cg.addColorStop(1, '#14161c'); }
    else if (isActive) { cg.addColorStop(0, '#3a2f14'); cg.addColorStop(1, '#241c0a'); }
    else if (u.side === 'hero') { cg.addColorStop(0, '#16263f'); cg.addColorStop(1, '#0e1a2c'); }
    else { cg.addColorStop(0, '#33161c'); cg.addColorStop(1, '#200d12'); }
    ctx.fillStyle = cg; ctx.fill();
    ctx.lineWidth = isActive ? 3.5 : 2;
    ctx.strokeStyle = isActive ? GOLD : u.side === 'hero' ? '#3b82f6' : '#b91c1c';
    ctx.stroke();
    drawUnitFigure(ctx, u.cls, x + w / 2, y + 35, 11.5, 0);
    const SHORT = { brute: 'Brute', raider: 'Raider', hexer: 'Hexer', slinger: 'Slinger', lancer: 'Lancer', guardian: 'Guardian' };
    label(ctx, u.side === 'hero' ? u.name : SHORT[u.cls], x + w / 2, y + 45, 12, PARCH);
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x + 5, y + h - 8, w - 10, 5);
    ctx.fillStyle = u.side === 'hero' ? '#4ade80' : '#f87171';
    ctx.fillRect(x + 5, y + h - 8, (w - 10) * Math.max(0, u.hp / u.maxHp), 5);
    if (u.hp <= 0) label(ctx, '✕', x + w / 2, y + 26, 30, '#8a8f9c');
    if (isActive) {
      pill(ctx, x + w / 2 - 42, 0, 84, 18, u.side === 'hero' ? '#14532d' : '#7f1d1d', GOLD);
      label(ctx, u.side === 'hero' ? 'YOUR TURN' : 'ENEMY TURN', x + w / 2, 10, 11, '#ffffff');
    }
  });

  label(ctx, `ROUND ${state.round}`, 1096, 22, 19, GOLD, 'center', 900);
  label(ctx, state.diff.name, 1096, 48, 14, MUTED);
  for (const [rect, glyph] of [[BTN.pause, '❚❚'], [BTN.mute, view.muted ? '✕♪' : '♪']]) {
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fillStyle = 'rgba(13,20,40,0.9)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#8a6d2f'; ctx.stroke();
    label(ctx, glyph, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 18, GOLD);
  }
}

/** Strip between top bar and board: the round's weather omen (rules-changing,
 *  rotates each round) and, on the boss map, the Guardian's phase HP bar. */
export function drawOmenBossStrip(ctx, view) {
  const { state } = view;
  const omen = omenForRound(state.round);
  const boss = living(state, 'enemy').find(u => CLASSES[u.cls].boss);
  const y = 79, h = 20, boardW = 11 * BOARD.tileW;
  const omenW = boss ? 472 : boardW;
  pill(ctx, BOARD.x, y, omenW, h, 'rgba(16,24,48,0.95)', '#7dd3c8');
  label(ctx, boss
    ? `${omen.icon} OMEN · ${omen.name} — ${omen.text}`
    : `${omen.icon} OMEN — ${omen.name}: ${omen.text} · shifts every round`,
    BOARD.x + omenW / 2, y + h / 2 + 1, boss ? 12.5 : 14, '#c9f2ec');
  if (!boss) return;
  const bx = BOARD.x + omenW + 8, bw = boardW - omenW - 8;
  const phase = bossPhase(boss);
  pill(ctx, bx, y, bw, h, phase === 2 ? 'rgba(127,29,29,0.97)' : 'rgba(58,16,40,0.97)', GOLD);
  label(ctx, `☠ THRONE GUARDIAN — PHASE ${phase}${phase === 2 ? ' · ENRAGED +3 DMG' : ''}`,
        bx + 12, y + h / 2 + 1, 12, '#ffe9e9', 'left', 900);
  const barX = bx + bw - 158, barW = 104;
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(barX, y + 5, barW, 9);
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#b91c1c'); grad.addColorStop(1, '#f97316');
  ctx.fillStyle = grad;
  ctx.fillRect(barX, y + 5, barW * Math.max(0, boss.hp / boss.maxHp), 9);
  ctx.fillStyle = '#e8b34b'; ctx.fillRect(barX + barW / 2 - 1, y + 3, 2, 13); // phase-2 tick
  label(ctx, `${boss.hp}/${boss.maxHp}`, bx + bw - 26, y + h / 2 + 1, 12.5, '#ffffff', 'center', 900);
}

/** Right panel (slim): active unit card, ability + cooldown pips, end turn,
 *  the INCOMING intent total (kept off the board), and one log line. */
export function drawSidePanel(ctx, view) {
  const { state, active, mode } = view;
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  if (!active) return;
  const c = CLASSES[active.cls];
  const ix = PANEL.x + 12, iw = PANEL.w - 24; // inner column

  rr(ctx, ix, 91, 74, 80, 12);
  const pg = ctx.createLinearGradient(ix, 91, ix, 171);
  if (active.side === 'hero') { pg.addColorStop(0, '#1c3355'); pg.addColorStop(1, '#0d1a2e'); }
  else { pg.addColorStop(0, '#3d1820'); pg.addColorStop(1, '#200d12'); }
  ctx.fillStyle = pg; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = active.side === 'hero' ? '#3b82f6' : '#b91c1c'; ctx.stroke();
  ctx.beginPath(); ctx.arc(ix + 37, 122, 26, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(226,240,255,0.13)'; ctx.fill(); // moon behind portrait
  drawUnitFigure(ctx, active.cls, ix + 37, 167, 25, active.flash);
  label(ctx, active.name, ix + 84, 104, 24, PARCH, 'left', 900);
  const title = c.title + (active.side === 'enemy' ? ' · night host' : ' · hero');
  ctx.font = '700 13.5px system-ui, sans-serif';
  const titleFit = Math.min(13.5, 13.5 * (iw - 84) / Math.max(1, ctx.measureText(title).width));
  label(ctx, title, ix + 84, 128, titleFit, MUTED, 'left', 700);
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(ix + 84, 140, iw - 84, 20);
  const hg = ctx.createLinearGradient(ix + 84, 0, ix + iw, 0);
  if (active.side === 'hero') { hg.addColorStop(0, '#16a34a'); hg.addColorStop(1, '#4ade80'); }
  else { hg.addColorStop(0, '#b91c1c'); hg.addColorStop(1, '#f87171'); }
  ctx.fillStyle = hg;
  ctx.fillRect(ix + 86, 142, (iw - 88) * Math.max(0, active.hp / active.maxHp), 16);
  ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 1.5; ctx.strokeRect(ix + 84, 140, iw - 84, 20);
  label(ctx, `${active.hp} / ${active.maxHp} HP`, ix + 84 + (iw - 84) / 2, 151, 15, '#ffffff');
  const chips = [
    [`MOVE ${active.moveLeft}/${c.move}`, '#1d4ed8'],
    [c.heal ? `HEAL ${c.heal}` : `DMG ${c.dmg}`, '#b91c1c'],
    [`RANGE ${c.range[0]}${c.range[1] > c.range[0] ? '–' + c.range[1] : ''}`, '#6d28d9'],
  ];
  chips.forEach(([text, color], i) => {
    const w = (iw - 10) / 3, x = ix + i * (w + 5);
    pill(ctx, x, 179, w, 27, color, 'rgba(232,179,75,0.7)');
    label(ctx, text, x + w / 2, 193, 12.5, '#ffffff');
  });

  const ab = BTN.ability, ready = active.cd === 0 && c.ability.cd > 0;
  const armed = mode === 'ability';
  rr(ctx, ab.x, ab.y, ab.w, ab.h, 14);
  const ag = ctx.createLinearGradient(ab.x, ab.y, ab.x, ab.y + ab.h);
  if (armed) { ag.addColorStop(0, '#7c4a12'); ag.addColorStop(1, '#4a2c08'); }
  else if (ready) { ag.addColorStop(0, '#2b1e3a'); ag.addColorStop(1, '#1a1226'); }
  else { ag.addColorStop(0, '#1c1f28'); ag.addColorStop(1, '#12141b'); }
  ctx.fillStyle = ag; ctx.fill();
  ctx.lineWidth = armed ? 4 : 2.5; ctx.strokeStyle = armed ? GOLD : ready ? '#a855f7' : '#3f4452'; ctx.stroke();
  ctx.font = '900 19px system-ui, sans-serif';
  const nameMax = ab.w - 30 - (c.ability.cd > 0 ? c.ability.cd * 22 + 8 : 0);
  const nameFit = Math.min(19, 19 * nameMax / Math.max(1, ctx.measureText(`★ ${c.ability.name}`).width));
  label(ctx, `★ ${c.ability.name}`, ab.x + 12, ab.y + 20, nameFit, ready || armed ? '#f7dc9a' : MUTED, 'left', 900);
  if (c.ability.cd > 0) {
    for (let i = 0; i < c.ability.cd; i++) {
      ctx.beginPath(); ctx.arc(ab.x + ab.w - 18 - i * 22, ab.y + 20, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = i < c.ability.cd - active.cd ? '#f59e0b' : '#2c303c'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#8a6d2f'; ctx.stroke();
    }
    label(ctx, ready ? 'READY · Q' : `cooldown ${active.cd}`, ab.x + ab.w - 12, ab.y + ab.h - 14, 12.5, '#f0c97a', 'right', 700);
  }
  ctx.font = '600 13.5px system-ui, sans-serif'; ctx.fillStyle = '#cfc7ae';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  wrapText(ctx, c.ability.text, ab.x + 12, ab.y + 44, 148, 16);

  rr(ctx, BTN.endTurn.x, BTN.endTurn.y, BTN.endTurn.w, BTN.endTurn.h, 14);
  const eg = ctx.createLinearGradient(0, BTN.endTurn.y, 0, BTN.endTurn.y + BTN.endTurn.h);
  if (active.side === 'hero') { eg.addColorStop(0, '#1e7a3c'); eg.addColorStop(1, '#14532d'); }
  else { eg.addColorStop(0, '#2c303c'); eg.addColorStop(1, '#1c1f28'); }
  ctx.fillStyle = eg; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = GOLD; ctx.stroke();
  label(ctx, 'END TURN ▸ E', BTN.endTurn.x + BTN.endTurn.w / 2, BTN.endTurn.y + 26, 18, '#ffffff');
  rr(ctx, BTN.undo.x, BTN.undo.y, BTN.undo.w, BTN.undo.h, 14);
  ctx.fillStyle = view.canUndo ? '#1c2740' : '#14161c'; ctx.fill();
  ctx.strokeStyle = '#8a6d2f'; ctx.stroke();
  label(ctx, '↩ UNDO', BTN.undo.x + BTN.undo.w / 2, BTN.undo.y + 26, 14.5, view.canUndo ? PARCH : MUTED);

  // INCOMING total: the heaviest telegraphed focus, here instead of on the board
  const incoming = new Map();
  for (const intent of view.intents || []) {
    if (!intent.targetId) continue;
    const cur = incoming.get(intent.targetId) || { name: intent.targetName, total: 0, count: 0 };
    cur.total += intent.dmg; cur.count++;
    incoming.set(intent.targetId, cur);
  }
  const worst = [...incoming.values()].sort((a, b) => b.total - a.total)[0];
  pill(ctx, ix, 366, iw, 32, worst ? 'rgba(127,29,29,0.95)' : 'rgba(20,24,36,0.9)',
       worst ? GOLD : '#3f4452');
  label(ctx, worst ? `⚠ ${worst.name} −${worst.total} incoming (${worst.count} foes)`
                   : 'No foe can strike next turn',
        ix + iw / 2, 383, 14.5, worst ? '#ffffff' : MUTED, 'center', 900);

  label(ctx, 'BATTLE LOG', ix, 414, 12.5, GOLD, 'left', 900);
  const last = state.log[state.log.length - 1];
  if (last) {
    ctx.font = '600 13.5px system-ui, sans-serif'; ctx.fillStyle = '#cfc7ae';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    wrapText(ctx, last, ix, 432, iw, 17); // one entry only — the board does the talking
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let lineText = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(lineText + word).width > maxW && lineText) {
      ctx.fillText(lineText, x, ly); ly += lineH; lineText = '';
    }
    lineText += word + ' ';
  }
  if (lineText) ctx.fillText(lineText.trim(), x, ly);
}

/** Exact preview chip, slim and pinned to the board edge opposite the target
 *  (bottom edge for a top-half target and vice versa) — never over mid-board. */
export function drawPreviewChip(ctx, view) {
  if (!view.preview) return;
  const { p, target } = view.preview;
  const c = tileCenter(target.x, target.y);
  const w = 452, h = 54;
  const boardR = BOARD.x + 11 * BOARD.tileW, boardB = BOARD.y + 6 * BOARD.tileH;
  const x = Math.max(BOARD.x + 6, Math.min(boardR - w - 6, c.x - w / 2));
  const y = target.y <= 2 ? boardB - h - 7 : BOARD.y + 7;
  rr(ctx, x + 3, y + 4, w, h, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  panelBox(ctx, x, y, w, h, 14);
  ctx.lineWidth = 3; ctx.strokeStyle = p.kind === 'heal' ? '#22c55e' : '#ef4444';
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  const head = p.kind === 'heal'
    ? `HEAL ${p.dmg}  ·  ${target.name}`
    : `${p.dmg} DMG  •  ${p.hit}% HIT${p.lethal ? '  LETHAL!' : ''}`;
  label(ctx, head, x + w / 2, y + 18, 23, p.kind === 'heal' ? '#4ade80' : '#fca5a5', 'center', 900);
  const mods = explainMods(p) || 'no modifiers — clean shot';
  ctx.font = '700 14px system-ui, sans-serif';
  const fit = Math.min(14, 14 * (w - 24) / Math.max(1, ctx.measureText(mods).width));
  label(ctx, mods, x + w / 2, y + 41, fit, '#f0c97a', 'center', 700);
}

/** One concise legend line under the board (callouts label MOVE / ATTACK RANGE). */
export function drawLegend(ctx) {
  const items = [
    ['#123a2b', 'forest cover −20 hit'],
    ['#5a4226', 'hill ▲2: +1 dmg, +10 hit'],
    ['#123a5e', 'river −15 hit · ruins cover −15'],
    ['#7f1d1d', '! = foe strikes next turn'],
  ];
  ctx.font = '700 13.5px system-ui, sans-serif'; ctx.textBaseline = 'middle';
  const widths = items.map(([, t]) => ctx.measureText(t).width + 24);
  let x = BOARD.x + (11 * BOARD.tileW - widths.reduce((a, b) => a + b, 0) - 3 * 34) / 2;
  items.forEach(([color, text], i) => {
    ctx.fillStyle = color; ctx.fillRect(x, 462, 15, 15);
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 1.5; ctx.strokeRect(x, 462, 15, 15);
    ctx.fillStyle = '#cfc7ae'; ctx.textAlign = 'left';
    ctx.fillText(text, x + 21, 470);
    x += widths[i] + 34;
  });
}

/** Slim banner strip pinned to the top edge of the board (title + sub on one
 *  line) — the middle of the board stays visible. */
export function drawBanner(ctx, banner) {
  if (!banner) return;
  ctx.font = '900 30px Georgia, serif';
  const titleW = ctx.measureText(banner.text).width;
  ctx.font = '800 16.5px system-ui, sans-serif';
  const subW = banner.sub ? ctx.measureText(banner.sub).width + 26 : 0;
  const w = titleW + subW + 56, h = 50, y = BOARD.y + 7, cx = BOARD.x + 8 + w / 2;
  rr(ctx, cx - w / 2 + 3, y + 4, w, h, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  rr(ctx, cx - w / 2, y, w, h, 16);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, banner.color || 'rgba(127,29,29,0.95)');
  g.addColorStop(1, 'rgba(20,10,18,0.95)');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
  ctx.font = '900 30px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(2,6,16,0.9)';
  const tx = cx - subW / 2;
  ctx.strokeText(banner.text, tx, y + h / 2 + 1);
  ctx.fillStyle = '#f7dc9a'; ctx.fillText(banner.text, tx, y + h / 2 + 1);
  if (banner.sub)
    label(ctx, banner.sub, tx + titleW / 2 + 13, y + h / 2 + 1, 16.5, '#f3ead2', 'left', 800);
}
