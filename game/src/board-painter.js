// board-painter.js — draws the night battlefield of NIGHTFALL TACTICS: moonlit ash
// meadows, layered pine forest, ember hills, a reflective river and torch-lit stone
// ford, broken ruins and obsidian walls; translucent sapphire MOVE tiles and red
// corner-bracket ATTACK RANGE that never hide the board; large cloaked silhouettes
// with glowing weapons, rim light and soft shadows; drifting embers and low fog.

import { COLS, ROWS, terrainAt } from './maps.js';
import { CLASSES } from './units.js';

export const BOARD = { x: 10, y: 103, tileW: 91, tileH: 59 }; // y leaves room for the omen/boss strip; big tiles, slim side panel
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
  ctx.lineWidth = Math.max(2, size / 8); ctx.strokeStyle = 'rgba(2,6,16,0.85)';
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
  if (stroke) { ctx.lineWidth = 2.2; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, width, dash) {
  ctx.beginPath(); ctx.setLineDash(dash || []);
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = width; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
  ctx.setLineDash([]);
}
// deterministic per-tile hash for texture speckle (stable across frames/shots)
const hash = (x, y, n) => {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0; return ((h * 1274126177) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- terrain ---
function pine(ctx, cx, baseY, s, tone) {
  ctx.fillStyle = '#1c1410'; ctx.fillRect(cx - 2.5 * s, baseY - 10 * s, 5 * s, 10 * s);
  const layers = [[0, 46, 17], [14, 34, 14], [27, 22, 10]];
  for (const [dy, , w] of layers) {
    poly(ctx, [[cx, baseY - (46 - dy) * s], [cx - w * s, baseY - (14 + dy * 0.55) * s],
               [cx + w * s, baseY - (14 + dy * 0.55) * s]], tone);
  }
  line(ctx, cx, baseY - 46 * s, cx - 6 * s, baseY - 30 * s, 'rgba(125,211,200,0.35)', 1.6);
}
function drawTerrain(ctx, state, time) {
  const { x: bx, y: by, tileW: tw, tileH: th } = BOARD;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = bx + x * tw, py = by + y * th;
    const t = terrainAt(state.map, x, y);
    const checker = (x + y) % 2 === 0;
    const g = ctx.createLinearGradient(px, py, px, py + th);
    if (t === '~') { g.addColorStop(0, '#123a5e'); g.addColorStop(1, '#0a2440'); }
    else if (t === 'F') { g.addColorStop(0, '#14332a'); g.addColorStop(1, '#0c231c'); }
    else if (t === 'H') { g.addColorStop(0, '#4a3620'); g.addColorStop(1, '#33240f'); }
    else if (t === '#') { g.addColorStop(0, '#2b2f3a'); g.addColorStop(1, '#171a22'); }
    else if (t === 'R') { g.addColorStop(0, '#33302a'); g.addColorStop(1, '#201d18'); }
    else if (t === 'B') { g.addColorStop(0, '#123a5e'); g.addColorStop(1, '#0a2440'); }
    else if (checker) { g.addColorStop(0, '#1d3329'); g.addColorStop(1, '#14261e'); }
    else { g.addColorStop(0, '#182c26'); g.addColorStop(1, '#101f1a'); }
    ctx.fillStyle = g; ctx.fillRect(px, py, tw, th);
    // moonlit top edge + faint grid
    ctx.fillStyle = 'rgba(190,220,255,0.07)'; ctx.fillRect(px, py, tw, 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 0.75, py + 0.75, tw - 1.5, th - 1.5);
    const cx = px + tw / 2, cy = py + th / 2;
    // speckle texture: grass tufts / ash stones
    for (let i = 0; i < 4; i++) {
      const sx = px + 6 + hash(x, y, i) * (tw - 12), sy = py + 6 + hash(y, x, i + 9) * (th - 12);
      if (t === '.' || t === 'F') line(ctx, sx, sy, sx + 2, sy - 5, 'rgba(110,180,140,0.35)', 1.4);
      else if (t !== '~' && t !== 'B') circle(ctx, sx, sy, 1.6, 'rgba(200,190,170,0.18)');
    }
    if (t === 'F') {
      pine(ctx, px + 22, py + th - 4, 1.0, '#16402f');
      pine(ctx, px + 50, py + th - 2, 1.28, '#1c4f38');
      pine(ctx, px + 76, py + th - 5, 0.86, '#123a2b');
      ctx.fillStyle = 'rgba(180,220,255,0.06)';
      ctx.beginPath(); ctx.ellipse(cx, py + th - 8, 36, 7, 0, 0, Math.PI * 2); ctx.fill();
    } else if (t === 'H') {
      poly(ctx, [[px + 4, py + th - 3], [cx - 14, py + 14], [cx + 2, py + 8],
                 [px + tw - 4, py + th - 3]], '#5a4226', '#2a1d0c');
      poly(ctx, [[cx - 14, py + 14], [cx + 2, py + 8], [cx + 16, py + 26], [cx - 4, py + 30]],
           'rgba(232,179,75,0.28)');
      for (let i = 0; i < 4; i++)
        line(ctx, px + 14 + i * 16, py + th - 8, px + 22 + i * 16, py + 26 + (i % 2) * 8,
             'rgba(0,0,0,0.35)', 2);
      line(ctx, cx + 18, py + 6, cx + 18, py + 26, '#241708', 3);
      poly(ctx, [[cx + 18, py + 6], [cx + 34, py + 11], [cx + 18, py + 17]], '#b91c1c', '#450a0a');
      circle(ctx, cx - 22, py + 38, 3, 'rgba(249,115,22,0.8)'); // ember vent
      circle(ctx, cx - 22, py + 38, 6, 'rgba(249,115,22,0.22)');
      // elevation badge: just ▲2 — the legend carries +1 dmg / +10 hit
      rr(ctx, px + 3, py + 3, 34, 18, 9);
      ctx.fillStyle = 'rgba(20,12,4,0.88)'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#e8b34b'; ctx.stroke();
      label(ctx, '▲2', px + 20, py + 12.5, 12.5, '#f7dc9a');
    } else if (t === '~') {
      ctx.strokeStyle = 'rgba(147,197,253,0.55)'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const wy = py + 13 + i * 17, off = Math.sin(time * 1.6 + x * 1.3 + i) * 4;
        ctx.moveTo(px + 8 + off, wy);
        ctx.quadraticCurveTo(px + 24 + off, wy - 6, px + 40 + off, wy);
        ctx.quadraticCurveTo(px + 56 + off, wy + 6, px + tw - 8 + off, wy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(226,240,255,0.20)';
      ctx.fillRect(px + tw / 2 - 3, py + 4, 6, th - 8); // moon reflection
    } else if (t === 'B') { // stone ford with torches
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i % 2 ? '#3d4353' : '#454c5e';
        ctx.fillRect(px + 3 + i * 26, py + 6, 24, th - 12);
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
        ctx.strokeRect(px + 3 + i * 26, py + 6, 24, th - 12);
      }
      ctx.fillStyle = 'rgba(190,220,255,0.10)'; ctx.fillRect(px + 3, py + 6, tw - 6, 4);
      for (const tx of [px + 8, px + tw - 8]) {
        line(ctx, tx, py + 22, tx, py + 10, '#241708', 3);
        const fl = 1 + Math.sin(time * 9 + tx) * 0.18;
        circle(ctx, tx, py + 7, 7 * fl, 'rgba(249,115,22,0.30)');
        poly(ctx, [[tx - 3.5, py + 11], [tx, py + 11 - 11 * fl], [tx + 3.5, py + 11]], '#fb923c');
        circle(ctx, tx, py + 8, 2, '#fde68a');
      }
    } else if (t === 'R') { // broken ruins: columns + rubble
      for (const [ox, hh] of [[-26, 34], [2, 22], [26, 40]]) {
        ctx.fillStyle = '#4b463c'; ctx.fillRect(cx + ox - 6, py + th - 6 - hh, 12, hh);
        ctx.fillStyle = '#5d574b'; ctx.fillRect(cx + ox - 8, py + th - 10 - hh, 16, 5);
        ctx.fillStyle = 'rgba(190,220,255,0.13)'; ctx.fillRect(cx + ox - 6, py + th - 6 - hh, 3, hh);
        line(ctx, cx + ox - 2, py + th - 8 - hh, cx + ox + 3, py + th - 18, 'rgba(0,0,0,0.5)', 1.6);
      }
      poly(ctx, [[px + 10, py + th - 4], [px + 24, py + th - 13], [px + 36, py + th - 4]], '#3a362e', '#171410');
      poly(ctx, [[px + tw - 34, py + th - 4], [px + tw - 20, py + th - 11], [px + tw - 8, py + th - 4]], '#443f35', '#171410');
    } else if (t === '#') { // obsidian wall with battlements + ember cracks
      ctx.fillStyle = '#232733'; ctx.fillRect(px + 4, py + 12, tw - 8, th - 14);
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 19, py + 4, 12, 12);
      ctx.strokeStyle = '#0b0e16'; ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 4, py + 12, tw - 8, th - 14);
      line(ctx, px + 4, py + 32, px + tw - 4, py + 32, 'rgba(0,0,0,0.55)', 2);
      line(ctx, cx - 14, py + 12, cx - 14, py + 32, 'rgba(0,0,0,0.55)', 2);
      line(ctx, cx + 14, py + 32, cx + 14, py + th - 2, 'rgba(0,0,0,0.55)', 2);
      ctx.fillStyle = 'rgba(190,220,255,0.10)'; ctx.fillRect(px + 4, py + 12, tw - 8, 3);
      line(ctx, px + 18, py + th - 6, px + 28, py + 36, 'rgba(249,115,22,0.55)', 1.8);
      line(ctx, px + tw - 16, py + th - 4, px + tw - 26, py + 40, 'rgba(249,115,22,0.4)', 1.8);
    }
  }
  // stone frame + gold corner rivets
  ctx.strokeStyle = '#0b0e16'; ctx.lineWidth = 7;
  ctx.strokeRect(bx - 3, by - 3, COLS * tw + 6, ROWS * th + 6);
  ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2;
  ctx.strokeRect(bx - 5, by - 5, COLS * tw + 10, ROWS * th + 10);
  for (const [rx, ry] of [[bx - 5, by - 5], [bx + COLS * tw + 5, by - 5],
                          [bx - 5, by + ROWS * th + 5], [bx + COLS * tw + 5, by + ROWS * th + 5]])
    circle(ctx, rx, ry, 3.5, '#e8b34b', '#5c4510');
  // drifting embers + low fog over the whole board
  for (let i = 0; i < 14; i++) {
    const ex = bx + ((hash(i, 3, 1) * COLS * tw + time * (6 + i % 5)) % (COLS * tw));
    const ey = by + ((hash(i, 7, 2) * ROWS * th - time * (4 + i % 4)) % (ROWS * th) + ROWS * th) % (ROWS * th);
    circle(ctx, ex, ey, 1.4 + (i % 3) * 0.5, `rgba(251,146,60,${0.35 + 0.3 * Math.sin(time * 3 + i)})`);
  }
  ctx.fillStyle = 'rgba(170,200,235,0.03)';
  for (let i = 0; i < 3; i++) {
    const fy = by + 60 + i * 120 + Math.sin(time * 0.5 + i * 2) * 8;
    ctx.beginPath(); ctx.ellipse(bx + COLS * tw / 2, fy, COLS * tw / 2, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// ----------------------------------------------------------------- units ----
/** One large cloaked silhouette. (cx, groundY) is the feet point; s ≈ half-height. */
export function drawUnitFigure(ctx, cls, cx, groundY, s, flash = 0) {
  const c = CLASSES[cls].colors;
  const ink = '#070a12';
  const hero = CLASSES[cls].side === 'hero';
  const bodyW = cls === 'guardian' ? s * 1.3 : cls === 'brute' ? s * 1.22 : s * 0.82;
  // flowing cloak behind the body
  poly(ctx, [[cx - bodyW * 1.18, groundY + s * 0.06], [cx - bodyW * 0.6, groundY - s * 1.28],
             [cx + bodyW * 0.6, groundY - s * 1.28], [cx + bodyW * 1.3, groundY + s * 0.06],
             [cx + bodyW * 0.4, groundY - s * 0.12], [cx - bodyW * 0.5, groundY - s * 0.12]],
       flash > 0 ? '#ffffff' : hero ? '#101c30' : '#1c1014');
  // armour / robe body with vertical shading
  const bg = ctx.createLinearGradient(cx - bodyW, 0, cx + bodyW, 0);
  bg.addColorStop(0, flash > 0 ? '#ffffff' : c.main);
  bg.addColorStop(0.55, flash > 0 ? '#ffffff' : c.main);
  bg.addColorStop(1, flash > 0 ? '#e5e7eb' : '#0d1220');
  poly(ctx, [[cx - bodyW, groundY], [cx - bodyW * 0.58, groundY - s * 1.22],
             [cx + bodyW * 0.58, groundY - s * 1.22], [cx + bodyW, groundY]], bg, ink);
  // chest plate + trim sash + belt
  poly(ctx, [[cx - bodyW * 0.5, groundY - s * 1.18], [cx + bodyW * 0.5, groundY - s * 1.18],
             [cx + bodyW * 0.34, groundY - s * 0.72], [cx - bodyW * 0.34, groundY - s * 0.72]],
       'rgba(255,255,255,0.13)');
  line(ctx, cx - bodyW * 0.62, groundY - s * 1.05, cx + bodyW * 0.62, groundY - s * 0.62, c.trim, s * 0.13);
  ctx.fillStyle = '#14100a'; ctx.fillRect(cx - bodyW * 0.74, groundY - s * 0.52, bodyW * 1.48, s * 0.17);
  circle(ctx, cx, groundY - s * 0.44, s * 0.11, c.trim, ink);
  // pauldrons
  circle(ctx, cx - bodyW * 0.62, groundY - s * 1.14, s * 0.27, c.main, ink);
  circle(ctx, cx + bodyW * 0.62, groundY - s * 1.14, s * 0.27, c.main, ink);
  circle(ctx, cx - bodyW * 0.68, groundY - s * 1.2, s * 0.1, 'rgba(255,255,255,0.35)');
  // hoods / hats behind the face
  if (cls === 'archer')
    poly(ctx, [[cx - s * 0.62, groundY - s * 1.08], [cx - s * 0.05, groundY - s * 2.1],
               [cx + s * 0.62, groundY - s * 1.08]], '#0a2e24', ink);
  if (cls === 'mage')
    poly(ctx, [[cx - s * 0.56, groundY - s * 1.58], [cx + s * 0.38, groundY - s * 2.9],
               [cx + s * 0.58, groundY - s * 1.58]], '#2e1230', ink);
  if (cls === 'hexer')
    poly(ctx, [[cx - s * 0.64, groundY - s * 1.02], [cx, groundY - s * 2.5],
               [cx + s * 0.64, groundY - s * 1.02]], '#1e0a45', ink);
  // shadowed face, glowing eyes
  circle(ctx, cx, groundY - s * 1.42, s * 0.43, flash > 0 ? '#fff' : c.skin, ink);
  ctx.beginPath(); ctx.arc(cx, groundY - s * 1.46, s * 0.43, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fillStyle = 'rgba(5,8,16,0.45)'; ctx.fill();
  const eye = hero ? '#fde68a' : '#ff4d4d';
  circle(ctx, cx - s * 0.16, groundY - s * 1.42, s * 0.075, eye);
  circle(ctx, cx + s * 0.16, groundY - s * 1.42, s * 0.075, eye);
  circle(ctx, cx - s * 0.16, groundY - s * 1.42, s * 0.16, hero ? 'rgba(253,230,138,0.25)' : 'rgba(255,77,77,0.25)');
  circle(ctx, cx + s * 0.16, groundY - s * 1.42, s * 0.16, hero ? 'rgba(253,230,138,0.25)' : 'rgba(255,77,77,0.25)');

  if (cls === 'knight') {
    ctx.beginPath(); ctx.arc(cx, groundY - s * 1.46, s * 0.5, Math.PI, 0);
    ctx.fillStyle = '#9fb3c8'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
    line(ctx, cx, groundY - s * 1.96, cx, groundY - s * 1.5, '#5b6b7f', s * 0.1);
    poly(ctx, [[cx - s * 0.06, groundY - s * 2.02], [cx + s * 0.62, groundY - s * 1.86],
               [cx + s * 0.05, groundY - s * 1.66]], '#b91c1c', ink); // plume
    // tower shield with ember sigil
    poly(ctx, [[cx - s * 1.32, groundY - s * 1.32], [cx - s * 0.48, groundY - s * 1.32],
               [cx - s * 0.48, groundY - s * 0.42], [cx - s * 0.9, groundY - s * 0.08],
               [cx - s * 1.32, groundY - s * 0.42]], '#16345c', '#e8b34b');
    poly(ctx, [[cx - s * 0.9, groundY - s * 1.16], [cx - s * 0.68, groundY - s * 0.78],
               [cx - s * 0.9, groundY - s * 0.5], [cx - s * 1.12, groundY - s * 0.78]], '#f59e0b');
    circle(ctx, cx - s * 0.9, groundY - s * 0.8, s * 0.13, '#fde68a');
    // flaming sword
    line(ctx, cx + s * 0.55, groundY - s * 0.66, cx + s * 1.42, groundY - s * 1.86, '#e5edf7', s * 0.17);
    line(ctx, cx + s * 0.72, groundY - s * 0.92, cx + s * 1.42, groundY - s * 1.86, 'rgba(249,115,22,0.75)', s * 0.09);
    line(ctx, cx + s * 0.38, groundY - s * 0.98, cx + s * 0.82, groundY - s * 0.58, '#e8b34b', s * 0.14);
  } else if (cls === 'archer') {
    ctx.beginPath(); ctx.arc(cx + s * 0.8, groundY - s * 1.02, s * 1.02, -1.28, 1.28);
    ctx.lineWidth = s * 0.16; ctx.strokeStyle = '#3b2a18'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + s * 0.8, groundY - s * 1.02, s * 1.02, -1.28, 1.28);
    ctx.lineWidth = s * 0.06; ctx.strokeStyle = '#2dd4bf'; ctx.stroke();
    const bx = cx + s * 0.8 + Math.cos(1.28) * s * 1.02, byy = Math.sin(1.28) * s * 1.02;
    line(ctx, bx, groundY - s * 1.02 - byy, bx, groundY - s * 1.02 + byy, 'rgba(226,240,255,0.9)', 2);
    line(ctx, cx - s * 0.12, groundY - s * 1.02, cx + s * 1.66, groundY - s * 1.02, '#d6c9a8', s * 0.1);
    poly(ctx, [[cx + s * 1.72, groundY - s * 1.02], [cx + s * 1.44, groundY - s * 1.17],
               [cx + s * 1.44, groundY - s * 0.87]], '#a5f3fc', ink);
    poly(ctx, [[cx - s * 0.12, groundY - s * 1.02], [cx - s * 0.34, groundY - s * 1.16],
               [cx - s * 0.3, groundY - s * 0.88]], '#2dd4bf', ink); // fletching
    line(ctx, cx - s * 0.55, groundY - s * 1.3, cx - s * 0.95, groundY - s * 0.55, '#3b2a18', s * 0.2); // quiver
  } else if (cls === 'mage') {
    ctx.fillStyle = '#1d0b22'; ctx.fillRect(cx - s * 0.72, groundY - s * 1.74, s * 1.44, s * 0.17);
    circle(ctx, cx + s * 0.38, groundY - s * 2.9, s * 0.15, '#fb923c', ink);
    circle(ctx, cx + s * 0.38, groundY - s * 2.9, s * 0.3, 'rgba(251,146,60,0.3)');
    line(ctx, cx + s * 0.9, groundY, cx + s * 0.9, groundY - s * 2.0, '#2a1a10', s * 0.15);
    circle(ctx, cx + s * 0.9, groundY - s * 2.18, s * 0.52, 'rgba(249,115,22,0.28)');
    circle(ctx, cx + s * 0.9, groundY - s * 2.18, s * 0.32, '#f97316', '#fde68a');
    circle(ctx, cx + s * 0.9, groundY - s * 2.18, s * 0.16, '#fff7cc');
    for (let i = 0; i < 3; i++)
      circle(ctx, cx + s * (0.55 + i * 0.32), groundY - s * (1.7 + i * 0.22), s * 0.07, 'rgba(251,191,36,0.9)');
  } else if (cls === 'healer') {
    ctx.beginPath(); ctx.arc(cx, groundY - s * 1.48, s * 0.53, Math.PI, 0);
    ctx.fillStyle = '#e8e3d5'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
    circle(ctx, cx, groundY - s * 1.95, s * 0.34, 'rgba(253,230,138,0.0)', 'rgba(253,230,138,0.85)'); // halo
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(cx - s * 0.11, groundY - s * 1.14, s * 0.22, s * 0.64);
    ctx.fillRect(cx - s * 0.31, groundY - s * 0.97, s * 0.62, s * 0.22);
    line(ctx, cx + s * 0.85, groundY, cx + s * 0.85, groundY - s * 1.85, '#3b2a18', s * 0.14);
    circle(ctx, cx + s * 0.85, groundY - s * 2.05, s * 0.4, 'rgba(253,230,138,0.3)');
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(cx + s * 0.77, groundY - s * 2.32, s * 0.16, s * 0.56);
    ctx.fillRect(cx + s * 0.59, groundY - s * 2.14, s * 0.52, s * 0.16);
  } else if (cls === 'brute') {
    for (const dir of [-1, 1])
      poly(ctx, [[cx + dir * s * 0.34, groundY - s * 1.72], [cx + dir * s * 1.18, groundY - s * 2.14],
                 [cx + dir * s * 0.62, groundY - s * 1.32]], '#d8cfb8', ink);
    line(ctx, cx - s * 0.34, groundY - s * 1.62, cx + s * 0.34, groundY - s * 1.62, ink, s * 0.16);
    poly(ctx, [[cx - s * 0.2, groundY - s * 1.18], [cx + s * 0.2, groundY - s * 1.18],
               [cx, groundY - s * 0.94]], '#e7e5e4', ink); // fangs/jaw plate
    line(ctx, cx + s * 0.85, groundY - s * 0.42, cx + s * 1.55, groundY - s * 1.72, '#2a1a10', s * 0.3);
    rr(ctx, cx + s * 1.28, groundY - s * 2.14, s * 0.62, s * 0.52, 5);
    ctx.fillStyle = '#4b3a2a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
    for (let i = 0; i < 3; i++)
      poly(ctx, [[cx + s * (1.36 + i * 0.2), groundY - s * 2.14],
                 [cx + s * (1.46 + i * 0.2), groundY - s * 2.34],
                 [cx + s * (1.56 + i * 0.2), groundY - s * 2.14]], '#d8cfb8', ink);
    circle(ctx, cx - bodyW * 0.62, groundY - s * 1.14, s * 0.3, '#57534e', ink); // spiked pauldron
  } else if (cls === 'guardian') { // boss: crowned, horned, throne maul, ember core
    for (const dir of [-1, 1])
      poly(ctx, [[cx + dir * s * 0.36, groundY - s * 1.74], [cx + dir * s * 1.3, groundY - s * 2.3],
                 [cx + dir * s * 0.66, groundY - s * 1.3]], '#d8cfb8', ink);
    // gold crown with three spikes + ember gem
    poly(ctx, [[cx - s * 0.52, groundY - s * 1.78], [cx - s * 0.52, groundY - s * 2.14],
               [cx - s * 0.26, groundY - s * 1.9], [cx, groundY - s * 2.26],
               [cx + s * 0.26, groundY - s * 1.9], [cx + s * 0.52, groundY - s * 2.14],
               [cx + s * 0.52, groundY - s * 1.78]], '#e8b34b', '#5c4510');
    circle(ctx, cx, groundY - s * 1.9, s * 0.13, '#ef4444', ink);
    line(ctx, cx - s * 0.36, groundY - s * 1.6, cx + s * 0.36, groundY - s * 1.6, ink, s * 0.17);
    poly(ctx, [[cx - s * 0.22, groundY - s * 1.16], [cx + s * 0.22, groundY - s * 1.16],
               [cx, groundY - s * 0.9]], '#e7e5e4', ink); // fanged jaw plate
    circle(ctx, cx, groundY - s * 0.86, s * 0.3, 'rgba(249,115,22,0.35)'); // ember core
    circle(ctx, cx, groundY - s * 0.86, s * 0.19, '#f97316', '#fde68a');
    circle(ctx, cx, groundY - s * 0.86, s * 0.09, '#fff7cc');
    // huge throne maul
    line(ctx, cx + s * 0.9, groundY - s * 0.36, cx + s * 1.66, groundY - s * 1.86, '#2a1a10', s * 0.34);
    rr(ctx, cx + s * 1.34, groundY - s * 2.34, s * 0.78, s * 0.62, 6);
    ctx.fillStyle = '#3d2436'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#e8b34b'; ctx.stroke();
    for (let i = 0; i < 3; i++)
      poly(ctx, [[cx + s * (1.42 + i * 0.26), groundY - s * 2.34],
                 [cx + s * (1.55 + i * 0.26), groundY - s * 2.58],
                 [cx + s * (1.68 + i * 0.26), groundY - s * 2.34]], '#d8cfb8', ink);
    circle(ctx, cx - bodyW * 0.62, groundY - s * 1.14, s * 0.34, '#57534e', '#e8b34b');
    circle(ctx, cx + bodyW * 0.62, groundY - s * 1.14, s * 0.34, '#57534e', '#e8b34b');
  } else if (cls === 'raider') {
    ctx.fillStyle = '#0b0e16'; ctx.fillRect(cx - s * 0.46, groundY - s * 1.62, s * 0.92, s * 0.32);
    poly(ctx, [[cx - s * 0.5, groundY - s * 1.86], [cx, groundY - s * 2.14], [cx + s * 0.5, groundY - s * 1.86]],
         '#2a0f0f', ink); // jagged helm
    line(ctx, cx + s * 0.62, groundY - s * 0.3, cx + s * 1.08, groundY - s * 1.78, '#2a1a10', s * 0.16);
    poly(ctx, [[cx + s * 1.04, groundY - s * 2.06], [cx + s * 1.76, groundY - s * 1.8],
               [cx + s * 1.7, groundY - s * 1.16], [cx + s * 1.02, groundY - s * 1.34]], '#9fb3c8', ink);
    line(ctx, cx + s * 1.68, groundY - s * 1.78, cx + s * 1.64, groundY - s * 1.2, 'rgba(185,28,28,0.8)', s * 0.08);
  } else if (cls === 'hexer') {
    circle(ctx, cx + s * 0.9, groundY - s * 1.08, s * 0.56, 'rgba(168,85,247,0.28)');
    circle(ctx, cx + s * 0.9, groundY - s * 1.08, s * 0.35, '#7c3aed', '#e9d5ff');
    circle(ctx, cx + s * 0.9, groundY - s * 1.08, s * 0.16, '#f3e8ff');
    line(ctx, cx + s * 0.42, groundY - s * 0.82, cx + s * 0.72, groundY - s * 1.02, c.skin, s * 0.17);
    for (let i = 0; i < 3; i++)
      circle(ctx, cx - s * (0.7 + i * 0.24), groundY - s * (1.5 + i * 0.3), s * 0.08, 'rgba(192,132,252,0.9)');
  } else if (cls === 'slinger') {
    ctx.beginPath(); ctx.arc(cx, groundY - s * 1.66, s * 0.48, Math.PI, 0);
    ctx.fillStyle = '#292524'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + s * 0.9, groundY - s * 1.92, s * 0.45, 0, Math.PI * 2);
    ctx.lineWidth = s * 0.12; ctx.strokeStyle = '#a8a29e'; ctx.stroke();
    circle(ctx, cx + s * 1.35, groundY - s * 1.92, s * 0.18, '#78716c', ink);
    line(ctx, cx + s * 0.46, groundY - s * 0.92, cx + s * 0.74, groundY - s * 1.6, c.skin, s * 0.17);
  } else if (cls === 'lancer') {
    poly(ctx, [[cx - s * 0.12, groundY - s * 1.82], [cx + s * 0.62, groundY - s * 2.24],
               [cx + s * 0.18, groundY - s * 1.72]], '#0f766e', ink);
    line(ctx, cx - s * 1.45, groundY - s * 0.2, cx + s * 1.62, groundY - s * 1.96, '#2a1a10', s * 0.14);
    poly(ctx, [[cx + s * 1.68, groundY - s * 2.0], [cx + s * 1.28, groundY - s * 1.84],
               [cx + s * 1.44, groundY - s * 1.58]], '#cbd5e1', ink);
    poly(ctx, [[cx + s * 1.3, groundY - s * 1.78], [cx + s * 1.02, groundY - s * 1.62],
               [cx + s * 1.28, groundY - s * 1.5]], '#b91c1c', ink); // pennant
    circle(ctx, cx - s * 0.85, groundY - s * 0.82, s * 0.37, '#0b3b36', '#5eead4');
    circle(ctx, cx - s * 0.85, groundY - s * 0.82, s * 0.14, '#99f6e4', ink);
  }
}

function drawUnit(ctx, unit, view) {
  const c = tileCenter(unit.x, unit.y);
  const ox = (view.offsets?.get(unit.id)?.x) || 0;
  const oy = (view.offsets?.get(unit.id)?.y) || 0;
  const cx = c.x + ox, groundY = c.y + 19 + oy;
  const s = unit.cls === 'guardian' ? 33 : unit.cls === 'brute' ? 26 : 23;
  // soft shadow + team base ring with glow
  ctx.beginPath(); ctx.ellipse(cx + 3, groundY + 5, 36, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
  const ringR = unit.cls === 'guardian' ? 44 : 35;
  ctx.beginPath(); ctx.ellipse(cx, groundY + 3, ringR, 9.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'hero' ? 'rgba(37,99,235,0.35)' : 'rgba(185,28,28,0.38)';
  ctx.fill(); ctx.lineWidth = 3;
  ctx.strokeStyle = unit.side === 'hero' ? '#60a5fa' : '#f87171'; ctx.stroke();
  if (unit.id === view.activeId) {
    const pulse = 1 + Math.sin(view.time * 5) * 0.05;
    ctx.beginPath(); ctx.ellipse(cx, groundY + 3, 42 * pulse, 13.5 * pulse, 0, 0, Math.PI * 2);
    ctx.lineWidth = 4; ctx.strokeStyle = '#e8b34b'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, groundY + 3, 48 * pulse, 16 * pulse, 0, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(232,179,75,0.45)'; ctx.stroke();
    const bob = Math.sin(view.time * 5) * 3;
    poly(ctx, [[cx - 11, groundY - s * 2.62 + bob], [cx + 11, groundY - s * 2.62 + bob],
               [cx, groundY - s * 2.62 + 13 + bob]], '#e8b34b', '#5c4510');
  }
  drawUnitFigure(ctx, unit.cls, cx, groundY, s, unit.flash);
  // HP bar + number
  const bw = 54, bx = cx - bw / 2, by = groundY + 9;
  ctx.fillStyle = 'rgba(2,6,16,0.85)'; ctx.fillRect(bx - 2, by - 2, bw + 4, 11);
  ctx.fillStyle = '#2a0a0a'; ctx.fillRect(bx, by, bw, 7);
  const hpGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  if (unit.side === 'hero') { hpGrad.addColorStop(0, '#16a34a'); hpGrad.addColorStop(1, '#4ade80'); }
  else { hpGrad.addColorStop(0, '#b91c1c'); hpGrad.addColorStop(1, '#f87171'); }
  ctx.fillStyle = hpGrad;
  ctx.fillRect(bx, by, bw * Math.max(0, unit.hp / unit.maxHp), 7);
  label(ctx, String(unit.hp), cx + bw / 2 + 13, by + 3, 16, '#ffffff', 'center', 900);
  const status = [];
  if (unit.marked > 0) status.push('◎ MARK');
  if (unit.pinned > 0) status.push('⚓ PIN');
  if (unit.cursed > 0) status.push('✦ CURSE');
  if (status.length) { // one combined pill, never a stack over the head
    const text = status.join(' · ');
    ctx.font = '800 12px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 18, py = groundY - s * 2.72;
    rr(ctx, cx - w / 2, py - 9, w, 18, 9);
    ctx.fillStyle = unit.marked > 0 ? '#b91c1c' : unit.pinned > 0 ? '#1d4ed8' : '#6d28d9';
    ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = '#e8b34b'; ctx.stroke();
    label(ctx, text, cx, py + 1, 12, '#ffffff');
  }
}

// --------------------------------------------------------------- overlays ---
function drawOverlays(ctx, view) {
  const { tileW: tw, tileH: th } = BOARD;
  if (view.moveTiles) for (const node of view.moveTiles.values()) {
    if (node.cost === 0) continue;
    const px = BOARD.x + node.x * tw, py = BOARD.y + node.y * th;
    ctx.fillStyle = 'rgba(59,130,246,0.15)'; ctx.fillRect(px + 2, py + 2, tw - 4, th - 4);
    ctx.strokeStyle = 'rgba(147,197,253,0.6)'; ctx.lineWidth = 1.8;
    ctx.strokeRect(px + 2, py + 2, tw - 4, th - 4);
    circle(ctx, px + tw / 2, py + th / 2, 3, 'rgba(219,234,254,0.55)');
  }
  if (view.rangeTiles) for (const t of view.rangeTiles) {
    const px = BOARD.x + t.x * tw, py = BOARD.y + t.y * th, L = 11;
    ctx.fillStyle = 'rgba(220,38,38,0.05)'; ctx.fillRect(px + 2, py + 2, tw - 4, th - 4);
    ctx.strokeStyle = 'rgba(248,113,113,0.85)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const [cx, cy, dx, dy] of [[px + 3, py + 3, 1, 1], [px + tw - 3, py + 3, -1, 1],
                                    [px + 3, py + th - 3, 1, -1], [px + tw - 3, py + th - 3, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L);
      ctx.stroke();
    }
  }
  if (view.pathTiles && view.pathTiles.length > 1) {
    const pts = view.pathTiles.map(p => tileCenter(p.x, p.y));
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.lineWidth = 6; ctx.strokeStyle = '#e8b34b'; ctx.setLineDash([1, 13]);
    ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    poly(ctx, [[b.x + Math.cos(ang) * 14, b.y + Math.sin(ang) * 14],
               [b.x + Math.cos(ang + 2.5) * 13, b.y + Math.sin(ang + 2.5) * 13],
               [b.x + Math.cos(ang - 2.5) * 13, b.y + Math.sin(ang - 2.5) * 13]], '#e8b34b', '#5c4510');
  }
  if (view.aimFrom && view.aimTo) {
    const a = tileCenter(view.aimFrom.x, view.aimFrom.y);
    const b = tileCenter(view.aimTo.x, view.aimTo.y);
    line(ctx, a.x, a.y - 20, b.x, b.y - 20, 'rgba(248,113,113,0.9)', 3.5, [9, 7]);
    circle(ctx, b.x, b.y - 20, 18, null, '#ef4444');
    circle(ctx, b.x, b.y - 20, 24, 'rgba(239,68,68,0.14)');
    line(ctx, b.x - 25, b.y - 20, b.x - 11, b.y - 20, '#ef4444', 3.5);
    line(ctx, b.x + 11, b.y - 20, b.x + 25, b.y - 20, '#ef4444', 3.5);
    line(ctx, b.x, b.y - 45, b.x, b.y - 31, '#ef4444', 3.5);
  }
  if (view.hoverTile) {
    const px = BOARD.x + view.hoverTile.x * tw, py = BOARD.y + view.hoverTile.y * th;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
    ctx.strokeRect(px + 3, py + 3, tw - 6, th - 6);
  }
  if (view.cursor) {
    const px = BOARD.x + view.cursor.x * tw, py = BOARD.y + view.cursor.y * th;
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 3.5; ctx.setLineDash([8, 6]);
    ctx.strokeRect(px + 5, py + 5, tw - 10, th - 10); ctx.setLineDash([]);
  }
  // discreet dark callout pills (small — the board does the talking)
  for (const callout of view.callouts || []) {
    const target = tileCenter(callout.tile.x, callout.tile.y);
    ctx.font = '800 13px system-ui, sans-serif';
    const w = ctx.measureText(callout.text).width + 22;
    line(ctx, callout.x, callout.y + 12, target.x, target.y - 6, callout.color, 2.5);
    poly(ctx, [[target.x, target.y + 3], [target.x - 7, target.y - 9], [target.x + 7, target.y - 9]],
         callout.color, '#0b0e16');
    rr(ctx, callout.x - w / 2, callout.y - 12, w, 24, 12);
    ctx.fillStyle = 'rgba(8,12,24,0.92)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = callout.color; ctx.stroke();
    label(ctx, callout.text, callout.x, callout.y + 1, 13, '#f3ead2');
  }
}

// ------------------------------------------------------- enemy intent ------
/** The three biggest telegraphed threats get a full forecast pill; every other
 *  foe gets only a small ! badge + a thin arrow, so the board stays readable. */
function rankedThreats(view) {
  return (view.intents || [])
    .filter(i => i.targetId)
    .sort((a, b) => (b.lethal - a.lethal) || (b.dmg - a.dmg) || (b.hit - a.hit))
    .slice(0, 3)
    .map(i => i.enemyId);
}

/** Dashed crimson arrows: each foe telegraphs the hero it will hit next turn.
 *  Bold for the top-3 threats, hairline for the rest. */
function drawIntentArrows(ctx, view) {
  const top = new Set(rankedThreats(view));
  for (const intent of view.intents || []) {
    if (!intent.targetId) continue;
    const foe = view.state.units.find(u => u.id === intent.enemyId);
    const hero = view.state.units.find(u => u.id === intent.targetId);
    if (!foe || !hero || foe.hp <= 0 || hero.hp <= 0) continue;
    const bold = top.has(intent.enemyId);
    const a = tileCenter(foe.x, foe.y), b = tileCenter(hero.x, hero.y);
    const ang = Math.atan2((b.y - 28) - (a.y - 28), b.x - a.x);
    const tx = b.x - Math.cos(ang) * 32, ty = b.y - 28 - Math.sin(ang) * 32;
    line(ctx, a.x, a.y - 28, tx, ty,
         bold ? 'rgba(248,113,113,0.55)' : 'rgba(248,113,113,0.2)', bold ? 2.6 : 1.7, [7, 7]);
    const ah = bold ? 11 : 8;
    poly(ctx, [[tx + Math.cos(ang) * ah, ty + Math.sin(ang) * ah],
               [tx + Math.cos(ang + 2.6) * ah * 0.9, ty + Math.sin(ang + 2.6) * ah * 0.9],
               [tx + Math.cos(ang - 2.6) * ah * 0.9, ty + Math.sin(ang - 2.6) * ah * 0.9]],
         bold ? 'rgba(239,68,68,0.95)' : 'rgba(239,68,68,0.55)', '#450a0a');
  }
}

/** Full forecast pills for the top-3 threats only, placed in the emptiest spot
 *  around the foe (scored against unit bodies + already-placed pills, so a pill
 *  never sits on a unit); all other foes get a small ! / ➤ / ✕ badge. The
 *  INCOMING total lives in the side panel, off the board. */
function drawIntentPills(ctx, view) {
  const top = new Set(rankedThreats(view));
  const boardR = BOARD.x + COLS * BOARD.tileW, boardB = BOARD.y + ROWS * BOARD.tileH;
  const bodies = view.state.units.filter(u => u.hp > 0).map(u => {
    const c = tileCenter(u.x, u.y);
    const s = u.cls === 'guardian' ? 33 : u.cls === 'brute' ? 26 : 23;
    return { x1: c.x - 32, x2: c.x + 32, y1: c.y + 19 - s * 2.05, y2: c.y + 31 };
  });
  const placed = [];
  const overlap = (r, o) => Math.max(0, Math.min(r.x2, o.x2) - Math.max(r.x1, o.x1)) *
                            Math.max(0, Math.min(r.y2, o.y2) - Math.max(r.y1, o.y1));
  for (const intent of view.intents || []) {
    const foe = view.state.units.find(u => u.id === intent.enemyId);
    if (!foe || foe.hp <= 0) continue;
    const c = tileCenter(foe.x, foe.y);
    const s = foe.cls === 'guardian' ? 33 : foe.cls === 'brute' ? 26 : 23;
    const groundY = c.y + 19;
    if (!top.has(intent.enemyId)) { // small badge at the foe's shoulder
      const bx = Math.min(boardR - 14, c.x + 38), by = groundY - s * 1.62;
      const glyph = intent.targetId ? '!' : intent.advance ? '➤' : '✕';
      circle(ctx, bx, by, 11.5, intent.targetId ? 'rgba(127,29,29,0.96)' : 'rgba(24,27,36,0.92)',
             intent.targetId ? '#f87171' : '#6b7280');
      label(ctx, glyph, bx, by + 1, 13.5, intent.targetId ? '#ffe9e9' : '#c9cdd6', 'center', 900);
      continue;
    }
    const text = `→ ${intent.targetName} −${intent.dmg} · ${intent.hit}%${intent.lethal ? ' ☠' : ''}`;
    ctx.font = '800 13.5px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 20, h = 23;
    const hasStatus = foe.marked > 0 || foe.pinned > 0 || foe.cursed > 0;
    const side = w / 2 + 44;
    const candidates = [
      [c.x, groundY - s * 2.72 - (hasStatus ? 22 : 0) - 14], // above head/status
      [c.x - side, groundY - s * 2.1], [c.x + side, groundY - s * 2.1],
      [c.x - side, groundY - s * 1.15], [c.x + side, groundY - s * 1.15],
      [c.x, groundY + 34], // below feet
      [c.x - side, groundY + 16], [c.x + side, groundY + 16],
    ];
    let best = null;
    for (const [cx0, cy0] of candidates) {
      const px = Math.max(BOARD.x + w / 2 + 2, Math.min(boardR - w / 2 - 2, cx0));
      const py = Math.max(BOARD.y + h / 2 + 2, Math.min(boardB - h / 2 - 2, cy0));
      const r = { x1: px - w / 2, x2: px + w / 2, y1: py - h / 2, y2: py + h / 2 };
      let score = bodies.reduce((sum, b) => sum + overlap(r, b), 0) * 3 +
                  placed.reduce((sum, b) => sum + overlap(r, b), 0) * 6 +
                  Math.abs(px - cx0) + Math.abs(py - cy0);
      if (!best || score < best.score) best = { px, py, r, score };
    }
    placed.push(best.r);
    rr(ctx, best.px - w / 2, best.py - h / 2, w, h, h / 2);
    ctx.fillStyle = 'rgba(69,10,10,0.96)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#f87171'; ctx.stroke();
    label(ctx, text, best.px, best.py + 1, 13.5, '#ffe9e9');
  }
}

/** Full board: terrain, overlays, units (back row first), effects, floaters. */
export function drawBoard(ctx, view) {
  drawTerrain(ctx, view.state, view.time);
  drawOverlays(ctx, view);
  drawIntentArrows(ctx, view);
  const units = view.state.units.filter(u => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of units) drawUnit(ctx, u, view);
  drawIntentPills(ctx, view);
  for (const ex of view.explosions || []) {
    const c = tileCenter(ex.x, ex.y);
    const r = 20 + ex.t * 150;
    circle(ctx, c.x, c.y - 16, r * 1.25, `rgba(249,115,22,${Math.max(0, 0.22 - ex.t * 0.24)})`);
    circle(ctx, c.x, c.y - 16, r, `rgba(249,115,22,${Math.max(0, 0.5 - ex.t * 0.55)})`);
    circle(ctx, c.x, c.y - 16, r * 0.62, `rgba(253,224,71,${Math.max(0, 0.7 - ex.t * 0.75)})`);
    circle(ctx, c.x, c.y - 16, r * 0.3, `rgba(255,247,204,${Math.max(0, 0.9 - ex.t)})`);
    circle(ctx, c.x, c.y - 16, r, null, `rgba(239,68,68,${Math.max(0, 0.9 - ex.t)})`);
    for (let i = 0; i < 14; i++) { // sparks
      const ang = hash(i, 5, 3) * Math.PI * 2, dist = r * (0.5 + hash(i, 9, 4) * 0.8);
      circle(ctx, c.x + Math.cos(ang) * dist, c.y - 16 + Math.sin(ang) * dist * 0.62,
             2.6, `rgba(251,191,36,${Math.max(0, 0.95 - ex.t)})`);
    }
    for (let i = 0; i < 5; i++) // smoke puffs
      circle(ctx, c.x + (hash(i, 2, 6) - 0.5) * r * 1.2, c.y - 30 - ex.t * 34 - i * 6,
             13 + ex.t * 16, `rgba(40,36,44,${Math.max(0, 0.35 - ex.t * 0.3)})`);
  }
  for (const p of view.projectiles || []) {
    const x = p.x1 + (p.x2 - p.x1) * p.t, y = p.y1 + (p.y2 - p.y1) * p.t - Math.sin(p.t * Math.PI) * 28;
    line(ctx, p.x1, p.y1, x, y, 'rgba(232,179,75,0.5)', 3, [6, 6]);
    circle(ctx, x, y, 9, 'rgba(251,191,36,0.3)');
    circle(ctx, x, y, 5.5, p.color || '#facc15', '#5c4510');
  }
  for (const f of view.floaters || []) {
    label(ctx, f.text, f.x, f.y - f.t * 46, f.size || 26, f.color, 'center', 900);
  }
}
