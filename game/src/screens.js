// screens.js — full-screen moments of NIGHTFALL TACTICS: the moonlit campaign map
// select (three map cards with real terrain thumbnails under a castle silhouette,
// hero roster, difficulty picker), VICTORY / DEFEAT over the still-visible board,
// pause and help overlays.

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

const TILE_COLORS = { '.': '#1d3329', 'F': '#123a2b', 'H': '#5a4226', '~': '#123a5e',
                      'B': '#454c5e', 'R': '#4b463c', '#': '#232733' };
const GOLD = '#e8b34b', PARCH = '#f3ead2', MUTED = '#a79f8d';

function nightBackground(ctx, time = 0) {
  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  grad.addColorStop(0, '#0d1428'); grad.addColorStop(0.55, '#131a33'); grad.addColorStop(1, '#1a1226');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 480);
  for (let i = 0; i < 110; i++) {
    const sx = (i * 173 + 41) % 1280, sy = (i * 97 + 13) % 300;
    ctx.fillStyle = `rgba(220,235,255,${0.3 + 0.5 * Math.abs(Math.sin(time * 0.8 + i))})`;
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2.6 : 1.5, i % 9 === 0 ? 2.6 : 1.5);
  }
  // full moon + halo
  ctx.beginPath(); ctx.arc(1152, 78, 78, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(226,240,255,0.10)'; ctx.fill();
  ctx.beginPath(); ctx.arc(1152, 78, 44, 0, Math.PI * 2);
  const mg = ctx.createRadialGradient(1138, 62, 6, 1152, 78, 46);
  mg.addColorStop(0, '#ffffff'); mg.addColorStop(1, '#c3d2e6');
  ctx.fillStyle = mg; ctx.fill();
  for (const [mx, my, mr] of [[1136, 66, 7], [1164, 92, 5], [1150, 100, 4]]) {
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(160,180,205,0.5)'; ctx.fill();
  }
  // mountain ridge + castle silhouette with lit windows
  ctx.fillStyle = '#0a0f1e';
  ctx.beginPath(); ctx.moveTo(0, 480);
  for (const [x, y] of [[0, 392], [150, 330], [300, 386], [470, 322], [640, 382],
                        [820, 326], [990, 388], [1140, 336], [1280, 390], [1280, 480]])
    ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#060a16';
  const castle = [[560, 300, 26, 92], [592, 272, 34, 120], [632, 300, 26, 92], [580, 330, 76, 62]];
  for (const [x, y, w, h] of castle) ctx.fillRect(x, y, w, h);
  for (const [x, y] of [[560, 300], [592, 272], [632, 300]]) {
    ctx.beginPath();
    ctx.moveTo(x - 4, y); ctx.lineTo(x + 15, y - 30); ctx.lineTo(x + 34, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fbbf24';
  for (const [x, y] of [[570, 322], [606, 300], [642, 322], [612, 348], [596, 362], [626, 362]])
    ctx.fillRect(x, y, 5, 8);
  // drifting embers
  for (let i = 0; i < 30; i++) {
    const ex = (i * 211 + time * (8 + i % 5)) % 1280;
    const ey = 480 - ((i * 67 + time * (12 + i % 7)) % 480);
    ctx.beginPath(); ctx.arc(ex, ey, 1.5 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(251,146,60,${0.35 + 0.35 * Math.sin(time * 3 + i)})`; ctx.fill();
  }
  const v = ctx.createRadialGradient(640, 230, 300, 640, 240, 840);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 1280, 480);
}

/** Campaign select: title, three map cards, hero roster, difficulty, controls. */
export function drawCampaign(ctx, view) {
  nightBackground(ctx, view.time || 0);
  ctx.font = '900 56px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(2,6,16,0.9)';
  ctx.strokeText('NIGHTFALL TACTICS', 640, 50);
  const tg = ctx.createLinearGradient(0, 22, 0, 80);
  tg.addColorStop(0, '#f7dc9a'); tg.addColorStop(0.55, '#e8b34b'); tg.addColorStop(1, '#9a6d1e');
  ctx.fillStyle = tg; ctx.fillText('NIGHTFALL TACTICS', 640, 50);
  label(ctx, 'Siege of the Ember Throne — a moonlit turn-based tactics campaign', 640, 94, 20, PARCH, 'center', 700);
  label(ctx, '→ enemy intent telegraphed · ☂ omens shift each round · ☠ Throne Guardian boss, phase 2 enrage',
        640, 114, 14.5, '#f0c97a', 'center', 800);
  label(ctx, '—  CHOOSE YOUR BATTLEFIELD  —', 640, 134, 17, GOLD, 'center', 900);

  MAPS.forEach((map, i) => {
    const r = CAMPAIGN_CARDS[i];
    rr(ctx, r.x + 3, r.y + 6, r.w, r.h, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    rr(ctx, r.x, r.y, r.w, r.h, 18);
    const cg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    cg.addColorStop(0, 'rgba(22,29,48,0.96)'); cg.addColorStop(1, 'rgba(11,16,31,0.96)');
    ctx.fillStyle = cg; ctx.fill();
    ctx.lineWidth = view.hoverCard === i ? 4.5 : 2.5;
    ctx.strokeStyle = view.hoverCard === i ? GOLD : '#8a6d2f'; ctx.stroke();
    label(ctx, map.name, r.x + r.w / 2, r.y + 26, 23, PARCH, 'center', 900);
    const tw = 27, th = 19, ox = r.x + (r.w - COLS * tw) / 2, oy = r.y + 46;
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 1.5;
    ctx.strokeRect(ox - 2, oy - 2, COLS * tw + 4, ROWS * th + 4);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = TILE_COLORS[map.grid[y][x]];
      ctx.fillRect(ox + x * tw, oy + y * th, tw - 1.5, th - 1.5);
    }
    for (const [cls, x, y] of map.heroes) drawUnitFigure(ctx, cls, ox + x * tw + tw / 2, oy + y * th + 16, 8, 0);
    for (const [cls, x, y] of map.enemies) drawUnitFigure(ctx, cls, ox + x * tw + tw / 2, oy + y * th + 16, 8, 0);
    label(ctx, map.blurb, r.x + r.w / 2, r.y + 178, 14.5, '#cfc7ae', 'center', 600);
    label(ctx, `${map.difficulty}   ·   ${map.enemies.length} of the night host`, r.x + r.w / 2, r.y + 198, 16, '#f0c97a', 'center', 800);
  });

  label(ctx, 'YOUR HEROES', 56, 392, 15, GOLD, 'left', 900);
  ['knight', 'archer', 'mage', 'healer'].forEach((cls, i) => {
    const x = 56 + i * 92;
    ctx.beginPath(); ctx.ellipse(x + 26, 448, 24, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(59,130,246,0.35)'; ctx.fill();
    drawUnitFigure(ctx, cls, x + 26, 446, 17, 0);
    label(ctx, CLASSES[cls].title, x + 26, 464, 12.5, PARCH, 'center', 800);
  });
  label(ctx, 'DIFFICULTY', 640, 380, 15, GOLD, 'center', 900);
  DIFFICULTIES.forEach((d, i) => {
    const r = DIFF_RECTS[i];
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = view.diffIdx === i ? '#14532d' : 'rgba(13,20,40,0.92)'; ctx.fill();
    ctx.lineWidth = view.diffIdx === i ? 3.5 : 2;
    ctx.strokeStyle = view.diffIdx === i ? GOLD : '#8a6d2f'; ctx.stroke();
    label(ctx, `${i + 1} · ${d.name}`, r.x + r.w / 2, r.y + 21, 18,
          view.diffIdx === i ? '#ffffff' : PARCH, 'center', 800);
  });
  label(ctx, 'Click a map or press A/S/D · Q ability · E end turn · U undo · P pause · M mute',
        1264, 462, 15, '#cfc7ae', 'right', 600);
}

/** VICTORY / DEFEAT panel over the finished board, with stats and next actions. */
export function drawEndScreen(ctx, view) {
  const { state } = view;
  const won = state.phase === 'victory';
  ctx.fillStyle = won ? 'rgba(20,16,4,0.45)' : 'rgba(30,4,8,0.55)';
  ctx.fillRect(0, 88, 1280, 392);
  // rays / embers behind the panel
  if (won) for (let i = 0; i < 24; i++) {
    const ex = 380 + (i * 97) % 700, ey = 122 + (i * 53) % 292;
    ctx.beginPath(); ctx.arc(ex, ey, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251,191,36,0.5)'; ctx.fill();
  }
  rr(ctx, 383, 128, 700, 292, 24);
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill();
  rr(ctx, 380, 122, 700, 292, 24);
  const g = ctx.createLinearGradient(0, 122, 0, 414);
  if (won) { g.addColorStop(0, '#241c0a'); g.addColorStop(1, '#14100a'); }
  else { g.addColorStop(0, '#2a0d12'); g.addColorStop(1, '#160810'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = won ? GOLD : '#b91c1c'; ctx.stroke();
  ctx.font = '900 62px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(2,6,16,0.9)';
  const title = won ? 'VICTORY!' : 'DEFEAT';
  ctx.strokeText(title, 730, 174);
  const tg = ctx.createLinearGradient(0, 144, 0, 206);
  if (won) { tg.addColorStop(0, '#f7dc9a'); tg.addColorStop(1, '#c9922e'); }
  else { tg.addColorStop(0, '#fca5a5'); tg.addColorStop(1, '#b91c1c'); }
  ctx.fillStyle = tg; ctx.fillText(title, 730, 174);
  label(ctx, won
    ? (state.mapIdx < 2 ? `${state.map.name.split('·')[1]?.trim()} is free. The ember banner still flies!`
                         : 'The Ember Throne is free — the night is yours, captain!')
    : 'The night host holds the ford… regroup and try another angle.',
    730, 224, 19, PARCH, 'center', 700);
  const heroesLeft = state.units.filter(u => u.side === 'hero' && u.hp > 0).length;
  const stats = [
    [`${state.round}`, 'rounds'],
    [`${state.stats.kills}`, 'night host defeated'],
    [`${heroesLeft} / 4`, 'heroes standing'],
    [`${state.diff.name}`, 'difficulty'],
  ];
  stats.forEach(([big, small], i) => {
    const x = 475 + i * 170;
    label(ctx, big, x, 272, 34, '#f7dc9a', 'center', 900);
    label(ctx, small, x, 300, 14.5, MUTED, 'center', 700);
  });
  const buttons = [
    [END_BTNS.next, won && state.mapIdx < 2 ? 'NEXT MAP ▸' : 'CAMPAIGN MAP', '#14532d'],
    [END_BTNS.replay, '↻ REPLAY MAP', '#1d4ed8'],
    [END_BTNS.menu, 'MENU', '#2c303c'],
  ];
  for (const [r, text, color] of buttons) {
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = GOLD; ctx.stroke();
    label(ctx, text, r.x + r.w / 2, r.y + 29, 20, '#ffffff', 'center', 900);
  }
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4,6,14,0.68)'; ctx.fillRect(0, 0, 1280, 480);
  rr(ctx, 440, 150, 400, 180, 20);
  const g = ctx.createLinearGradient(0, 150, 0, 330);
  g.addColorStop(0, '#161d30'); g.addColorStop(1, '#0b101f');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
  label(ctx, '❚❚ PAUSED', 640, 205, 42, '#f7dc9a', 'center', 900);
  label(ctx, 'P / Esc resume · R restart map · M mute', 640, 258, 18, PARCH, 'center', 700);
  label(ctx, 'Flank +2 · MARK +4 · hill +1 · forest cover −20 hit', 640, 292, 16, MUTED, 'center', 600);
}
