// EMBERLINE screens: title + campaign map select, victory, defeat, pause.
'use strict';
function drawBackdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#1a2433'); g.addColorStop(0.55, '#2c2a33'); g.addColorStop(1, '#3d2c22');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 480);
  ctx.fillStyle = '#f4e3bb'; ctx.beginPath(); ctx.arc(1130, 78, 34, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(244,227,187,0.18)'; ctx.beginPath(); ctx.arc(1130, 78, 58, 0, 7); ctx.fill();
  ctx.fillStyle = '#232d3a';
  ctx.beginPath(); ctx.moveTo(0, 330);
  [120, 210, 300, 430, 560, 700, 840, 980, 1120, 1280].forEach((x, i) =>
    ctx.lineTo(x, 330 - [90, 40, 120, 55, 130, 60, 105, 45, 95, 70][i]));
  ctx.lineTo(1280, 480); ctx.lineTo(0, 480); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const ex = hash2(i, 7) * 1280, ey = 480 - ((state.frame * (0.4 + hash2(i, 3)) + hash2(i, 9) * 480) % 480);
    ctx.fillStyle = 'rgba(255,' + (140 + Math.floor(hash2(i, 5) * 80)) + ',70,0.75)';
    ctx.fillRect(ex, ey, 3, 3);
  }
}
function drawTitle(ctx, state) {
  drawBackdrop(ctx, state);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERLINE', 640, 96);
  ctx.fillStyle = '#f0e6d2'; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('Ashes of the Ninth Ford — a turn-based tactics campaign in three maps', 640, 126);
  ctx.font = '14px sans-serif'; ctx.fillStyle = '#b9c9d8';
  ctx.fillText('Four heroes · initiative turn order · cover, hills and fords · abilities on cooldown · every shot previewed', 640, 150);
  state.buttons = [];
  MAPS.forEach((m, i) => {
    const x = 90 + i * 380, y = 182, w = 340, h = 168;
    const unlocked = i <= state.unlocked;
    ctx.fillStyle = unlocked ? 'rgba(22,30,38,0.94)' : 'rgba(22,26,32,0.8)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = unlocked ? '#c9a24d' : '#46525e'; ctx.lineWidth = 2; ctx.stroke();
    // mini map preview from the real terrain rows
    for (let ry = 0; ry < 8; ry++) for (let rx = 0; rx < 12; rx++) {
      const code = m.rows[ry][rx];
      ctx.fillStyle = { '.': '#3d4a35', 'F': '#276e42', 'H': '#8a744c', '~': '#1d6e8c',
        '=': '#a8895a', '#': '#665b54', 'B': '#ffb347' }[code];
      ctx.fillRect(x + 46 + rx * 21, y + 16 + ry * 13, 19, 11);
    }
    ctx.fillStyle = unlocked ? '#ffd166' : '#7e93a8'; ctx.font = 'bold 18px sans-serif';
    ctx.fillText(m.name, x + w / 2, y + 140);
    ctx.font = '12.5px sans-serif'; ctx.fillStyle = '#cfe0ee';
    ctx.fillText(unlocked ? m.objective + '  ·  ' + m.foes.length + ' enemies' : '🔒 win the previous map', x + w / 2, y + 159);
    if (unlocked) state.buttons.push({ id: 'map' + i, x, y, w, h, enabled: true });
  });
  ctx.fillStyle = '#e8eef2'; ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Difficulty:  [1] Story   [2] Veteran' + (state.difficulty === 2 ? ' ●' : '') +
    '   [3] Ashen' + (state.difficulty === 3 ? ' ●' : '') + (state.difficulty === 1 ? '   ● Story' : ''), 640, 392);
  ctx.font = '13.5px sans-serif'; ctx.fillStyle = '#aebfd0';
  ctx.fillText('Click a map (or press 1-3 for difficulty, Enter to march).  Mouse + keyboard · P pause · R restart · M mute', 640, 420);
  ctx.fillText('Sera the Lancer · Tomas the Longbow · Ilya the Pyremancer · Wren the Mender — against the ash-raiders', 640, 444);
  ctx.textAlign = 'left';
}
function drawEndScreen(ctx, state) {
  drawTerrain(ctx, state.map, state.frame);
  drawUnits(ctx, state);
  ctx.fillStyle = 'rgba(8,10,14,0.72)'; ctx.fillRect(0, 0, 1280, 480);
  ctx.textAlign = 'center';
  const won = state.screen === 'victory';
  ctx.fillStyle = won ? '#ffd166' : '#ff6b6b'; ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(won ? '⚑ VICTORY' : '☠ THE LINE BREAKS', 640, 150);
  ctx.fillStyle = '#f0e6d2'; ctx.font = '19px sans-serif';
  ctx.fillText(won ? state.map.name + ' is held. The ford runs clear again.'
    : 'The heroes fall at ' + state.map.name + '. The ash takes another crossing.', 640, 188);
  const alive = state.units.filter(u => u.side === 'party' && !u.dead);
  ctx.font = '15px sans-serif'; ctx.fillStyle = '#cfe0ee';
  ctx.fillText('Rounds fought: ' + state.round + '   ·   Heroes standing: ' + alive.length + '/4   ·   ' +
    alive.map(u => unitClass(u).hero + ' ' + u.hp + 'hp').join(' · '), 640, 226);
  state.buttons = [];
  const defs = won && state.mapIndex < 2
    ? [['next', '▶ Next map — ' + MAPS[state.mapIndex + 1].name], ['retry', '↻ Replay map'], ['title', 'Campaign map']]
    : [['retry', '↻ Try again'], ['title', 'Campaign map']];
  defs.forEach(([id, label], i) => {
    const x = 640 - 170, y = 262 + i * 56, w = 340, h = 44;
    ctx.fillStyle = '#26313c'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText(label, 640, y + 28);
    state.buttons.push({ id, x, y, w, h, enabled: true });
  });
  ctx.textAlign = 'left';
}
function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,14,0.66)'; ctx.fillRect(0, 0, 1280, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('⏸ PAUSED', 640, 190);
  ctx.fillStyle = '#e8eef2'; ctx.font = '16px sans-serif';
  ctx.fillText('P resume · R restart map · M ' + (SoundKit.muted ? 'unmute' : 'mute') + ' · Esc campaign map', 640, 232);
  ctx.font = '13.5px sans-serif'; ctx.fillStyle = '#aebfd0';
  ctx.fillText('Blue tiles move · red outline is weapon range · hover previews exact damage and hit chance', 640, 262);
  ctx.textAlign = 'left';
}
