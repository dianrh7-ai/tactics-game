// combat.js — damage maths: hit chance, cover, combo, crits, shields,
// status effects (stun / slow), and the preview the player confirms.

import { coverAt, dist } from "./board.js";

// Seeded RNG so staged screenshots and playtests are reproducible;
// ?seed= changes it, normal play seeds from the clock.
let seed = 1234567;
export function seedRng(n) { seed = (n >>> 0) || 1; }
export function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

// A cat standing next to the target lends a paw: +3 combo damage.
// This is the positioning reward the whole squad is built around.
export function comboBonus(state, attacker, target) {
  if (attacker.side !== "cat") return 0;
  const helpers = state.units.filter(
    (u) => u.side === "cat" && u.hp > 0 && u !== attacker && dist(u, target) === 1);
  return helpers.length ? 3 : 0;
}

// Full damage preview for one strike, before any dice are rolled.
// The UI shows exactly this; resolveStrike then rolls hit + crit.
export function previewStrike(state, attacker, target, baseDmg) {
  const cover = coverAt(state, target.x, target.y);
  const combo = comboBonus(state, attacker, target);
  const marked = target.marked > 0 ? 4 : 0;
  const chain = attacker.side === "cat" ? Math.min(4, state.chain || 0) : 0;
  const dmg = Math.max(1, baseDmg + combo + marked + chain - cover);
  return {
    base: baseDmg, cover, combo, marked, chain, dmg,
    hitChance: cover > 0 ? 80 : 92,
    critChance: 15,
    critDmg: Math.round(dmg * 1.6),
    lethal: dmg >= target.hp + (target.shield || 0),
  };
}

// Roll one strike. Returns {hit, crit, dmg, absorbed, ko} and applies it.
export function resolveStrike(state, attacker, target, baseDmg) {
  const p = previewStrike(state, attacker, target, baseDmg);
  if (rng() * 100 >= p.hitChance) return { hit: false, crit: false, dmg: 0, absorbed: 0, ko: false, preview: p };
  const crit = rng() * 100 < p.critChance;
  let dmg = crit ? p.critDmg : p.dmg;
  let absorbed = 0;
  if (target.shield > 0) {
    absorbed = Math.min(target.shield, dmg);
    target.shield -= absorbed;
    dmg -= absorbed;
  }
  target.hp = Math.max(0, target.hp - dmg);
  return { hit: true, crit, dmg, absorbed, ko: target.hp <= 0, preview: p };
}

// Status effects tick at the start of the owner's side turn.
export function applyStatus(unit, status) {
  if (status === "stun") unit.stun = Math.max(unit.stun || 0, 1);
  if (status === "slow") unit.slow = Math.max(unit.slow || 0, 1);
  if (status === "burn") unit.burn = Math.max(unit.burn || 0, 2);
  if (status === "marked") unit.marked = Math.max(unit.marked || 0, 2);
}

// Refresh a unit for its side's new turn: movement (slowed = -2),
// action, cooldowns. Returns "stunned" when the unit must skip.
export function refreshUnit(unit) {
  unit.moved = false;
  unit.acted = false;
  unit.moveNow = Math.max(1, unit.move - (unit.slow > 0 ? 2 : 0));
  if (unit.slow > 0) unit.slow--;
  if (unit.marked > 0) unit.marked--;
  if (unit.cooldown > 0) unit.cooldown--;
  if (unit.stun > 0) {
    unit.stun--;
    unit.moved = true;
    unit.acted = true;
    return "stunned";
  }
  return "ready";
}
