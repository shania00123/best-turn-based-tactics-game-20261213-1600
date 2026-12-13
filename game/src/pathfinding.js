// EMBERLINE movement: Dijkstra reachability with terrain costs,
// occupied tiles block, enemies exert no zone of control (keep it readable).
'use strict';
function tileKey(x, y) { return x + ',' + y; }
function unitAt(units, x, y) {
  return units.find(u => !u.dead && u.x === x && u.y === y) || null;
}
function reachableTiles(map, units, unit) {
  const budget = Math.max(1, unitClass(unit).move - unit.pinned);
  const dist = new Map([[tileKey(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, x, y] = queue.shift();
    if (d > dist.get(tileKey(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const t = terrainAt(map, nx, ny);
      if (!t || !t.pass) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.id !== unit.id) continue;
      const nd = d + t.cost;
      if (nd > budget) continue;
      if (nd < (dist.get(tileKey(nx, ny)) ?? 99)) {
        dist.set(tileKey(nx, ny), nd);
        prev.set(tileKey(nx, ny), tileKey(x, y));
        queue.push([nd, nx, ny]);
      }
    }
  }
  dist.delete(tileKey(unit.x, unit.y));
  return { dist, prev, budget };
}
function pathTo(reach, unit, x, y) {
  const path = [];
  let k = tileKey(x, y);
  while (k && k !== tileKey(unit.x, unit.y)) {
    const [px, py] = k.split(',').map(Number);
    path.unshift([px, py]);
    k = reach.prev.get(k);
  }
  return path;
}
function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
function effectiveRange(map, unit) {
  const c = unitClass(unit);
  const hill = terrainCode(map, unit.x, unit.y) === 'H' ? 1 : 0;
  return [c.range[0], c.range[1] + (c.range[1] > 1 ? hill : 0)];
}
function inWeaponRange(map, unit, target) {
  const [lo, hi] = effectiveRange(map, unit);
  const d = manhattan(unit, target);
  return d >= lo && d <= hi;
}
function attackableTiles(map, unit) {
  const [lo, hi] = effectiveRange(map, unit);
  const tiles = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= lo && d <= hi) tiles.push([x, y]);
  }
  return tiles;
}
