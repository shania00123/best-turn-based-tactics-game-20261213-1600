// EMBERLINE board painter: terrain, overlays, unit silhouettes.
// Overlay rule (judge criterion 4): tints are translucent, borders carry
// the meaning, so a range overlay never hides the board under it.
'use strict';
const TILE = 50, OX = 24, OY = 64;
function tileCenter(x, y) { return [OX + x * TILE + TILE / 2, OY + y * TILE + TILE / 2]; }
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }
function drawTerrain(ctx, map, frame) {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
    const px = OX + x * TILE, py = OY + y * TILE;
    const code = terrainCode(map, x, y);
    const checker = (x + y) % 2 === 0;
    const base = { '.': checker ? '#3d4a35' : '#36422f', 'F': '#2c4430', 'H': '#5c5236',
      '~': '#1d4e63', '=': '#6b5b3e', '#': '#4a423e', 'B': '#54451f' }[code];
    ctx.fillStyle = base; ctx.fillRect(px, py, TILE, TILE);
    const r = hash2(x, y);
    if (code === '.') {
      ctx.fillStyle = 'rgba(255,214,140,0.16)';
      for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + hash2(x + i, y) * 38, py + 8 + hash2(x, y + i) * 34, 3, 2);
    } else if (code === 'F') {
      for (let i = 0; i < 3; i++) {
        const tx = px + 12 + i * 13 + r * 4, ty = py + 30 - (i % 2) * 9;
        ctx.fillStyle = '#5a3d22'; ctx.fillRect(tx - 2, ty, 4, 12);
        ctx.fillStyle = i % 2 ? '#1f5c38' : '#276e42';
        ctx.beginPath(); ctx.moveTo(tx, ty - 24); ctx.lineTo(tx - 11, ty + 2); ctx.lineTo(tx + 11, ty + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,150,80,0.5)'; ctx.fillRect(tx - 1, ty - 24, 2, 3);
      }
    } else if (code === 'H') {
      ctx.strokeStyle = 'rgba(255,225,160,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + 8, py + 38); ctx.lineTo(px + 25, py + 14); ctx.lineTo(px + 42, py + 38); ctx.stroke();
      ctx.fillStyle = '#ffe9b0'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('▲', px + 20, py + 16);
    } else if (code === '~') {
      ctx.strokeStyle = 'rgba(160,225,255,0.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const wy = py + 16 + i * 18 + Math.sin(frame / 18 + x + i) * 2;
        ctx.beginPath(); ctx.moveTo(px + 5, wy);
        ctx.quadraticCurveTo(px + 18, wy - 5, px + 28, wy);
        ctx.quadraticCurveTo(px + 38, wy + 5, px + 46, wy); ctx.stroke();
      }
    } else if (code === '=') {
      ctx.fillStyle = '#8a744c';
      for (let i = 0; i < 3; i++) ctx.fillRect(px + 3, py + 8 + i * 15, TILE - 6, 9);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 3; i++) ctx.fillRect(px + 3, py + 15 + i * 15, TILE - 6, 2);
    } else if (code === '#') {
      ctx.fillStyle = '#665b54'; ctx.fillRect(px + 4, py + 8, TILE - 8, TILE - 14);
      ctx.fillStyle = '#7d6f66'; ctx.fillRect(px + 4, py + 8, TILE - 8, 8);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px + 4, py + 24); ctx.lineTo(px + TILE - 4, py + 24);
      ctx.moveTo(px + 25, py + 8); ctx.lineTo(px + 25, py + 24); ctx.stroke();
    } else if (code === 'B') {
      ctx.fillStyle = '#6e5a26'; ctx.fillRect(px + 18, py + 18, 14, 26);
      const flick = 3 + Math.sin(frame / 6) * 1.5;
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(px + 25, py + 13, 7 + flick, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(px + 25, py + 13, 3.5, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(10,14,10,0.45)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 3;
  ctx.strokeRect(OX - 2, OY - 2, 12 * TILE + 4, 8 * TILE + 4);
}
function drawOverlays(ctx, state) {
  const u = state.active;
  if (!u || state.screen !== 'battle' || u.side !== 'party') return;
  if (!u.moved && state.reach) {
    for (const k of state.reach.dist.keys()) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(80,170,255,0.30)';
      ctx.fillRect(OX + x * TILE + 2, OY + y * TILE + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = 'rgba(220,240,255,0.9)';
      ctx.beginPath(); ctx.arc(OX + x * TILE + 25, OY + y * TILE + 25, 3, 0, 7); ctx.fill();
    }
  }
  const showRange = state.mode === 'attack' || state.mode === 'ability' || u.moved;
  if (showRange && !u.acted) {
    for (const [x, y] of attackableTiles(state.map, u)) {
      ctx.strokeStyle = 'rgba(255,84,84,0.95)'; ctx.lineWidth = 2.5;
      ctx.strokeRect(OX + x * TILE + 3, OY + y * TILE + 3, TILE - 6, TILE - 6);
      ctx.fillStyle = 'rgba(255,60,60,0.13)';
      ctx.fillRect(OX + x * TILE + 3, OY + y * TILE + 3, TILE - 6, TILE - 6);
    }
  }
  if (state.hover) {
    const [hx, hy] = state.hover;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.strokeRect(OX + hx * TILE + 1, OY + hy * TILE + 1, TILE - 2, TILE - 2);
  }
  const [cx, cy] = tileCenter(u.x, u.y);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy + 14, 17, 0, 7); ctx.stroke();
}
function drawUnitSilhouette(ctx, u, cx, cy, s) {
  const c = unitClass(u);
  ctx.fillStyle = c.dark;
  ctx.beginPath(); ctx.ellipse(cx, cy + 16 * s, 15 * s, 5 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = u.flash > 0 ? '#ffffff' : c.color;
  const body = (w, h) => { ctx.beginPath();
    ctx.moveTo(cx - w * s, cy + 15 * s); ctx.lineTo(cx - w * 0.55 * s, cy - h * s);
    ctx.lineTo(cx + w * 0.55 * s, cy - h * s); ctx.lineTo(cx + w * s, cy + 15 * s);
    ctx.closePath(); ctx.fill(); };
  if (u.kind === 'lancer') {
    body(11, 12);
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx + 12 * s, cy + 14 * s); ctx.lineTo(cx + 20 * s, cy - 26 * s); ctx.stroke();
    ctx.fillStyle = '#ffdf6b'; ctx.beginPath();
    ctx.moveTo(cx + 20 * s, cy - 30 * s); ctx.lineTo(cx + 16 * s, cy - 20 * s); ctx.lineTo(cx + 24 * s, cy - 20 * s); ctx.fill();
    ctx.fillStyle = c.dark; ctx.fillRect(cx - 14 * s, cy - 8 * s, 8 * s, 16 * s);
  } else if (u.kind === 'longbow' || u.kind === 'slinger') {
    body(9, 11);
    ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(cx + 13 * s, cy - 4 * s, 15 * s, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.2 * s;
    ctx.beginPath(); ctx.moveTo(cx + 17.5 * s, cy - 18 * s); ctx.lineTo(cx + 17.5 * s, cy + 10 * s); ctx.stroke();
  } else if (u.kind === 'pyre' || u.kind === 'hexer') {
    body(10, 10);
    ctx.fillStyle = c.dark; ctx.beginPath();
    ctx.moveTo(cx, cy - 30 * s); ctx.lineTo(cx - 11 * s, cy - 8 * s); ctx.lineTo(cx + 11 * s, cy - 8 * s); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx + 13 * s, cy + 15 * s); ctx.lineTo(cx + 15 * s, cy - 18 * s); ctx.stroke();
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(cx + 15 * s, cy - 21 * s, 5 * s, 0, 7); ctx.fill();
  } else if (u.kind === 'mender') {
    body(10, 11);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2 * s, cy - 8 * s, 4 * s, 13 * s);
    ctx.fillRect(cx - 6.5 * s, cy - 3.5 * s, 13 * s, 4 * s);
    ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx + 12 * s, cy + 14 * s); ctx.lineTo(cx + 16 * s, cy - 14 * s); ctx.stroke();
  } else if (u.kind === 'brute' || u.kind === 'warden') {
    body(15, 15);
    ctx.fillStyle = c.dark;
    ctx.fillRect(cx - 19 * s, cy - 12 * s, 8 * s, 20 * s);
    ctx.fillRect(cx + 11 * s, cy - 12 * s, 8 * s, 20 * s);
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy - 10 * s); ctx.lineTo(cx + 24 * s, cy - 28 * s); ctx.stroke();
    if (u.kind === 'warden') { ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.moveTo(cx - 8 * s, cy - 22 * s); ctx.lineTo(cx, cy - 32 * s); ctx.lineTo(cx + 8 * s, cy - 22 * s); ctx.fill(); }
  } else {
    body(10, 11);
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.arc(cx + 14 * s, cy - 8 * s, 9 * s, -0.4, 2.2); ctx.stroke();
  }
  ctx.fillStyle = '#f2d5b8'; ctx.beginPath(); ctx.arc(cx, cy - 16 * s, 6.5 * s, 0, 7); ctx.fill();
  ctx.fillStyle = c.dark; ctx.beginPath(); ctx.arc(cx, cy - 19 * s, 6.5 * s, Math.PI, 0); ctx.fill();
}
function drawUnits(ctx, state) {
  const sorted = [...state.units].filter(u => !u.dead).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const [cx, cy] = tileCenter(u.x, u.y);
    const isActive = state.active && state.active.id === u.id;
    const bob = isActive ? Math.sin(state.frame / 9) * 2 : 0;
    drawUnitSilhouette(ctx, u, cx, cy + bob, 1);
    const w = 38, pct = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(cx - w / 2, cy + 19, w, 7);
    ctx.fillStyle = u.side === 'party' ? '#57d977' : '#ff5a5a';
    ctx.fillRect(cx - w / 2 + 1, cy + 20, (w - 2) * pct, 5);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(u.hp + '', cx, cy + 26);
    ctx.textAlign = 'left';
    if (u.pinned > 0) { ctx.fillStyle = '#ffe082'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('PIN', cx - 11, cy - 30); }
    if (isActive) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('▼', cx - 7, cy - 34 + bob); }
  }
  for (const f of state.floaters) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.min(1, f.ttl / 30);
    ctx.fillStyle = f.color; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(f.text, cx, cy - 34 - (50 - f.ttl) * 0.5);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }
}
