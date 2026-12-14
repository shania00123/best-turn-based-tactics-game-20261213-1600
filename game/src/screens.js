// screens.js — full-screen moments: the bright campaign map select (three map cards
// with real terrain thumbnails, hero roster, difficulty picker), VICTORY / DEFEAT
// over the still-visible board, pause and help overlays.

import { MAPS, COLS, ROWS } from './maps.js';
import { CLASSES } from './units.js';
import { rr, label, drawUnitFigure } from './board-painter.js';
import { DIFFICULTIES } from './battle-engine.js';

export const CAMPAIGN_CARDS = MAPS.map((_, i) => ({ x: 56 + i * 404, y: 150, w: 368, h: 212 }));
export const DIFF_RECTS = DIFFICULTIES.map((_, i) => ({ x: 430 + i * 150, y: 392, w: 138, h: 40 }));
export const END_BTNS = {
  next:   { x: 410, y: 330, w: 230, h: 56 },
  replay: { x: 655, y: 330, w: 230, h: 56 },
  menu:   { x: 900, y: 330, w: 160, h: 56 },
};

const TILE_COLORS = { '.': '#a3e635', 'F': '#16a34a', 'H': '#f59e0b', '~': '#38bdf8', 'B': '#b45309', '#': '#a8a29e' };

function skyBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  grad.addColorStop(0, '#7dd3fc'); grad.addColorStop(0.55, '#fef9c3'); grad.addColorStop(1, '#fde68a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 480);
  ctx.beginPath(); ctx.arc(1180, 64, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#f59e0b'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [x, y, s] of [[150, 60, 1], [520, 42, 0.8], [880, 74, 1.1]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 52 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34 * s, y + 5, 38 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Campaign select: title, three map cards, hero roster, difficulty, controls. */
export function drawCampaign(ctx, view) {
  skyBackground(ctx);
  label(ctx, 'SUNSPEAR', 640, 52, 58, '#b45309', 'center', 900);
  label(ctx, 'Banners of the Glass Ford — a bright turn-based tactics campaign', 640, 94, 21, '#44403c', 'center', 700);
  label(ctx, 'CHOOSE YOUR BATTLEFIELD', 640, 128, 18, '#92400e', 'center', 900);

  MAPS.forEach((map, i) => {
    const r = CAMPAIGN_CARDS[i];
    rr(ctx, r.x, r.y, r.w, r.h, 18);
    ctx.fillStyle = '#fffbeb'; ctx.fill();
    ctx.lineWidth = view.hoverCard === i ? 6 : 3.5;
    ctx.strokeStyle = view.hoverCard === i ? '#16a34a' : '#d97706'; ctx.stroke();
    label(ctx, map.name, r.x + r.w / 2, r.y + 26, 24, '#292524', 'center', 900);
    // terrain thumbnail straight from the real map grid
    const tw = 27, th = 19, ox = r.x + (r.w - COLS * tw) / 2, oy = r.y + 46;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = TILE_COLORS[map.grid[y][x]];
      ctx.fillRect(ox + x * tw, oy + y * th, tw - 1.5, th - 1.5);
    }
    for (const [cls, x, y] of map.heroes) drawUnitFigure(ctx, cls, ox + x * tw + tw / 2, oy + y * th + 16, 8, 0);
    for (const [cls, x, y] of map.enemies) drawUnitFigure(ctx, cls, ox + x * tw + tw / 2, oy + y * th + 16, 8, 0);
    label(ctx, map.blurb, r.x + r.w / 2, r.y + 178, 14.5, '#57534e', 'center', 600);
    label(ctx, `${map.difficulty}   ·   ${map.enemies.length} raiders`, r.x + r.w / 2, r.y + 198, 16, '#b45309', 'center', 800);
  });

  // hero roster strip
  label(ctx, 'YOUR HEROES', 56, 392, 15, '#92400e', 'left', 900);
  ['knight', 'archer', 'mage', 'healer'].forEach((cls, i) => {
    const x = 56 + i * 92;
    drawUnitFigure(ctx, cls, x + 26, 446, 17, 0);
    label(ctx, CLASSES[cls].title, x + 26, 462, 13.5, '#292524', 'center', 800);
  });
  // difficulty picker
  label(ctx, 'DIFFICULTY', 640, 380, 15, '#92400e', 'center', 900);
  DIFFICULTIES.forEach((d, i) => {
    const r = DIFF_RECTS[i];
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = view.diffIdx === i ? '#16a34a' : '#ffffff'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#15803d'; ctx.stroke();
    label(ctx, `${i + 1} · ${d.name}`, r.x + r.w / 2, r.y + 21, 18,
          view.diffIdx === i ? '#ffffff' : '#14532d', 'center', 800);
  });
  label(ctx, 'Click a map or press A/S/D · Q ability · E end turn · U undo · P pause · M mute',
        1264, 462, 15.5, '#57534e', 'right', 600);
}

/** VICTORY / DEFEAT panel over the finished board, with stats and next actions. */
export function drawEndScreen(ctx, view) {
  const { state } = view;
  const won = state.phase === 'victory';
  ctx.fillStyle = won ? 'rgba(254,249,195,0.32)' : 'rgba(69,10,10,0.4)';
  ctx.fillRect(0, 88, 1280, 392);
  rr(ctx, 380, 122, 700, 292, 24);
  ctx.fillStyle = won ? '#fffbeb' : '#fef2f2'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = won ? '#f59e0b' : '#991b1b'; ctx.stroke();
  label(ctx, won ? 'VICTORY!' : 'DEFEAT', 730, 174, 64, won ? '#b45309' : '#991b1b', 'center', 900);
  label(ctx, won
    ? (state.mapIdx < 2 ? `${state.map.name} is free. The banner still flies!`
                         : 'Bannerfall Keep is free — the Glass Ford is yours, captain!')
    : 'The raiders hold the ford… regroup and try another angle.',
    730, 224, 20, '#44403c', 'center', 700);
  const heroesLeft = state.units.filter(u => u.side === 'hero' && u.hp > 0).length;
  const stats = [
    [`${state.round}`, 'rounds'],
    [`${state.stats.kills}`, 'raiders defeated'],
    [`${heroesLeft} / 4`, 'heroes standing'],
    [`${state.diff.name}`, 'difficulty'],
  ];
  stats.forEach(([big, small], i) => {
    const x = 475 + i * 170;
    label(ctx, big, x, 272, 34, '#292524', 'center', 900);
    label(ctx, small, x, 300, 15, '#78716c', 'center', 700);
  });
  const buttons = [
    [END_BTNS.next, won && state.mapIdx < 2 ? 'NEXT MAP ▸' : 'CAMPAIGN MAP', '#16a34a'],
    [END_BTNS.replay, '↻ REPLAY MAP', '#2563eb'],
    [END_BTNS.menu, 'MENU', '#78716c'],
  ];
  for (const [r, text, color] of buttons) {
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    label(ctx, text, r.x + r.w / 2, r.y + 29, 20, '#ffffff', 'center', 900);
  }
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(41,37,36,0.55)'; ctx.fillRect(0, 0, 1280, 480);
  rr(ctx, 440, 150, 400, 180, 20);
  ctx.fillStyle = '#fffbeb'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#d97706'; ctx.stroke();
  label(ctx, '❚❚ PAUSED', 640, 205, 42, '#92400e', 'center', 900);
  label(ctx, 'P / Esc resume · R restart map · M mute', 640, 258, 18, '#57534e', 'center', 700);
  label(ctx, 'Flank +2 · MARK +4 · hill +1 · forest cover −20 hit', 640, 292, 16, '#78716c', 'center', 600);
}
