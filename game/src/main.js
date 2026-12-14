// main.js — game state, turn flow, input (mouse + keyboard), HUD/panel
// rendering, mission progression, and the enemy phase animation.

import { CATS, FOES, MISSIONS, SCORE, TILE } from "./data.js";
import { coverAt, dist, key, moveRange, pathTo, tilesInRange, unitAt } from "./board.js";
import { applyStatus, previewStrike, refreshUnit, resolveStrike, seedRng } from "./combat.js";
import { bossBlastZone, planFoeTurn } from "./ai.js";
import { drawBoard } from "./render.js";
import { isMuted, setMuted, sfx } from "./sound.js";
import { stageShot } from "./shots.js";

const $ = (id) => document.getElementById(id);
const canvas = $("board");
const g = canvas.getContext("2d");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const params = new URLSearchParams(location.search);
seedRng(params.has("seed") ? Number(params.get("seed")) : (Date.now() % 1000000000));

export const state = {
  screen: "title", phase: "player", busy: false,
  missionIndex: 0, map: MISSIONS[0].map, units: [], tower: null,
  selected: null, mode: "smart", preview: null,
  moveTiles: [], targetTiles: [], telegraph: [],
  cursor: { x: 1, y: 3 }, floaters: [], particles: [],
  score: 0, turn: 1, kos: 0, totalTurns: 0, log: [],
  activeFoe: null, squadHp: null,
  chain: 0, bestChain: 0, night: false,
  upgrades: { hp: 0, atk: 0, move: 0 }, upgradeLog: [],
};

function makeCat(def, x, y, savedHp) {
  const maxHp = def.hp + state.upgrades.hp;
  return {
    ...def, side: "cat", x, y, maxHp,
    atk: def.atk + state.upgrades.atk, move: def.move + state.upgrades.move,
    hp: savedHp ?? maxHp, moveNow: def.move + state.upgrades.move,
    moved: false, acted: false, cooldown: 0, shield: 0, stun: 0, slow: 0, flash: 0,
    burn: 0, marked: 0,
  };
}
function makeFoe(kind, x, y) {
  const def = FOES[kind];
  return {
    ...def, id: kind + "-" + x + "-" + y, side: "foe", x, y, maxHp: def.hp,
    moveNow: def.move, moved: false, acted: false, cooldown: 0,
    shield: 0, stun: 0, slow: 0, flash: 0, burn: 0, marked: 0, scarf: "#333", fur: "#888", stripe: "#555",
  };
}

export function startMission(index, keepSquad) {
  const mission = MISSIONS[index];
  state.missionIndex = index;
  state.map = mission.map.slice(); // mutable: yarn bombs / catnip get consumed
  state.night = !!mission.night;
  state.chain = 0;
  state.screen = "play";
  state.phase = "player";
  state.turn = 1;
  state.telegraph = [];
  state.preview = null;
  state.selected = null;
  state.floaters = [];
  state.particles = [];
  state.tower = null;
  for (let y = 0; y < mission.map.length; y++)
    for (let x = 0; x < mission.map[y].length; x++)
      if (mission.map[y][x] === "S") state.tower = { x, y, hp: mission.towerHp, maxHp: mission.towerHp };
  state.units = [
    ...mission.cats.map(([id, x, y]) => {
      const def = CATS.find((c) => c.id === id);
      const saved = keepSquad?.[id];
      // Between missions the squad patches up: +60% of max, fallen cats
      // get back up at half health, nobody starts a mission above max.
      const maxHp = def.hp + state.upgrades.hp;
      const hp = saved === undefined ? maxHp
        : Math.min(maxHp, Math.max(Math.ceil(maxHp / 2), saved + Math.ceil(maxHp * 0.6)));
      return makeCat(def, x, y, hp);
    }),
    ...mission.foes.map(([kind, x, y]) => makeFoe(kind, x, y)),
  ];
  $("mission-banner").textContent = mission.name;
  log(`<b>${mission.name}</b> — ${mission.objective.replace(/^🎯 |^👑 /, "")}`);
  hideOverlay();
  banner("YOUR TURN", false);
  selectCat(state.units.find((u) => u.side === "cat"));
  refreshHud();
}

export function startGame() {
  state.upgrades = { hp: 0, atk: 0, move: 0 };
  state.upgradeLog = [];
  state.chain = 0; state.bestChain = 0;
  state.score = 0;
  state.kos = 0;
  state.totalTurns = 0;
  state.log = [];
  startMission(0, null);
}

// ---------- HUD ----------
function log(html) {
  state.log.unshift(html);
  state.log = state.log.slice(0, 6);
  $("log").innerHTML = state.log.map((l) => `<div>${l}</div>`).join("");
}
let toastTimer = null;
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}
let bannerTimer = null;
function banner(text, foe) {
  const el = $("phase-banner");
  el.textContent = text;
  el.classList.toggle("foe", !!foe);
  el.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove("show"), 1300);
}

function catsAlive() { return state.units.filter((u) => u.side === "cat" && u.hp > 0); }
function foesAlive() { return state.units.filter((u) => u.side === "foe" && u.hp > 0); }

function refreshHud() {
  const mission = MISSIONS[state.missionIndex];
  $("score").textContent = state.score;
  const chip = $("chain-chip");
  if (chip) {
    chip.textContent = "🔥 CHAIN x" + state.chain + (state.chain ? "  (+" + Math.min(4, state.chain) + " dmg)" : "");
    chip.classList.toggle("hot", state.chain >= 2);
  }
  $("objective").innerHTML =
    `${mission.objective}<div class="sub">Turn ${state.turn} · Enemies left: ${foesAlive().length}` +
    (state.tower ? ` · 🏰 Tower HP ${Math.max(0, state.tower.hp)}/${state.tower.maxHp}` : "") +
    ` · KOs ${state.kos}` +
    (state.upgradeLog.length ? ` · ⬆️ ${state.upgradeLog.join(" · ")}` : "") + `</div>`;
  // turn order pips: squad first, then machines
  $("turn-order").innerHTML = state.units.map((u) => {
    const cls = ["pip", u.side === "cat" ? "cat" : "foe",
      u.hp <= 0 ? "dead" : "",
      (state.selected === u || state.activeFoe === u) ? "active" : "",
      (u.side === "cat" && u.moved && u.acted && u.hp > 0) ? "done" : ""].join(" ");
    return `<div class="${cls}" title="${u.name}">${u.face}</div>`;
  }).join("");
  // selected unit card
  const u = state.selected;
  if (u && u.hp > 0) {
    const cover = coverAt(state, u.x, u.y);
    $("unit-card").innerHTML =
      `<div class="name">${u.face} ${u.name}</div><div class="role">${u.role}</div>` +
      `<div class="hpbar ${u.hp / u.maxHp < 0.35 ? "low" : ""}"><div style="width:${(u.hp / u.maxHp) * 100}%"></div></div>` +
      `<div class="stats"><span>❤️ ${u.hp}/${u.maxHp}</span><span>👣 Move ${u.moveNow}</span>` +
      `<span>⚔️ ${u.atk} (rng ${u.range})</span>${cover ? `<span>🌿 Cover -${cover}</span>` : ""}` +
      `${u.shield ? `<span>🛡 ${u.shield}</span>` : ""}${u.slow ? `<span>🐌 Slowed</span>` : ""}` +
      `${u.burn ? `<span>🔥 BURN ${u.burn}</span>` : ""}${u.marked ? `<span>🎯 MARKED +4</span>` : ""}</div>` +
      `<div class="ability-line">${u.ability.icon} ${u.ability.name}: ${u.ability.blurb}` +
      `${u.cooldown > 0 ? ` (ready in ${u.cooldown})` : ""}</div>`;
  } else {
    $("unit-card").innerHTML =
      `<div class="name">🐾 Pick a cat</div><div class="role">Blue tiles = move · Red = attack · ` +
      `stand next to a foe for COMBO +3 · flowers/crates give 🌿 cover</div>`;
  }
  // damage preview box
  const p = state.preview;
  const pv = $("preview");
  if (p) {
    pv.classList.add("show");
    pv.innerHTML =
      `⚔️ ${p.attacker.name} → ${p.target.face} ${p.target.name}: ` +
      `<b>${p.info.dmg} DMG</b> · ${p.info.hitChance}% hit · crit ${p.info.critDmg}` +
      (p.info.combo ? ` · <span class="ko">COMBO +${p.info.combo}!</span>` : "") +
      (p.info.chain ? ` · <span class="ko">🔥 CHAIN +${p.info.chain}!</span>` : "") +
      (p.info.marked ? ` · <span class="ko">🎯 MARKED +4!</span>` : "") +
      (p.info.cover ? ` · 🌿 cover -${p.info.cover}` : "") +
      (p.info.lethal ? ` · <span class="ko">💀 KO!</span>` : ` · leaves ${Math.max(0, p.target.hp - p.info.dmg)} HP`) +
      `<br>Click the target again or press ATTACK to strike!`;
  } else pv.classList.remove("show");
  // action buttons
  const canAct = state.screen === "play" && state.phase === "player" && !state.busy && u && !u.acted;
  $("attack-btn").disabled = !canAct;
  $("ability-btn").disabled = !canAct || u.cooldown > 0;
  $("ability-btn").textContent = u ? `${u.ability.icon} ${u.ability.name.toUpperCase()}` : "✨ ABILITY";
  $("wait-btn").disabled = !(state.screen === "play" && state.phase === "player" && !state.busy && u && !(u.moved && u.acted));
  $("attack-btn").classList.toggle("armed", state.mode === "attack" || !!p);
  $("ability-btn").classList.toggle("armed", state.mode === "ability");
  $("end-turn-btn").disabled = !(state.screen === "play" && state.phase === "player" && !state.busy);
  // squad cards
  $("squad").innerHTML = state.units.filter((c) => c.side === "cat").map((c) =>
    `<div class="squad-card ${state.selected === c ? "sel" : ""} ${c.hp <= 0 ? "dead" : c.moved && c.acted ? "spent" : ""}" data-cat="${c.id}">
       <div class="face">${c.face}</div><div class="nm">${c.name}</div>
       <div class="hp">❤️ ${Math.max(0, c.hp)}/${c.maxHp}${c.cooldown > 0 ? " ⏳" + c.cooldown : ""}</div>
     </div>`).join("");
  for (const el of $("squad").querySelectorAll(".squad-card"))
    el.addEventListener("click", () => {
      const cat = state.units.find((c) => c.id === el.dataset.cat);
      if (cat && cat.hp > 0 && state.phase === "player" && !state.busy) { sfx.select(); selectCat(cat); }
    });
}

// ---------- selection & overlays ----------
export function selectCat(cat) {
  state.selected = cat;
  state.mode = "smart";
  state.preview = null;
  state.cursor = { x: cat.x, y: cat.y };
  updateOverlays();
  refreshHud();
}

function updateOverlays() {
  state.moveTiles = [];
  state.targetTiles = [];
  const u = state.selected;
  if (!u || u.hp <= 0 || state.phase !== "player" || state.screen !== "play") return;
  if (!u.moved && state.mode !== "attack" && state.mode !== "ability")
    state.moveTiles = [...moveRange(state, u).values()];
  if (u.acted) return;
  if (state.mode === "ability") {
    const ab = u.ability;
    if (ab.id === "slam") {
      state.targetTiles = foesAlive().filter((f) => dist(u, f) === 1)
        .map((f) => ({ x: f.x, y: f.y, mode: "ability", unit: f }));
    } else if (ab.id === "heal") {
      state.targetTiles = catsAlive().filter((c) => dist(u, c) <= ab.range)
        .map((c) => ({ x: c.x, y: c.y, mode: "heal", unit: c }));
    } else {
      state.targetTiles = foesAlive().filter((f) => dist(u, f) <= ab.range)
        .map((f) => ({ x: f.x, y: f.y, mode: "ability", unit: f }));
    }
  } else {
    state.targetTiles = foesAlive().filter((f) => dist(u, f) <= u.range)
      .map((f) => ({ x: f.x, y: f.y, mode: "attack", unit: f }));
  }
}

export function floater(x, y, text, color = "#ffffff", size = 30) {
  state.floaters.push({ x, y, text, color, size, age: 0, life: 2400 });
}
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
    state.particles.push({
      x: x * TILE + 38, y: y * TILE + 40,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
      r: 3 + Math.random() * 4, color, age: 0, life: 650,
    });
  }
}

async function animatePath(unit, path) {
  for (const step of path) {
    const dx = (step.x - unit.x) * TILE, dy = (step.y - unit.y) * TILE;
    for (let i = 1; i <= 5; i++) {
      unit.animX = (dx * i) / 5;
      unit.animY = (dy * i) / 5 - Math.sin((i / 5) * Math.PI) * 9;
      await sleep(26);
    }
    unit.x = step.x; unit.y = step.y;
    unit.animX = 0; unit.animY = 0;
  }
}
async function lunge(unit, target) {
  const dx = Math.sign(target.x - unit.x) * 20, dy = Math.sign(target.y - unit.y) * 20;
  for (let i = 1; i <= 4; i++) { unit.animX = (dx * i) / 4; unit.animY = (dy * i) / 4; await sleep(24); }
  for (let i = 3; i >= 0; i--) { unit.animX = (dx * i) / 4; unit.animY = (dy * i) / 4; await sleep(24); }
  unit.animX = 0; unit.animY = 0;
}

// ---------- combat actions ----------
async function strike(attacker, target, baseDmg, label) {
  await lunge(attacker, target);
  const r = resolveStrike(state, attacker, target, baseDmg);
  if (!r.hit) {
    floater(target.x, target.y, "MISS!", "#a8c8ec", 30);
    log(`${attacker.face} <b>${attacker.name}</b> ${label} ${target.name} — <b>MISS!</b>${r.preview.cover ? " (🌿 cover)" : ""}`);
    sfx.miss();
    return r;
  }
  target.flash = 220;
  burst(target.x, target.y, r.crit ? "#ffd166" : "#ff8fa3", r.crit ? 24 : 14);
  floater(target.x, target.y, (r.crit ? "CRIT -" : "-") + (r.dmg + r.absorbed), r.crit ? "#ffd166" : "#ff5c8a", r.crit ? 40 : 34);
  if (r.preview.combo) floater(attacker.x, attacker.y, "COMBO +3!", "#a7f070", 24);
  if (r.absorbed) floater(target.x, target.y, "🛡 -" + r.absorbed, "#41a6f6", 22);
  log(`${attacker.face} <b>${attacker.name}</b> ${label} ${target.face} ${target.name} for <b>${r.dmg + r.absorbed}</b>${r.crit ? " CRIT!" : ""}${r.preview.combo ? " (combo +3)" : ""}`);
  if (attacker.side === "cat") {
    state.chain++;
    state.bestChain = Math.max(state.bestChain, state.chain);
    state.score += SCORE.hit + (r.crit ? SCORE.crit : 0);
    if (state.chain >= 2) {
      const bonus = state.chain * 25;
      state.score += bonus;
      floater(attacker.x, attacker.y, "🔥 CHAIN x" + state.chain + " +" + bonus, "#ff9f1c", 30);
    }
  }
  if ((attacker.kind === "owl" || attacker.kind === "turret") && target.side === "cat" && target.hp > 0) {
    applyStatus(target, "marked");
    floater(target.x, target.y, "🎯 MARKED! +4 dmg taken", "#ff5c8a", 26);
    log(`🎯 <b>${target.name}</b> is MARKED by ${attacker.name} — +4 damage taken!`);
  }
  if (r.crit) sfx.crit(); else sfx.attack();
  if (r.ko) {
    floater(target.x, target.y, "💀 KO!", "#ffd166", 38);
    burst(target.x, target.y, "#ffffff", 26);
    log(`💀 <b>${target.name}</b> is down!`);
    sfx.ko();
    if (target.side === "foe") {
      state.kos++;
      state.score += SCORE.ko + (target.score || 0);
    }
  }
  refreshHud();
  return r;
}

function afterCatAction(cat) {
  state.preview = null;
  state.mode = "smart";
  if (checkEnd()) return;
  if (cat.moved && cat.acted) {
    const next = catsAlive().find((c) => !(c.moved && c.acted));
    if (next) selectCat(next);
    else { state.selected = null; updateOverlays(); refreshHud(); toast("All cats done — END TURN! ▶"); }
  } else {
    updateOverlays();
    refreshHud();
  }
}

async function doAttack(cat, target) {
  state.busy = true; state.preview = null; refreshHud();
  cat.acted = true;
  await strike(cat, target, cat.atk, cat.weapon + "s");
  state.busy = false;
  afterCatAction(cat);
}

async function doAbility(cat, target) {
  const ab = cat.ability;
  state.busy = true; state.preview = null; refreshHud();
  cat.acted = true;
  cat.cooldown = ab.cooldown + 1; // ticks down at each of her turns
  if (ab.id === "pounce") {
    const landing = tilesInRange(target, 1)
      .filter((t) => !unitAt(state, t.x, t.y) && [".", ","].includes(state.map[t.y][t.x]))
      .sort((a, b) => dist(cat, a) - dist(cat, b))[0];
    if (landing) { floater(cat.x, cat.y, "🐾 POUNCE!", "#ffd166", 28); await animatePath(cat, [landing]); cat.moved = true; }
    const r = await strike(cat, target, ab.dmg, "pounces on");
    if (r.hit && target.hp > 0) { applyStatus(target, "stun"); floater(target.x, target.y, "💫 STUNNED!", "#ffd166", 26); sfx.stun(); }
  } else if (ab.id === "rapid") {
    floater(cat.x, cat.y, "🧶🧶 RAPID YARN!", "#ffd166", 26);
    await strike(cat, target, ab.dmg, "yarns");
    if (target.hp > 0) { await sleep(180); await strike(cat, target, ab.dmg, "yarns again"); }
    if (target.hp > 0) {
      applyStatus(target, "burn");
      floater(target.x, target.y, "🔥 BURNING! -4/turn", "#ff9f1c", 28);
      log(`🔥 <b>${target.name}</b> is BURNING — 4 damage at the start of its turns!`);
      sfx.blast();
    }
  } else if (ab.id === "heal") {
    const healed = Math.min(ab.heal, target.maxHp - target.hp);
    target.hp += healed;
    target.shield = Math.max(target.shield, 8);
    floater(target.x, target.y, "💚 +" + healed + " 🛡8", "#a7f070", 32);
    burst(target.x, target.y, "#a7f070", 18);
    log(`💚 <b>Suki</b> purr-heals ${target.face} <b>${target.name}</b> +${healed} HP and a shield!`);
    state.score += SCORE.heal;
    sfx.heal();
    await sleep(420);
  } else if (ab.id === "slam") {
    floater(cat.x, cat.y, "💥 GROUND SLAM!", "#ffd166", 30);
    burst(cat.x, cat.y, "#ffd166", 30);
    sfx.blast();
    await sleep(260);
    for (const foe of foesAlive().filter((f) => dist(cat, f) === 1)) {
      const r = await strike(cat, foe, ab.dmg, "slams");
      if (r.hit && foe.hp > 0) { applyStatus(foe, "slow"); floater(foe.x, foe.y, "🐌 SLOWED!", "#a8c8ec", 24); }
    }
  }
  state.busy = false;
  afterCatAction(cat);
}

// ---------- tile clicks ----------
export async function clickTile(x, y) {
  if (state.screen !== "play" || state.phase !== "player" || state.busy) return;
  state.cursor = { x, y };
  const clicked = unitAt(state, x, y);
  const cat = state.selected;

  // confirm a previewed attack by clicking the target again
  if (state.preview && clicked === state.preview.target) {
    await doAttack(state.preview.attacker, clicked);
    return;
  }
  // ability targeting
  if (cat && state.mode === "ability" && !cat.acted) {
    const tile = state.targetTiles.find((t) => t.x === x && t.y === y);
    if (tile) { await doAbility(cat, tile.unit); return; }
    if (cat.ability.id === "slam" && clicked === cat) { await doAbility(cat, cat); return; }
  }
  // attack targeting: first click previews, second confirms
  if (cat && !cat.acted && clicked && clicked.side === "foe" && dist(cat, clicked) <= cat.range) {
    state.preview = { attacker: cat, target: clicked, info: previewStrike(state, cat, clicked, cat.atk) };
    sfx.select();
    refreshHud();
    return;
  }
  // move
  if (cat && !cat.moved && state.mode === "smart") {
    const node = state.moveTiles.find((t) => t.x === x && t.y === y);
    if (node) {
      state.busy = true; state.preview = null; refreshHud();
      sfx.move();
      await animatePath(cat, pathTo(node));
      cat.moved = true;
      triggerTile(cat);
      state.busy = false;
      const foes = foesAlive().filter((f) => dist(cat, f) <= cat.range);
      if (!cat.acted && foes.length) toast(`⚔️ ${cat.name} can attack — click a red foe!`);
      afterCatAction(cat);
      return;
    }
  }
  // select another cat
  if (clicked && clicked.side === "cat") { sfx.select(); selectCat(clicked); return; }
  if (clicked && clicked.side === "foe") {
    toast(`${clicked.face} ${clicked.name}: ❤️${clicked.hp} ⚔️${clicked.atk} 👣${clicked.move} — ${cat ? "out of " + cat.name + "'s range" : "pick a cat first"}`);
    return;
  }
  state.preview = null;
  state.mode = "smart";
  updateOverlays();
  refreshHud();
}

// ---------- interactive tiles + upgrades ----------
function setTile(x, y, ch) {
  const row = state.map[y];
  state.map[y] = row.slice(0, x) + ch + row.slice(x + 1);
}
export function triggerTile(cat) {
  const cell = state.map[cat.y][cat.x];
  if (cell === "Y") {
    setTile(cat.x, cat.y, ".");
    banner("🧶💥 YARN BOMB!", false);
    floater(cat.x, cat.y, "🧶💥 YARN BOMB -8!", "#ff9f1c", 34);
    burst(cat.x, cat.y, "#ff8fab", 34);
    sfx.blast();
    log(`🧶💥 <b>${cat.name}</b> triggers a YARN BOMB — 8 damage to every adjacent machine!`);
    for (const foe of foesAlive().filter((f) => dist(cat, f) === 1)) {
      foe.hp = Math.max(0, foe.hp - 8);
      foe.flash = 250;
      floater(foe.x, foe.y, "-8 💥", "#ff5c8a", 34);
      if (foe.hp <= 0) {
        floater(foe.x, foe.y, "💀 KO!", "#ffd166", 36);
        state.kos++; state.score += SCORE.ko + (foe.score || 0);
        log(`💀 <b>${foe.name}</b> scrapped by the yarn bomb!`);
        sfx.ko();
      }
    }
    state.score += 60;
  } else if (cell === "N") {
    setTile(cat.x, cat.y, ".");
    const healed = Math.min(8, cat.maxHp - cat.hp);
    cat.hp += healed;
    floater(cat.x, cat.y, "🌿 CATNIP +" + healed + " HP", "#a7f070", 30);
    burst(cat.x, cat.y, "#a7f070", 20);
    log(`🌿 <b>${cat.name}</b> rolls in catnip: +${healed} HP!`);
    state.score += 30;
    sfx.heal();
  }
  refreshHud();
}

export const UPGRADES = [
  { id: "hp", icon: "❤️", name: "COZY BEDS", blurb: "+8 MAX HP for every cat", apply: () => { state.upgrades.hp += 8; } },
  { id: "atk", icon: "⚔️", name: "SHARP CLAWS", blurb: "+2 ATTACK for every cat", apply: () => { state.upgrades.atk += 2; } },
  { id: "move", icon: "👣", name: "ZOOMIES", blurb: "+1 MOVE for every cat, all missions", apply: () => { state.upgrades.move += 1; } },
];
export function applyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return null;
  up.apply();
  state.upgradeLog.push(up.icon + " " + up.name);
  state.score += 100;
  return up;
}
export function showUpgradeChoice(saved, bonus, flawless) {
  state.screen = "missionClear";
  showOverlay(`
    <div class="sheet upgrade-sheet"><h2>🎉 ${MISSIONS[state.missionIndex].name.split("—")[1].trim().toUpperCase()} CLEAR!</h2>
    <p>Bonus <b>+${bonus}</b>${flawless ? " (flawless squad!)" : ""} · squad patches up (+60% HP)<br>
    ⭐ Score: <b>${state.score}</b> · 🤖 Scrapped: <b>${state.kos}</b> · 🔥 Best chain: <b>x${state.bestChain}</b></p>
    <div class="upgrade-title">⬆️ CHOOSE 1 UPGRADE FOR THE WHOLE SQUAD ⬆️</div>
    <div class="upgrade-row">
      ${UPGRADES.map((u) => `<button class="upgrade-card" data-upgrade="${u.id}">
        <div class="up-icon">${u.icon}</div><div class="up-name">${u.name}</div>
        <div class="up-blurb">${u.blurb}</div></button>`).join("")}
    </div>
    <p>Next: <b>${MISSIONS[state.missionIndex + 1].name}</b></p></div>`);
  for (const el of document.querySelectorAll(".upgrade-card"))
    el.addEventListener("click", () => {
      const up = applyUpgrade(el.dataset.upgrade);
      sfx.win();
      toast(up.icon + " " + up.name + " chosen!");
      startMission(state.missionIndex + 1, saved);
    });
  refreshHud();
}

// ---------- enemy phase ----------
export async function endTurn() {
  if (state.screen !== "play" || state.phase !== "player" || state.busy) return;
  state.phase = "enemy";
  state.chain = 0;
  state.selected = null;
  state.preview = null;
  state.moveTiles = [];
  state.targetTiles = [];
  banner("ENEMY TURN 🤖", true);
  sfx.foeTurn();
  refreshHud();
  await sleep(750);

  // KING VAC blast fires on the telegraphed zone
  const boss = foesAlive().find((f) => f.kind === "boss");
  if (boss && state.telegraph.length) {
    banner("💥 KING VAC BLAST!", true);
    sfx.blast();
    for (const z of state.telegraph) burst(z.x, z.y, "#ff8fa3", 10);
    await sleep(450);
    for (const cat of catsAlive().filter((c) => state.telegraph.some((z) => z.x === c.x && z.y === c.y))) {
      cat.hp = Math.max(0, cat.hp - 16);
      cat.flash = 250;
      floater(cat.x, cat.y, "-16 💥", "#ff5c8a", 36);
      log(`💥 KING VAC blast hits ${cat.face} <b>${cat.name}</b> for 16!`);
      if (cat.hp <= 0) { floater(cat.x, cat.y, "💀 KO!", "#ffd166", 36); sfx.ko(); }
    }
    state.telegraph = [];
    refreshHud();
    await sleep(550);
    if (checkEnd()) return;
  }

  for (const foe of foesAlive()) {
    if (state.screen !== "play") return;
    if (foe.hp <= 0) continue;
    state.activeFoe = foe;
    if (foe.burn > 0) {
      foe.burn--;
      foe.hp = Math.max(0, foe.hp - 4);
      foe.flash = 250;
      floater(foe.x, foe.y, "🔥 BURN -4", "#ff9f1c", 34);
      burst(foe.x, foe.y, "#ff9f1c", 18);
      log(`🔥 <b>${foe.name}</b> burns for 4!`);
      state.score += 20;
      sfx.blast();
      refreshHud();
      await sleep(600);
      if (foe.hp <= 0) {
        floater(foe.x, foe.y, "💀 KO!", "#ffd166", 36);
        state.kos++; state.score += SCORE.ko + (foe.score || 0);
        log(`💀 <b>${foe.name}</b> burns out!`);
        sfx.ko();
        refreshHud();
        if (checkEnd()) return;
        continue;
      }
    }
    const was = refreshUnit(foe);
    refreshHud();
    if (was === "stunned") {
      floater(foe.x, foe.y, "💫 STUNNED — skips!", "#ffd166", 24);
      log(`💫 ${foe.face} <b>${foe.name}</b> is stunned and skips its turn!`);
      sfx.stun();
      await sleep(650);
      continue;
    }
    const plan = planFoeTurn(state, foe);
    if (plan.path.length) {
      await animatePath(foe, plan.path);
      await sleep(120);
    }
    if (plan.tower && state.tower && state.tower.hp > 0) {
      await lunge(foe, state.tower);
      state.tower.hp -= foe.atk;
      floater(state.tower.x, state.tower.y, "-" + foe.atk + " 🏰", "#ff5c8a", 32);
      burst(state.tower.x, state.tower.y, "#c98a4b", 14);
      log(`🏰 ${foe.face} <b>${foe.name}</b> gnaws the Scratching Tower for ${foe.atk}!`);
      sfx.attack();
      refreshHud();
      await sleep(420);
      if (checkEnd()) return;
    } else if (plan.target && plan.target.hp > 0) {
      await strike(foe, plan.target, foe.atk, "attacks");
      await sleep(300);
      if (checkEnd()) return;
    }
    foe.moved = true; foe.acted = true;
  }
  state.activeFoe = null;

  // boss marks the next blast zone
  const bossNow = foesAlive().find((f) => f.kind === "boss");
  if (bossNow) {
    state.telegraph = bossBlastZone(state);
    if (state.telegraph.length) {
      floater(bossNow.x, bossNow.y, "⚠️ BLAST ZONE!", "#ff5c8a", 28);
      log(`⚠️ <b>KING VAC</b> marks a blast zone — move out of the red stripes!`);
      toast("⚠️ Move out of the red blast zone!");
      sfx.stun();
    }
  }

  // back to the player
  state.totalTurns++;
  state.turn++;
  state.phase = "player";
  for (const cat of catsAlive()) refreshUnit(cat);
  banner("YOUR TURN 🐾", false);
  sfx.turn();
  const first = catsAlive()[0];
  if (first) selectCat(first);
  refreshHud();
}

// ---------- mission end ----------
function checkEnd() {
  if (state.screen !== "play") return true;
  const towerDown = state.tower && state.tower.hp <= 0;
  if (catsAlive().length === 0 || towerDown) {
    state.screen = "defeat";
    sfx.lose();
    showOverlay(`
      <div class="sheet"><h2>${towerDown ? "🏰 THE TOWER FELL!" : "💀 SQUAD DOWN!"}</h2>
      <p>The machines take the garden… this time.</p>
      <div class="final-stats">Mission reached: <b>${state.missionIndex + 1} / 4</b><br>
      Machines scrapped: <b>${state.kos}</b> · Score: <b>${state.score}</b></div>
      <button class="big-btn" id="again-btn">🐾 TRY AGAIN</button></div>`);
    $("again-btn").addEventListener("click", () => { sfx.select(); startGame(); });
    refreshHud();
    return true;
  }
  if (foesAlive().length === 0) {
    const flawless = catsAlive().length === 4;
    const bonus = SCORE.missionClear + Math.max(0, 12 - state.turn) * SCORE.turnBonus + (flawless ? SCORE.flawless : 0);
    state.score += bonus;
    sfx.win();
    if (state.missionIndex >= MISSIONS.length - 1) {
      state.screen = "victory";
      showOverlay(`
        <div class="sheet"><h1>👑 GARDEN SAVED!</h1>
        <p>Mochi's Tactics Squad scrapped KING VAC and every last machine.
        The garden, the tower and the sunny nap spots are yours again! 🐱☀️</p>
        <div class="final-stats">⭐ Final score: <b>${state.score}</b><br>
        🤖 Machines scrapped: <b>${state.kos}</b> · 🔄 Total turns: <b>${state.totalTurns + state.turn}</b><br>
        🐾 Cats standing: <b>${catsAlive().length} / 4</b>${flawless ? " · ✨ FLAWLESS SQUAD!" : ""}<br>
        🔥 Best chain: <b>x${state.bestChain}</b>${state.upgradeLog.length ? " · ⬆️ " + state.upgradeLog.join(" · ") : ""}</div>
        <button class="big-btn" id="again-btn">🐾 PLAY AGAIN</button></div>`);
      $("again-btn").addEventListener("click", () => { sfx.select(); startGame(); });
    } else {
      const saved = {};
      for (const c of state.units.filter((u) => u.side === "cat")) saved[c.id] = c.hp;
      showUpgradeChoice(saved, bonus, flawless);
    }
    refreshHud();
    return true;
  }
  return false;
}

function showOverlay(html) {
  const el = $("overlay");
  el.innerHTML = html;
  el.classList.add("show");
}
function hideOverlay() {
  const el = $("overlay");
  el.classList.remove("show");
  el.innerHTML = "";
}

function showTitle() {
  state.screen = "title";
  showOverlay(`
    <div class="sheet">
      <h1>🐾 MOCHI'S<br>TACTICS SQUAD</h1>
      <div class="subtitle">🌙 MOONLIT UPGRADES ⬆️</div>
      <p>Robot vacuums, 🦉 owl drones and laser turrets have invaded!<br>
      <b style="color:#41a6f6">Blue = move</b>, <b style="color:#ff5c8a">red = attack</b> ·
      🔥 build a <b>CHAIN</b> for bonus damage · 🧶 step on <b>YARN BOMBS</b> ·
      🌿 catnip heals · choose an <b>⬆️ UPGRADE</b> after every mission.<br>
      Clear <b>4 missions</b> — garden, tower, 🌙 moonlit rooftops — and scrap <b>👑 KING VAC</b>!</p>
      <div class="roster">
        ${CATS.map((c) => `<div class="rc"><div class="face">${c.face}</div><div class="nm">${c.name}</div>
          <div class="rl">${c.role}<br>${c.ability.icon} ${c.ability.name}</div></div>`).join("")}
      </div>
      <button class="big-btn" id="start-btn">▶ START MISSION 1</button>
      <p style="font-size:16px">Mouse or keyboard: WASD/arrows + Enter · Tab next cat · E end turn</p>
    </div>`);
  $("start-btn").addEventListener("click", () => { sfx.select(); startGame(); });
}

// ---------- input ----------
canvas.addEventListener("click", (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((ev.clientX - rect.left) / rect.width) * 10);
  const y = Math.floor(((ev.clientY - rect.top) / rect.height) * 8);
  clickTile(x, y);
});
$("attack-btn").addEventListener("click", async () => {
  if (state.preview) { await doAttack(state.preview.attacker, state.preview.target); return; }
  if (!state.selected || state.selected.acted) return;
  state.mode = state.mode === "attack" ? "smart" : "attack";
  sfx.select();
  updateOverlays(); refreshHud();
  if (state.mode === "attack" && !state.targetTiles.length)
    toast(`No foe in ${state.selected.name}'s range (${state.selected.range}) — move closer!`);
});
$("ability-btn").addEventListener("click", async () => {
  const cat = state.selected;
  if (!cat || cat.acted || cat.cooldown > 0) return;
  if (cat.ability.id === "slam") {
    if (foesAlive().some((f) => dist(cat, f) === 1)) { await doAbility(cat, cat); }
    else toast("💥 Ground Slam needs a foe right next to Tama!");
    return;
  }
  state.mode = state.mode === "ability" ? "smart" : "ability";
  state.preview = null;
  sfx.select();
  updateOverlays(); refreshHud();
  toast(`${cat.ability.icon} ${cat.ability.name}: click a highlighted target`);
});
$("wait-btn").addEventListener("click", () => {
  const cat = state.selected;
  if (!cat) return;
  cat.moved = true; cat.acted = true;
  floater(cat.x, cat.y, "💤", "#a8c8ec", 28);
  sfx.select();
  afterCatAction(cat);
});
$("end-turn-btn").addEventListener("click", () => endTurn());
$("mute-btn").addEventListener("click", () => {
  setMuted(!isMuted());
  $("mute-btn").textContent = isMuted() ? "🔇" : "🔊";
});

document.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (state.screen === "title" && (k === "enter" || k === " ")) { startGame(); return; }
  if (k === "m") { $("mute-btn").click(); return; }
  if (state.screen !== "play" || state.phase !== "player" || state.busy) return;
  const cur = state.cursor;
  if (k === "arrowleft" || k === "a") cur.x = Math.max(0, cur.x - 1);
  else if (k === "arrowright" || k === "d") cur.x = Math.min(9, cur.x + 1);
  else if (k === "arrowup" || k === "w") cur.y = Math.max(0, cur.y - 1);
  else if (k === "arrowdown" || k === "s") cur.y = Math.min(7, cur.y + 1);
  else if (k === "enter" || k === " ") { ev.preventDefault(); clickTile(cur.x, cur.y); }
  else if (k === "escape") { state.preview = null; state.mode = "smart"; updateOverlays(); refreshHud(); }
  else if (k === "e") endTurn();
  else if (k === "tab") {
    ev.preventDefault();
    const ready = catsAlive().filter((c) => !(c.moved && c.acted));
    const pool = ready.length ? ready : catsAlive();
    const idx = pool.indexOf(state.selected);
    const next = pool[(idx + 1) % pool.length];
    if (next) { sfx.select(); selectCat(next); }
  } else if (["1", "2", "3", "4"].includes(k)) {
    const cat = state.units.filter((u) => u.side === "cat")[Number(k) - 1];
    if (cat && cat.hp > 0) { sfx.select(); selectCat(cat); }
  }
});

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  for (const p of state.particles) p.age += dt;
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const u of state.units) if (u.flash > 0) u.flash -= dt;
  drawBoard(g, state, now);
  requestAnimationFrame(frame);
}

// Boot: title over a live mission-1 board, or a staged screenshot scene.
startMission(0, null);
if (params.has("shot")) {
  stageShot(params.get("shot"), state, {
    startMission, startGame, selectCat, clickTile, floater, refreshHud,
    showTitle, updateOverlays, previewStrike, showUpgradeChoice, applyUpgrade,
  });
} else {
  showTitle();
  refreshHud();
}
requestAnimationFrame(frame);

// Handle for the headless playtest harness.
window.__tactics = { state, startGame, startMission, selectCat, clickTile, endTurn, refreshHud, applyUpgrade, triggerTile };
