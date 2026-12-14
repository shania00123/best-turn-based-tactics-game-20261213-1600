// pathfinding.js — movement on the grid: Dijkstra flood for the blue MOVE tiles
// (terrain costs included), path reconstruction for the dotted arrow, weapon-range
// rings for the red ATTACK RANGE outlines, and wall line-of-sight for ranged shots.

import { COLS, ROWS, moveCost, terrainAt } from './maps.js';
import { unitAt } from './units.js';

export const key = (x, y) => x + ',' + y;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

/**
 * Every tile `unit` can reach this turn: Map key -> {x, y, cost, prev}.
 * Occupied tiles block both passing and stopping (no stacking, no ghosting).
 */
export function reachableTiles(state, unit) {
  const start = key(unit.x, unit.y);
  const best = new Map([[start, { x: unit.x, y: unit.y, cost: 0, prev: null }]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const step = moveCost(state.map, nx, ny);
      if (step === Infinity) continue;
      const blocker = unitAt(state, nx, ny);
      if (blocker && blocker.id !== unit.id) continue;
      const cost = cur.cost + step;
      if (cost > unit.moveLeft) continue;
      const k = key(nx, ny);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x: nx, y: ny, cost, prev: key(cur.x, cur.y) });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  return best;
}

/** Tile-by-tile path from the unit to (x,y) using a reachableTiles() result. */
export function pathTo(reach, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && reach.has(k)) {
    const node = reach.get(k);
    path.unshift({ x: node.x, y: node.y });
    k = node.prev;
  }
  return path;
}

/** All board tiles whose Manhattan distance from (x,y) sits inside [min,max]. */
export function rangeTiles(x, y, range) {
  const tiles = [];
  for (let ty = 0; ty < ROWS; ty++)
    for (let tx = 0; tx < COLS; tx++) {
      const d = manhattan(x, y, tx, ty);
      if (d >= range[0] && d <= range[1]) tiles.push({ x: tx, y: ty });
    }
  return tiles;
}

/** True when no wall tile sits between two tiles (Bresenham walk, ends excluded). */
export function hasLineOfSight(map, ax, ay, bx, by) {
  let x = ax, y = ay;
  const dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx - dy, guard = 0;
  while ((x !== bx || y !== by) && guard++ < 64) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if ((x !== bx || y !== by) && terrainAt(map, x, y) === '#') return false;
  }
  return true;
}
