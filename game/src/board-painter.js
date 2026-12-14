// board-painter.js — draws the bright battlefield: big readable tiles (meadow, forest
// pines, hill, wavy river, bridge planks, stone wall), blue MOVE tiles with a dotted
// path arrow, red corner-bracket ATTACK RANGE (never hiding the board), and large
// class silhouettes — shield knight, bow archer, pointed-hat mage, cross healer vs
// horned brute, axe raider, purple hexer, slinger, lancer — with thick HP bars.

import { COLS, ROWS, terrainAt } from './maps.js';
import { CLASSES } from './units.js';

export const BOARD = { x: 14, y: 92, tileW: 83, tileH: 59 };
export const tileCenter = (x, y) => ({
  x: BOARD.x + x * BOARD.tileW + BOARD.tileW / 2,
  y: BOARD.y + y * BOARD.tileH + BOARD.tileH / 2,
});

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function label(ctx, text, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 9); ctx.strokeStyle = 'rgba(60,35,0,0.55)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function circle(ctx, x, y, r, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = 2.5; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function poly(ctx, pts, fill, stroke) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = 2.5; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, width, dash) {
  ctx.beginPath(); ctx.setLineDash(dash || []);
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = width; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
  ctx.setLineDash([]);
}

// ---------------------------------------------------------------- terrain ---
function drawTerrain(ctx, state, time) {
  const { x: bx, y: by, tileW: tw, tileH: th } = BOARD;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = bx + x * tw, py = by + y * th;
    const t = terrainAt(state.map, x, y);
    const checker = (x + y) % 2 === 0;
    ctx.fillStyle = t === '~' ? '#38bdf8' : t === 'F' ? '#4ade80'
      : t === 'H' ? '#fbbf24' : t === '#' ? '#d6d3cd' : t === 'B' ? '#d97706'
      : checker ? '#a3e635' : '#84cc16';
    ctx.fillRect(px, py, tw, th);
    ctx.strokeStyle = 'rgba(90,60,0,0.35)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 0.75, py + 0.75, tw - 1.5, th - 1.5);
    const cx = px + tw / 2, cy = py + th / 2;
    if (t === 'F') { // two fat pines
      for (const [ox, s] of [[-18, 1], [16, 0.8]]) {
        poly(ctx, [[cx + ox, py + 4], [cx + ox - 15 * s, py + 34 * s], [cx + ox + 15 * s, py + 34 * s]], '#15803d', '#14532d');
        poly(ctx, [[cx + ox, py + 16], [cx + ox - 17 * s, py + 46 * s], [cx + ox + 17 * s, py + 46 * s]], '#16a34a', '#14532d');
        ctx.fillStyle = '#78350f'; ctx.fillRect(cx + ox - 3, py + 44 * s, 6, 10);
      }
    } else if (t === 'H') { // mound + summit flag
      ctx.beginPath(); ctx.ellipse(cx, py + th - 6, 34, 20, 0, Math.PI, 0);
      ctx.fillStyle = '#f59e0b'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#92400e'; ctx.stroke();
      line(ctx, cx, py + 8, cx, py + 30, '#78350f', 3);
      poly(ctx, [[cx, py + 8], [cx + 16, py + 13], [cx, py + 18]], '#e11d48');
    } else if (t === '~') { // animated waves
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const wy = py + 13 + i * 17, off = Math.sin(time * 2 + x + i) * 4;
        ctx.moveTo(px + 8 + off, wy);
        ctx.quadraticCurveTo(px + 24 + off, wy - 7, px + 40 + off, wy);
        ctx.quadraticCurveTo(px + 56 + off, wy + 7, px + tw - 8 + off, wy);
        ctx.stroke();
      }
    } else if (t === 'B') { // bridge planks over water
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(px, py, tw, th);
      ctx.fillStyle = '#b45309';
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 4 + i * 20, py + 7, 16, th - 14);
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
      ctx.strokeRect(px + 3, py + 6, tw - 6, th - 12);
    } else if (t === '#') { // stone wall bricks
      ctx.fillStyle = '#a8a29e'; ctx.fillRect(px + 5, py + 5, tw - 10, th - 10);
      ctx.strokeStyle = '#57534e'; ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 5, py + 5, tw - 10, th - 10);
      line(ctx, px + 5, py + th / 2, px + tw - 5, py + th / 2, '#57534e', 2);
      line(ctx, cx, py + 5, cx, py + th / 2, '#57534e', 2);
      line(ctx, px + 24, py + th / 2, px + 24, py + th - 5, '#57534e', 2);
      line(ctx, px + tw - 24, py + th / 2, px + tw - 24, py + th - 5, '#57534e', 2);
    }
  }
  ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4;
  ctx.strokeRect(bx - 2, by - 2, COLS * tw + 4, ROWS * th + 4);
}

// ----------------------------------------------------------------- units ----
/** One big class silhouette. (cx, groundY) is the feet point; s ≈ half-height. */
export function drawUnitFigure(ctx, cls, cx, groundY, s, flash = 0) {
  const c = CLASSES[cls].colors;
  const ink = '#292524';
  const bodyW = cls === 'brute' ? s * 1.15 : s * 0.78;
  // robe / armour trapezoid
  poly(ctx, [[cx - bodyW, groundY], [cx - bodyW * 0.55, groundY - s * 1.15],
             [cx + bodyW * 0.55, groundY - s * 1.15], [cx + bodyW, groundY]],
       flash > 0 ? '#ffffff' : c.main, ink);
  // belt
  ctx.fillStyle = c.trim; ctx.fillRect(cx - bodyW * 0.72, groundY - s * 0.55, bodyW * 1.44, s * 0.16);
  // hood / hat silhouettes sit behind the face
  if (cls === 'archer')
    poly(ctx, [[cx - s * 0.58, groundY - s * 1.1], [cx, groundY - s * 2.05], [cx + s * 0.58, groundY - s * 1.1]], '#166534', ink);
  if (cls === 'mage')
    poly(ctx, [[cx - s * 0.52, groundY - s * 1.55], [cx + s * 0.32, groundY - s * 2.8], [cx + s * 0.52, groundY - s * 1.55]], '#ea580c', ink);
  if (cls === 'hexer')
    poly(ctx, [[cx - s * 0.6, groundY - s * 1.05], [cx, groundY - s * 2.4], [cx + s * 0.6, groundY - s * 1.05]], '#5b21b6', ink);
  // head
  circle(ctx, cx, groundY - s * 1.38, s * 0.42, c.skin, ink);
  const eyeY = groundY - s * 1.4;
  const eye = CLASSES[cls].side === 'enemy' ? '#dc2626' : '#1c1917';
  circle(ctx, cx - s * 0.15, eyeY, s * 0.07, eye);
  circle(ctx, cx + s * 0.15, eyeY, s * 0.07, eye);

  if (cls === 'knight') {
    ctx.beginPath(); ctx.arc(cx, groundY - s * 1.42, s * 0.48, Math.PI, 0);
    ctx.fillStyle = '#e5e7eb'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
    poly(ctx, [[cx, groundY - s * 2.05], [cx + s * 0.5, groundY - s * 1.8], [cx, groundY - s * 1.72]], '#e11d48', ink); // plume
    rr(ctx, cx - s * 1.25, groundY - s * 1.25, s * 0.78, s * 1.1, 7); // big shield
    ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#facc15'; ctx.stroke();
    circle(ctx, cx - s * 0.86, groundY - s * 0.72, s * 0.22, '#facc15', ink); // sun boss
    line(ctx, cx + s * 0.55, groundY - s * 0.7, cx + s * 1.35, groundY - s * 1.75, '#e5e7eb', s * 0.16); // sword
    line(ctx, cx + s * 0.42, groundY - s * 0.95, cx + s * 0.78, groundY - s * 0.6, '#92400e', s * 0.13);
  } else if (cls === 'archer') {
    ctx.beginPath(); ctx.arc(cx + s * 0.75, groundY - s * 1.0, s * 0.95, -1.25, 1.25); // huge bow
    ctx.lineWidth = s * 0.15; ctx.strokeStyle = '#92400e'; ctx.stroke();
    const bx = cx + s * 0.75 + Math.cos(1.25) * s * 0.95, byy = Math.sin(1.25) * s * 0.95;
    line(ctx, bx, groundY - s * 1.0 - byy, bx, groundY - s * 1.0 + byy, '#fef9c3', 2);
    line(ctx, cx - s * 0.1, groundY - s * 1.0, cx + s * 1.55, groundY - s * 1.0, '#78350f', s * 0.1); // arrow
    poly(ctx, [[cx + s * 1.55, groundY - s * 1.0], [cx + s * 1.3, groundY - s * 1.14], [cx + s * 1.3, groundY - s * 0.86]], '#e5e7eb', ink);
  } else if (cls === 'mage') {
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(cx - s * 0.66, groundY - s * 1.7, s * 1.32, s * 0.16); // brim
    circle(ctx, cx + s * 0.32, groundY - s * 2.8, s * 0.14, '#fde047', ink);
    line(ctx, cx + s * 0.85, groundY, cx + s * 0.85, groundY - s * 1.95, '#92400e', s * 0.14); // staff
    circle(ctx, cx + s * 0.85, groundY - s * 2.1, s * 0.3, '#f97316', '#fde047');
    circle(ctx, cx + s * 0.85, groundY - s * 2.1, s * 0.15, '#fef08a');
  } else if (cls === 'healer') {
    ctx.beginPath(); ctx.arc(cx, groundY - s * 1.45, s * 0.5, Math.PI, 0); // white hood
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
    ctx.fillStyle = '#e11d48'; // big chest cross
    ctx.fillRect(cx - s * 0.11, groundY - s * 1.12, s * 0.22, s * 0.62);
    ctx.fillRect(cx - s * 0.3, groundY - s * 0.95, s * 0.6, s * 0.22);
    line(ctx, cx + s * 0.8, groundY, cx + s * 0.8, groundY - s * 1.8, '#92400e', s * 0.13);
    ctx.fillStyle = '#facc15'; // gold cross staff-head
    ctx.fillRect(cx + s * 0.72, groundY - s * 2.25, s * 0.16, s * 0.55);
    ctx.fillRect(cx + s * 0.56, groundY - s * 2.08, s * 0.48, s * 0.16);
  } else if (cls === 'brute') {
    for (const dir of [-1, 1]) // horns
      poly(ctx, [[cx + dir * s * 0.32, groundY - s * 1.68], [cx + dir * s * 1.05, groundY - s * 2.05],
                 [cx + dir * s * 0.58, groundY - s * 1.3]], '#fef3c7', ink);
    line(ctx, cx - s * 0.3, groundY - s * 1.58, cx + s * 0.3, groundY - s * 1.58, ink, s * 0.14); // brow
    line(ctx, cx + s * 0.8, groundY - s * 0.5, cx + s * 1.5, groundY - s * 1.7, '#78350f', s * 0.3); // club
    circle(ctx, cx + s * 1.52, groundY - s * 1.78, s * 0.34, '#92400e', ink);
  } else if (cls === 'raider') {
    ctx.fillStyle = '#111827'; ctx.fillRect(cx - s * 0.44, groundY - s * 1.58, s * 0.88, s * 0.3); // mask band
    line(ctx, cx + s * 0.6, groundY - s * 0.35, cx + s * 1.05, groundY - s * 1.7, '#78350f', s * 0.15); // axe haft
    poly(ctx, [[cx + s * 1.02, groundY - s * 1.95], [cx + s * 1.65, groundY - s * 1.7],
               [cx + s * 1.6, groundY - s * 1.15], [cx + s * 1.0, groundY - s * 1.3]], '#d1d5db', ink); // axe head
  } else if (cls === 'hexer') {
    circle(ctx, cx + s * 0.85, groundY - s * 1.05, s * 0.34, '#a855f7', '#e9d5ff'); // hex orb
    circle(ctx, cx + s * 0.85, groundY - s * 1.05, s * 0.16, '#f3e8ff');
    line(ctx, cx + s * 0.4, groundY - s * 0.8, cx + s * 0.7, groundY - s * 1.0, c.skin, s * 0.16);
  } else if (cls === 'slinger') {
    ctx.beginPath(); ctx.arc(cx, groundY - s * 1.62, s * 0.46, Math.PI, 0); // cap
    ctx.fillStyle = '#713f12'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + s * 0.85, groundY - s * 1.85, s * 0.42, 0, Math.PI * 2); // sling loop
    ctx.lineWidth = s * 0.11; ctx.strokeStyle = '#44403c'; ctx.stroke();
    circle(ctx, cx + s * 1.27, groundY - s * 1.85, s * 0.17, '#78716c', ink); // stone
    line(ctx, cx + s * 0.45, groundY - s * 0.9, cx + s * 0.7, groundY - s * 1.55, c.skin, s * 0.16);
  } else if (cls === 'lancer') {
    poly(ctx, [[cx - s * 0.1, groundY - s * 1.78], [cx + s * 0.55, groundY - s * 2.15], [cx + s * 0.15, groundY - s * 1.7]], '#14b8a6', ink); // crest
    line(ctx, cx - s * 1.35, groundY - s * 0.25, cx + s * 1.5, groundY - s * 1.85, '#92400e', s * 0.13); // long spear
    poly(ctx, [[cx + s * 1.5, groundY - s * 1.85], [cx + s * 1.18, groundY - s * 1.72], [cx + s * 1.34, groundY - s * 1.5]], '#e5e7eb', ink);
    circle(ctx, cx - s * 0.8, groundY - s * 0.8, s * 0.34, '#0f766e', '#99f6e4'); // round shield
  }
}

function drawUnit(ctx, unit, view) {
  const c = tileCenter(unit.x, unit.y);
  const ox = (view.offsets?.get(unit.id)?.x) || 0;
  const oy = (view.offsets?.get(unit.id)?.y) || 0;
  const cx = c.x + ox, groundY = c.y + 20 + oy;
  const s = unit.cls === 'brute' ? 21 : 19;
  // team base ring
  ctx.beginPath(); ctx.ellipse(cx, groundY + 3, 30, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'hero' ? 'rgba(37,99,235,0.55)' : 'rgba(220,38,38,0.55)';
  ctx.fill(); ctx.lineWidth = 3;
  ctx.strokeStyle = unit.side === 'hero' ? '#1d4ed8' : '#991b1b'; ctx.stroke();
  if (unit.id === view.activeId) { // gold active ring + bouncing chevron
    ctx.beginPath(); ctx.ellipse(cx, groundY + 3, 36, 12, 0, 0, Math.PI * 2);
    ctx.lineWidth = 4; ctx.strokeStyle = '#facc15'; ctx.stroke();
    const bob = Math.sin(view.time * 5) * 3;
    poly(ctx, [[cx - 11, groundY - s * 2.45 + bob], [cx + 11, groundY - s * 2.45 + bob],
               [cx, groundY - s * 2.45 + 13 + bob]], '#facc15', '#92400e');
  }
  drawUnitFigure(ctx, unit.cls, cx, groundY, s, unit.flash);
  // thick HP bar + big HP number
  const bw = 46, bx = cx - bw / 2, by = groundY + 8;
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(bx - 2, by - 2, bw + 4, 11);
  ctx.fillStyle = '#450a0a'; ctx.fillRect(bx, by, bw, 7);
  ctx.fillStyle = unit.side === 'hero' ? '#22c55e' : '#ef4444';
  ctx.fillRect(bx, by, bw * Math.max(0, unit.hp / unit.maxHp), 7);
  label(ctx, String(unit.hp), cx + bw / 2 + 13, by + 3, 16, '#ffffff', 'center', 900);
  // status pills above the head
  const pills = [];
  if (unit.marked > 0) pills.push(['◎ MARK', '#dc2626']);
  if (unit.pinned > 0) pills.push(['⚓ PIN', '#2563eb']);
  if (unit.cursed > 0) pills.push(['✦ CURSE', '#7c3aed']);
  pills.forEach(([text, color], i) => {
    const py = groundY - s * 2.5 - i * 17;
    rr(ctx, cx - 27, py - 8, 54, 16, 8);
    ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    label(ctx, text, cx, py + 1, 11, '#ffffff');
  });
}

// --------------------------------------------------------------- overlays ---
function drawOverlays(ctx, view) {
  const { tileW: tw, tileH: th } = BOARD;
  if (view.moveTiles) for (const node of view.moveTiles.values()) {
    if (node.cost === 0) continue;
    const px = BOARD.x + node.x * tw, py = BOARD.y + node.y * th;
    ctx.fillStyle = 'rgba(37,99,235,0.74)'; ctx.fillRect(px + 2, py + 2, tw - 4, th - 4);
    ctx.strokeStyle = 'rgba(191,219,254,0.95)'; ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, tw - 4, th - 4);
    circle(ctx, px + tw / 2, py + th / 2, 5, 'rgba(255,255,255,0.9)');
  }
  if (view.rangeTiles) for (const t of view.rangeTiles) { // red corner brackets only
    const px = BOARD.x + t.x * tw, py = BOARD.y + t.y * th, L = 12;
    ctx.strokeStyle = 'rgba(220,38,38,0.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const [cx, cy, dx, dy] of [[px + 3, py + 3, 1, 1], [px + tw - 3, py + 3, -1, 1],
                                    [px + 3, py + th - 3, 1, -1], [px + tw - 3, py + th - 3, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L);
      ctx.stroke();
    }
  }
  if (view.pathTiles && view.pathTiles.length > 1) { // dotted path + arrowhead
    const pts = view.pathTiles.map(p => tileCenter(p.x, p.y));
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.lineWidth = 6; ctx.strokeStyle = '#facc15'; ctx.setLineDash([1, 13]);
    ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    poly(ctx, [[b.x + Math.cos(ang) * 14, b.y + Math.sin(ang) * 14],
               [b.x + Math.cos(ang + 2.5) * 13, b.y + Math.sin(ang + 2.5) * 13],
               [b.x + Math.cos(ang - 2.5) * 13, b.y + Math.sin(ang - 2.5) * 13]], '#facc15', '#92400e');
  }
  if (view.aimFrom && view.aimTo) { // dashed aim line to the previewed target
    const a = tileCenter(view.aimFrom.x, view.aimFrom.y);
    const b = tileCenter(view.aimTo.x, view.aimTo.y);
    line(ctx, a.x, a.y - 18, b.x, b.y - 18, 'rgba(220,38,38,0.9)', 3.5, [9, 7]);
    circle(ctx, b.x, b.y - 18, 17, null, '#dc2626');
    line(ctx, b.x - 23, b.y - 18, b.x - 10, b.y - 18, '#dc2626', 3.5);
    line(ctx, b.x + 10, b.y - 18, b.x + 23, b.y - 18, '#dc2626', 3.5);
  }
  if (view.hoverTile) {
    const px = BOARD.x + view.hoverTile.x * tw, py = BOARD.y + view.hoverTile.y * th;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
    ctx.strokeRect(px + 3, py + 3, tw - 6, th - 6);
  }
  if (view.cursor) {
    const px = BOARD.x + view.cursor.x * tw, py = BOARD.y + view.cursor.y * th;
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5; ctx.setLineDash([8, 6]);
    ctx.strokeRect(px + 5, py + 5, tw - 10, th - 10); ctx.setLineDash([]);
  }
  // big MOVE / ATTACK RANGE callout labels with arrows (cover readability)
  for (const callout of view.callouts || []) {
    const target = tileCenter(callout.tile.x, callout.tile.y);
    ctx.font = '900 19px system-ui, sans-serif';
    const w = ctx.measureText(callout.text).width + 26;
    rr(ctx, callout.x - w / 2, callout.y - 17, w, 34, 17);
    ctx.fillStyle = callout.color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    label(ctx, callout.text, callout.x, callout.y + 1, 19, '#ffffff');
    line(ctx, callout.x, callout.y + 17, target.x, target.y - 8, callout.color, 4);
    poly(ctx, [[target.x, target.y + 4], [target.x - 9, target.y - 12], [target.x + 9, target.y - 12]],
         callout.color, '#ffffff');
  }
}

/** Full board: terrain, overlays, units (back row first), effects, floaters. */
export function drawBoard(ctx, view) {
  drawTerrain(ctx, view.state, view.time);
  drawOverlays(ctx, view);
  const units = view.state.units.filter(u => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of units) drawUnit(ctx, u, view);
  for (const ex of view.explosions || []) {
    const c = tileCenter(ex.x, ex.y);
    const r = 18 + ex.t * 130;
    circle(ctx, c.x, c.y - 14, r, `rgba(249,115,22,${Math.max(0, 0.5 - ex.t * 0.55)})`);
    circle(ctx, c.x, c.y - 14, r * 0.62, `rgba(253,224,71,${Math.max(0, 0.65 - ex.t * 0.7)})`);
    circle(ctx, c.x, c.y - 14, r, null, `rgba(220,38,38,${Math.max(0, 0.9 - ex.t)})`);
  }
  for (const p of view.projectiles || []) {
    const x = p.x1 + (p.x2 - p.x1) * p.t, y = p.y1 + (p.y2 - p.y1) * p.t - Math.sin(p.t * Math.PI) * 26;
    line(ctx, p.x1, p.y1, x, y, 'rgba(120,53,15,0.55)', 3, [6, 6]);
    circle(ctx, x, y, 6, p.color || '#facc15', '#92400e');
  }
  for (const f of view.floaters || []) {
    label(ctx, f.text, f.x, f.y - f.t * 46, f.size || 26, f.color, 'center', 900);
  }
}
