// EMBERLINE HUD: turn-order strip, unit card, damage preview, log, buttons.
'use strict';
function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(18,22,26,0.92)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,77,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText(title, x + 12, y + 19);
  }
}
function drawTurnOrder(ctx, state) {
  panel(ctx, 16, 8, 1248, 48, null);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText('TURN ORDER', 28, 37);
  ctx.fillStyle = '#aebfd0'; ctx.font = '12px sans-serif';
  ctx.fillText('Round ' + state.round + ' · ' + state.map.name, 28, 51);
  const queue = state.queue.filter(u => !u.dead);
  let x = 150;
  queue.forEach((u, i) => {
    const c = unitClass(u);
    const active = state.active && u.id === state.active.id;
    const w = active ? 104 : 82;
    ctx.fillStyle = active ? '#5a4512' : (u.side === 'party' ? '#1d3325' : '#3a1d24');
    ctx.beginPath(); ctx.roundRect(x, 14, w, 36, 7); ctx.fill();
    ctx.strokeStyle = active ? '#ffd166' : c.color; ctx.lineWidth = active ? 2.5 : 1.2; ctx.stroke();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 15, 32, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px sans-serif';
    ctx.fillText(c.hero, x + 27, 30);
    ctx.font = '10px sans-serif'; ctx.fillStyle = '#cfd8dc';
    ctx.fillText(({pyre:'Pyre',lancer:'Lancer',longbow:'Longbow',mender:'Mender',raider:'Raider',slinger:'Slinger',brute:'Brute',hexer:'Hexer',warden:'Warden'})[u.kind] + ' ' + u.hp + 'hp', x + 27, 43);
    if (i < queue.length - 1) { ctx.fillStyle = '#8fa3b8'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('›', x + w + 3, 37); }
    x += w + 12;
  });
}
function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line, x, y); y += lh; lines++; line = '';
      if (lines >= (maxLines || 99)) return y;
    }
    line += w + ' ';
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}
function drawSidePanel(ctx, state) {
  const X = 648, W = 616;
  panel(ctx, X, 64, W, 400, null);
  const u = state.active;
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 19px sans-serif';
  ctx.fillText(state.map.name, X + 16, 90);
  ctx.fillStyle = '#d7e3ee'; ctx.font = '13px sans-serif';
  ctx.fillText(state.map.brief, X + 16, 109);
  ctx.fillStyle = '#8fd8ff'; ctx.font = 'bold 13px sans-serif';
  const foesLeft = state.units.filter(v => v.side === 'foe' && !v.dead).length;
  ctx.fillText('Objective: ' + state.map.objective + '  ·  enemies left: ' + foesLeft, X + 16, 128);
  if (!u) return;
  const c = unitClass(u);
  ctx.fillStyle = c.color; ctx.font = 'bold 17px sans-serif';
  const phase = u.side === 'party' ? (u.moved ? '— choose attack / ability / wait' : '— blue tiles: move (cost = terrain)')
    : '— enemy turn';
  ctx.fillText((u.side === 'party' ? '▶ ' : '☠ ') + unitLabel(u) + ' ' + phase, X + 16, 154);
  ctx.fillStyle = '#e8eef2'; ctx.font = '13px sans-serif';
  const [lo, hi] = effectiveRange(state.map, u);
  ctx.fillText('HP ' + u.hp + '/' + u.maxHp + '   Move ' + Math.max(1, c.move - u.pinned) +
    '   Range ' + lo + (hi > lo ? '-' + hi : '') + '   ' + c.weapon + ' ' + c.dmg + ' dmg @ ' + c.hit + '%' +
    (u.side === 'party' ? '   Ability: ' + c.ability + (u.cdLeft > 0 ? ' (ready in ' + u.cdLeft + ')' : ' READY') : ''), X + 16, 174);
  // Buttons row (clickable; rects registered on state)
  state.buttons = [];
  if (u.side === 'party' && state.screen === 'battle') {
    const defs = [
      ['attack', '⚔ Attack [A]', !u.acted],
      ['ability', '✦ ' + c.ability + ' [Q]', abilityReady(u) && !u.acted],
      ['wait', '⏭ Wait [Space]', true],
      ['undo', '↩ Undo move [U]', u.moved && !u.acted],
    ];
    let bx = X + 16;
    for (const [id, label, enabled] of defs) {
      const w = id === 'ability' ? 196 : (id === 'wait' ? 128 : 118);
      ctx.fillStyle = state.mode === id ? '#7a5a16' : (enabled ? '#26313c' : '#1a2027');
      ctx.beginPath(); ctx.roundRect(bx, 186, w, 32, 7); ctx.fill();
      ctx.strokeStyle = enabled ? '#c9a24d' : '#3a444f'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = enabled ? '#ffffff' : '#6b7885'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(label, bx + 10, 207);
      state.buttons.push({ id, x: bx, y: 186, w, h: 32, enabled });
      bx += w + 10;
    }
  }
  // Preview / inspect box
  panel(ctx, X + 16, 228, W - 32, 108, null);
  let py = 248;
  const target = state.previewTarget;
  if (target && u.side === 'party') {
    const ability = state.mode === 'ability' ? abilityFor(u) : null;
    if (ability === 'mend') {
      ctx.fillStyle = '#8fd8ff'; ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Mend → ' + unitLabel(target) + ': heal 10 HP (' + target.hp + ' → ' +
        Math.min(target.maxHp, target.hp + 10) + ')', X + 30, py); py += 20;
    } else {
      const prev = damagePreview(state.map, u, target, ability);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Preview: ' + unitLabel(u) + ' → ' + unitLabel(target) + '   ' +
        prev.dmg + ' dmg · ' + prev.chance + '% hit' + (prev.kills ? ' · LETHAL ☠' : ''), X + 30, py);
      py += 20;
      ctx.font = '12.5px sans-serif'; ctx.fillStyle = '#b9c9d8';
      ctx.fillText(prev.parts.map(p => p.label + ' ' + (p.value >= 0 ? '+' : '') + p.value).join('   '), X + 30, py);
      py += 18;
      ctx.fillText('Expected damage ' + prev.expected + ' · target HP ' + target.hp + '/' + target.maxHp +
        ' · click to strike, Esc to cancel', X + 30, py);
      py += 18;
    }
  } else if (state.inspect) {
    const v = state.inspect, vc = unitClass(v);
    ctx.fillStyle = vc.color; ctx.font = 'bold 15px sans-serif';
    ctx.fillText(unitLabel(v) + ' — HP ' + v.hp + '/' + v.maxHp + ' · Move ' + vc.move +
      ' · Range ' + vc.range[0] + '-' + vc.range[1] + ' · ' + vc.dmg + ' dmg', X + 30, py); py += 20;
    ctx.fillStyle = '#d7e3ee'; ctx.font = '13px sans-serif';
    py = wrapText(ctx, vc.blurb, X + 30, py, W - 70, 17, 2);
    const t = terrainAt(state.map, v.x, v.y);
    ctx.fillStyle = '#aebfd0';
    ctx.fillText('Standing on: ' + t.name + (v.side === 'foe' ? ' · intent: ' + describeEnemyIntent(state, v) : ''), X + 30, py + 2);
  } else {
    ctx.fillStyle = '#d7e3ee'; ctx.font = '13.5px sans-serif';
    py = wrapText(ctx, 'Blue = move reach (forest/river cost more). Red outline = weapon range. ' +
      'Hover an enemy in range for an exact damage preview — cover, hills and distance are all named. ' +
      'Click a tile to move, then attack, use an ability, or wait.', X + 30, py, W - 70, 18, 4);
  }
  // Legend + log
  ctx.font = '12px sans-serif'; ctx.fillStyle = '#aebfd0';
  ctx.fillText('🌲 ashwood cover -25 hit · ▲ hill +1 range +10 hit · ≈ river slow/exposed · ▦ wall blocks', X + 16, 356);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('BATTLE LOG', X + 16, 378);
  ctx.font = '12.5px sans-serif'; ctx.fillStyle = '#cfe0ee';
  state.log.slice(-4).forEach((line, i) => ctx.fillText('• ' + line, X + 16, 396 + i * 17));
  ctx.fillStyle = '#7e93a8'; ctx.font = '11.5px sans-serif';
  ctx.fillText('Mouse click / arrows+Enter · A attack · Q ability · Space wait · U undo · P pause · R restart · M mute', X + 16, 458);
}
function drawBanner(ctx, state) {
  if (!state.banner || state.banner.ttl <= 0) return;
  ctx.globalAlpha = Math.min(1, state.banner.ttl / 25);
  ctx.fillStyle = 'rgba(10,12,16,0.78)';
  ctx.beginPath(); ctx.roundRect(190, 196, 900, 74, 12); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(state.banner.text, 640, 244);
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
