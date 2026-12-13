// board.js — grid geometry: terrain lookup, movement ranges (BFS),
// attack ranges, cover, and path-finding for the enemy AI.

import { COLS, ROWS, TERRAIN } from "./data.js";

export const key = (x, y) => x + "," + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainAt(state, x, y) {
  if (!inBoard(x, y)) return TERRAIN["#"];
  return TERRAIN[state.map[y][x]] || TERRAIN["."];
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Cover: standing in a flower bed gives cover, and so does hugging a
// crate or a tree. Cover subtracts flat damage and is shown as a shield.
export function coverAt(state, x, y) {
  let cover = terrainAt(state, x, y).cover;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = state.map[y + dy]?.[x + dx];
    if (t === "#" || t === "T") cover = Math.max(cover, 4);
  }
  return cover;
}

// Every tile a unit can walk to with `move` points, as a Map of
// "x,y" -> {x, y, cost, from}. Blocked terrain and other units stop the walk.
export function moveRange(state, unit) {
  const range = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0, from: null }];
  range.set(key(unit.x, unit.y), queue[0]);
  while (queue.length) {
    const cur = queue.shift();
    if (cur.cost >= unit.moveNow) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy, k = key(nx, ny);
      if (!inBoard(nx, ny) || range.has(k)) continue;
      if (!terrainAt(state, nx, ny).passable) continue;
      const blocker = unitAt(state, nx, ny);
      if (blocker && blocker !== unit) continue;
      const node = { x: nx, y: ny, cost: cur.cost + 1, from: cur };
      range.set(k, node);
      queue.push(node);
    }
  }
  range.delete(key(unit.x, unit.y));
  return range;
}

// Rebuild the walk path to a node from moveRange (for step animation).
export function pathTo(node) {
  const path = [];
  for (let n = node; n && n.from; n = n.from) path.unshift({ x: n.x, y: n.y });
  return path;
}

// Tiles within Manhattan `range` of a unit (attack / ability overlays).
export function tilesInRange(unit, range) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (Math.abs(x - unit.x) + Math.abs(y - unit.y) <= range && (x !== unit.x || y !== unit.y))
        tiles.push({ x, y });
  return tiles;
}

// BFS distance field from a set of goal tiles, ignoring units — the AI
// walks downhill on this to reach its target around ponds and crates.
export function distanceField(state, goals) {
  const field = new Map();
  const queue = [];
  for (const g of goals) {
    if (inBoard(g.x, g.y) && !field.has(key(g.x, g.y))) {
      field.set(key(g.x, g.y), 0);
      queue.push(g);
    }
  }
  while (queue.length) {
    const cur = queue.shift();
    const d = field.get(key(cur.x, cur.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy, k = key(nx, ny);
      if (!inBoard(nx, ny) || field.has(k)) continue;
      if (!terrainAt(state, nx, ny).passable) continue;
      field.set(k, d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return field;
}

// One greedy step plan for the AI: walk up to `moveNow` tiles toward the
// nearest goal tile, never stepping on another unit. Returns the path.
export function walkToward(state, unit, goals) {
  const field = distanceField(state, goals);
  const path = [];
  let { x, y } = unit;
  for (let step = 0; step < unit.moveNow; step++) {
    const here = field.get(key(x, y));
    if (here === undefined || here === 0) break;
    let best = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const d = field.get(key(nx, ny));
      if (d === undefined || d >= here) continue;
      const blocker = unitAt(state, nx, ny);
      if (blocker && blocker !== unit) continue;
      if (!best || d < best.d) best = { x: nx, y: ny, d };
    }
    if (!best) break;
    x = best.x; y = best.y;
    path.push({ x, y });
    if (best.d === 0) break;
  }
  return path;
}
