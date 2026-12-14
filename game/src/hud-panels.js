// hud-panels.js — everything around the board, kept BIG and sparse: logo + objective
// banner, the initiative turn-order strip (portrait, name, HP, active highlighted),
// the active hero card with ability button + cooldown pips, the floating damage
// preview chip, terrain legend, battle log, and phase banners. No walls of tiny text.

import { BOARD, tileCenter, rr, label, drawUnitFigure } from './board-painter.js';
import { CLASSES, living } from './units.js';
import { explainMods } from './combat.js';

export const PANEL = { x: 942, y: 96, w: 324, h: 360 };
export const BTN = {
  ability: { x: 954, y: 252, w: 300, h: 74 },
  endTurn: { x: 954, y: 336, w: 196, h: 52 },
  undo:    { x: 1158, y: 336, w: 96, h: 52 },
  pause:   { x: 1172, y: 14, w: 42, h: 42 },
  mute:    { x: 1222, y: 14, w: 42, h: 42 },
};
export const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function pill(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke(); }
}

/** Top bar: SUNSPEAR logo, objective, turn-order strip, round + icon buttons. */
export function drawTopBar(ctx, view) {
  const { state, active } = view;
  ctx.fillStyle = '#fff7d6'; ctx.fillRect(0, 0, 1280, 88);
  ctx.fillStyle = '#f59e0b'; ctx.fillRect(0, 86, 1280, 4);
  label(ctx, 'SUNSPEAR', 16, 24, 32, '#b45309', 'left', 900);
  const left = living(state, 'enemy').length;
  pill(ctx, 14, 44, 262, 36, '#dc2626', '#7f1d1d');
  label(ctx, left === 0 ? 'ALL RAIDERS DEFEATED!' :
        `DEFEAT ALL ${left} RAIDER${left === 1 ? '' : 'S'}`, 145, 63, 18, '#ffffff');

  // initiative strip: current unit first, then who acts next
  const order = state.queue.slice(state.turnIdx).concat(state.queue.slice(0, state.turnIdx));
  const chipW = Math.min(74, 700 / Math.max(1, order.length));
  order.forEach((id, i) => {
    const u = state.units.find(v => v.id === id);
    if (!u) return;
    const x = 288 + i * (chipW + 4), y = 18, w = chipW, h = 62;
    const isActive = active && u.id === active.id;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = u.hp <= 0 ? '#d6d3d1' : isActive ? '#fde047'
      : u.side === 'hero' ? '#dbeafe' : '#fee2e2';
    ctx.fill();
    ctx.lineWidth = isActive ? 4 : 2;
    ctx.strokeStyle = isActive ? '#b45309' : u.side === 'hero' ? '#2563eb' : '#dc2626';
    ctx.stroke();
    drawUnitFigure(ctx, u.cls, x + w / 2, y + 37, 12.5, 0);
    label(ctx, u.name.split(' ')[0], x + w / 2, y + 47, 12.5, '#292524');
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x + 5, y + h - 8, w - 10, 5);
    ctx.fillStyle = u.side === 'hero' ? '#22c55e' : '#ef4444';
    ctx.fillRect(x + 5, y + h - 8, (w - 10) * Math.max(0, u.hp / u.maxHp), 5);
    if (u.hp <= 0) label(ctx, '✕', x + w / 2, y + 26, 30, '#57534e');
    if (isActive) {
      pill(ctx, x + w / 2 - 42, 0, 84, 20, u.side === 'hero' ? '#16a34a' : '#dc2626', '#ffffff');
      label(ctx, u.side === 'hero' ? 'YOUR TURN' : 'ENEMY TURN', x + w / 2, 11, 12, '#ffffff');
    }
  });

  label(ctx, `ROUND ${state.round}`, 1096, 26, 19, '#92400e', 'center', 900);
  label(ctx, state.diff.name, 1096, 52, 15, '#78716c');
  for (const [rect, glyph] of [[BTN.pause, '❚❚'], [BTN.mute, view.muted ? '✕♪' : '♪']]) {
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#d97706'; ctx.stroke();
    label(ctx, glyph, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 19, '#92400e');
  }
}

/** Right panel: active unit card, ability + cooldown pips, end turn, log. */
export function drawSidePanel(ctx, view) {
  const { state, active, mode } = view;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.fillStyle = '#fffbeb'; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#d97706'; ctx.stroke();
  if (!active) return;
  const c = CLASSES[active.cls];

  // portrait + identity
  rr(ctx, 954, 108, 92, 96, 12);
  ctx.fillStyle = active.side === 'hero' ? '#dbeafe' : '#fee2e2'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = active.side === 'hero' ? '#2563eb' : '#dc2626'; ctx.stroke();
  drawUnitFigure(ctx, active.cls, 1000, 196, 30, active.flash);
  label(ctx, active.name, 1058, 122, 27, '#292524', 'left', 900);
  label(ctx, c.title + (active.side === 'enemy' ? ' · raider' : ' · hero'), 1058, 148, 16, '#78716c', 'left', 700);
  // HP bar with numbers
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(1058, 162, 196, 20);
  ctx.fillStyle = active.side === 'hero' ? '#22c55e' : '#ef4444';
  ctx.fillRect(1060, 164, 192 * Math.max(0, active.hp / active.maxHp), 16);
  label(ctx, `${active.hp} / ${active.maxHp} HP`, 1156, 173, 16, '#ffffff');
  // stat chips: move / damage / range
  const chips = [
    [`MOVE ${active.moveLeft}/${c.move}`, '#2563eb'],
    [c.heal ? `HEAL ${c.heal}` : `DMG ${c.dmg}`, '#dc2626'],
    [`RANGE ${c.range[0]}${c.range[1] > c.range[0] ? '–' + c.range[1] : ''}`, '#7c3aed'],
  ];
  chips.forEach(([text, color], i) => {
    const x = 954 + i * 102;
    pill(ctx, x, 212, 98, 30, color, '#ffffff');
    label(ctx, text, x + 49, 228, 14.5, '#ffffff');
  });

  // ability button with cooldown pips
  const ab = BTN.ability, ready = active.cd === 0 && c.ability.cd > 0;
  const armed = mode === 'ability';
  rr(ctx, ab.x, ab.y, ab.w, ab.h, 14);
  ctx.fillStyle = armed ? '#facc15' : ready ? '#ffedd5' : '#e7e5e4'; ctx.fill();
  ctx.lineWidth = armed ? 5 : 3; ctx.strokeStyle = armed ? '#b45309' : '#ea580c'; ctx.stroke();
  label(ctx, `★ ${c.ability.name}`, ab.x + 14, ab.y + 22, 21, '#7c2d12', 'left', 900);
  if (c.ability.cd > 0) {
    for (let i = 0; i < c.ability.cd; i++) {
      ctx.beginPath(); ctx.arc(ab.x + ab.w - 20 - i * 24, ab.y + 22, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < c.ability.cd - active.cd ? '#f97316' : '#d6d3d1'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#7c2d12'; ctx.stroke();
    }
    label(ctx, ready ? 'READY · Q' : `cooldown ${active.cd}`, ab.x + ab.w - 14, ab.y + 58, 13, '#9a3412', 'right', 700);
  }
  ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#57534e';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  wrapText(ctx, c.ability.text, ab.x + 14, ab.y + 50, 185, 17);

  // end turn + undo
  rr(ctx, BTN.endTurn.x, BTN.endTurn.y, BTN.endTurn.w, BTN.endTurn.h, 14);
  ctx.fillStyle = active.side === 'hero' ? '#16a34a' : '#a8a29e'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#14532d'; ctx.stroke();
  label(ctx, 'END TURN ▸  E', BTN.endTurn.x + BTN.endTurn.w / 2, BTN.endTurn.y + 27, 20, '#ffffff');
  rr(ctx, BTN.undo.x, BTN.undo.y, BTN.undo.w, BTN.undo.h, 14);
  ctx.fillStyle = view.canUndo ? '#ffffff' : '#e7e5e4'; ctx.fill();
  ctx.strokeStyle = '#78716c'; ctx.stroke();
  label(ctx, '↩ UNDO', BTN.undo.x + BTN.undo.w / 2, BTN.undo.y + 27, 16, '#44403c');

  // last log lines, readable size
  label(ctx, 'BATTLE LOG', 954, 404, 13, '#b45309', 'left', 900);
  state.log.slice(-2).forEach((entry, i) => {
    ctx.font = '600 14px system-ui, sans-serif'; ctx.fillStyle = '#44403c';
    ctx.textAlign = 'left';
    ctx.fillText(entry.length > 44 ? entry.slice(0, 43) + '…' : entry, 954, 424 + i * 19);
  });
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

/** Floating exact preview chip anchored near the target tile. */
export function drawPreviewChip(ctx, view) {
  if (!view.preview) return;
  const { p, target } = view.preview;
  const c = tileCenter(target.x, target.y);
  const w = 372, h = 76;
  const x = Math.max(20, Math.min(1280 - w - 20, c.x - w / 2));
  const y = c.y > 300 ? c.y - h - 64 : c.y + 46;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = p.kind === 'heal' ? '#16a34a' : '#dc2626'; ctx.stroke();
  const head = p.kind === 'heal'
    ? `HEAL ${p.dmg}  ·  ${target.name}`
    : `${p.dmg} DMG  •  ${p.hit}% HIT${p.lethal ? '  LETHAL!' : ''}`;
  label(ctx, head, x + w / 2, y + 25, 26, p.kind === 'heal' ? '#15803d' : '#b91c1c', 'center', 900);
  const mods = explainMods(p) || 'no modifiers — clean shot';
  ctx.font = '700 15.5px system-ui, sans-serif';
  const fit = Math.min(15.5, 15.5 * (w - 24) / Math.max(1, ctx.measureText(mods).width));
  label(ctx, mods, x + w / 2, y + 55, fit, '#57534e', 'center', 700);
}

/** One-line terrain legend under the board. */
export function drawLegend(ctx) {
  const items = [
    ['#4ade80', 'forest = cover -20 hit'],
    ['#fbbf24', 'hill = +1 dmg, +10 hit'],
    ['#38bdf8', 'river = slow, -15 hit'],
    ['#a8a29e', 'wall blocks shots'],
    ['#2563eb', 'blue = MOVE'],
    ['#dc2626', 'red corners = ATTACK RANGE'],
  ];
  let x = 16;
  ctx.font = '700 13.5px system-ui, sans-serif'; ctx.textBaseline = 'middle';
  for (const [color, text] of items) {
    ctx.fillStyle = color; ctx.fillRect(x, 460, 15, 15);
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5; ctx.strokeRect(x, 460, 15, 15);
    ctx.fillStyle = '#44403c'; ctx.textAlign = 'left';
    ctx.fillText(text, x + 20, 468);
    x += ctx.measureText(text).width + 44;
  }
}

/** Big centre banner (ENEMY PHASE / SUNBURST! / combo callouts). */
export function drawBanner(ctx, banner) {
  if (!banner) return;
  const cx = BOARD.x + (11 * BOARD.tileW) / 2;
  ctx.font = '900 46px system-ui, sans-serif';
  const w = ctx.measureText(banner.text).width + 64;
  rr(ctx, cx - w / 2, 108, w, banner.sub ? 92 : 66, 20);
  ctx.fillStyle = banner.color || 'rgba(185,28,28,0.92)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  label(ctx, banner.text, cx, banner.sub ? 138 : 142, 46, '#ffffff', 'center', 900);
  if (banner.sub) label(ctx, banner.sub, cx, 176, 21, '#fef9c3', 'center', 800);
}
