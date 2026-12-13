// ai.js — enemy machine brains. Each foe picks a target, walks toward it
// around ponds and crates, and attacks when in range. Mission 2 foes
// sometimes chew on the Scratching Tower instead. The boss telegraphs
// a blast zone one turn ahead so the player can move out of it.

import { dist, tilesInRange, walkToward } from "./board.js";

function livingCats(state) {
  return state.units.filter((u) => u.side === "cat" && u.hp > 0);
}

// Nearest cat, preferring one it can actually reach and hurt:
// low-HP cats are worth a small detour.
export function pickTarget(state, foe) {
  let best = null, bestScore = Infinity;
  for (const cat of livingCats(state)) {
    const score = dist(foe, cat) * 10 + cat.hp * 0.35 - (cat.shield > 0 ? 4 : 0);
    if (score < bestScore) { bestScore = score; best = cat; }
  }
  return best;
}

// Tiles next to a unit where an attacker could stand to hit it.
function strikeTiles(state, target, range) {
  return tilesInRange(target, range).filter(
    (t) => state.map[t.y][t.x] === "." || state.map[t.y][t.x] === ",");
}

// Plan one foe's activation: {path, target, tower} — main.js animates it.
// `tower` true means the foe ends next to the tower and bites the tower.
export function planFoeTurn(state, foe) {
  const cats = livingCats(state);
  if (!cats.length) return { path: [], target: null, tower: false };

  // Mission 2: the two machines closest to the tower gnaw on it,
  // unless a cat is right next to them begging to be bitten.
  if (state.tower && state.tower.hp > 0) {
    const towerTile = state.tower;
    const nearCat = cats.some((c) => dist(foe, c) <= 1);
    const towerDist = dist(foe, towerTile);
    const foesByTower = state.units
      .filter((u) => u.side === "foe" && u.hp > 0)
      .sort((a, b) => dist(a, towerTile) - dist(b, towerTile));
    if (!nearCat && foesByTower.indexOf(foe) < 2 && towerDist <= 7) {
      const goals = strikeTiles(state, towerTile, 1);
      const path = walkToward(state, foe, goals);
      const end = path.length ? path[path.length - 1] : foe;
      return { path, target: null, tower: dist(end, towerTile) <= 1 };
    }
  }

  const target = pickTarget(state, foe);
  if (!target) return { path: [], target: null, tower: false };
  if (dist(foe, target) <= foe.range) return { path: [], target, tower: false };

  const goals = strikeTiles(state, target, foe.range);
  const path = walkToward(state, foe, goals);
  const end = path.length ? path[path.length - 1] : foe;
  const canHit = dist(end, target) <= foe.range;
  // If it still cannot reach its chosen cat, hit any cat now in range.
  const fallback = canHit ? target
    : cats.find((c) => dist(end, c) <= foe.range) || null;
  return { path, target: fallback, tower: false };
}

// KING VAC blast: a 3x3 zone centred on the cat cluster, telegraphed
// at the end of the boss activation and fired at the start of the next.
export function bossBlastZone(state) {
  const cats = livingCats(state);
  if (!cats.length) return [];
  let best = null, bestCount = -1;
  for (const c of cats) {
    const zone = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = c.x + dx, y = c.y + dy;
        if (x >= 0 && y >= 0 && x < 10 && y < 8) zone.push({ x, y });
      }
    const count = cats.filter((cat) => zone.some((z) => z.x === cat.x && z.y === cat.y)).length;
    if (count > bestCount) { bestCount = count; best = zone; }
  }
  return best || [];
}
