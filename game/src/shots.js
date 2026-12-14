// shots.js — staged scenes for the entry screenshots (?shot=<name>).
// v2 scenes: moonlit rooftops cover (owl drones, laser turret, yarn bomb,
// catnip, BURN + MARKED chips, chain), the upgrade choice, KING VAC, title.

function place(state, id, x, y, hp) {
  const u = state.units.find((unit) => unit.id === id || unit.kind === id);
  if (u) { u.x = x; u.y = y; if (hp !== undefined) u.hp = hp; }
  return u;
}
function hideBanner() {
  document.getElementById("phase-banner").classList.remove("show");
}
function setLog(state, lines) {
  state.log = lines;
  document.getElementById("log").innerHTML =
    lines.map((l) => `<div>${l}</div>`).join("");
}

export function stageShot(name, state, api) {
  if (name === "title") {
    api.startMission(0, null);
    api.showTitle();
    hideBanner();
    api.refreshHud();
    return;
  }

  if (name === "moonlit" || name === "board") {
    // Cover shot: Mission 3 at night. Mochi (MARKED by the turret laser)
    // faces a Robo-Vac beside a yarn bomb; an Owl Drone burns from Kiko's
    // yarn; chain x3 banner + chip; blue move / red attack tiles readable.
    api.applyUpgrade("atk");
    api.startMission(2, null);
    state.score = 2140;
    state.turn = 3;
    state.kos = 8;
    state.chain = 3;
    state.bestChain = 3;
    const mochi = place(state, "mochi", 5, 4, 26);
    mochi.marked = 2;
    place(state, "kiko", 4, 6, 22);
    place(state, "suki", 3, 5, 20).shield = 8;
    place(state, "tama", 5, 6, 40);
    place(state, "vac", 6, 4, 15);
    const owl = place(state, "owl", 6, 2, 12);
    owl.burn = 2;
    place(state, "turret", 9, 5, 24);
    place(state, "elite", 8, 6, 33);
    const mouse = place(state, "mouse", 8, 4, 9);
    mouse.stun = 1;
    const owl2 = state.units.filter((u) => u.kind === "owl")[1];
    if (owl2) owl2.hp = 0;
    const zap = state.units.find((u) => u.kind === "zap");
    if (zap) zap.hp = 0;
    api.selectCat(mochi);
    api.floater(6, 1, "🔥 BURN -4", "#ff9f1c", 30);
    setLog(state, [
      "🧶 <b>Kiko</b> yarns Owl Drone — 🔥 BURNING -4/turn!",
      "🎯 Laser Turret MARKS Mochi: +4 damage taken!",
      "🔥 CHAIN x3 — every hit this turn hits harder!",
    ]);
    hideBanner();
    api.refreshHud();
    return;
  }

  if (name === "upgrades" || name === "attack") {
    // The between-mission upgrade draft, over the cleared Garden Gate.
    api.startMission(0, null);
    state.score = 1250;
    state.kos = 5;
    state.bestChain = 4;
    state.chain = 4;
    place(state, "mochi", 6, 4, 24);
    place(state, "tama", 7, 5, 40);
    place(state, "kiko", 5, 6, 18);
    place(state, "suki", 4, 4, 26).shield = 8;
    for (const f of state.units.filter((u) => u.side === "foe")) f.hp = 0;
    const saved = {};
    for (const c of state.units.filter((u) => u.side === "cat")) saved[c.id] = c.hp;
    api.showUpgradeChoice(saved, 860, true);
    setLog(state, [
      "🎉 Garden Gate cleared — flawless squad!",
      "⬆️ Pick ONE upgrade for the whole squad…",
    ]);
    hideBanner();
    api.refreshHud();
    return;
  }

  if (name === "boss") {
    api.applyUpgrade("atk");
    api.applyUpgrade("hp");
    api.startMission(3, null);
    state.score = 3980;
    state.turn = 5;
    state.kos = 17;
    state.chain = 2;
    state.bestChain = 5;
    place(state, "mochi", 5, 3, 30);
    place(state, "kiko", 4, 5, 22);
    place(state, "suki", 3, 4, 26).shield = 8;
    place(state, "tama", 6, 4, 44);
    const boss = place(state, "boss", 7, 4, 58);
    boss.burn = 1;
    place(state, "elite", 8, 2, 29);
    place(state, "vac", 7, 6, 14);
    place(state, "zap", 8, 5, 18);
    const mouse = state.units.find((u) => u.kind === "mouse");
    if (mouse) mouse.hp = 0;
    state.telegraph = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        state.telegraph.push({ x: 5 + dx, y: 4 + dy });
    const tama = state.units.find((u) => u.id === "tama");
    api.selectCat(tama);
    api.floater(boss.x, boss.y - 2, "⚠️ BLAST ZONE!", "#ff5c8a", 28);
    hideBanner();
    setLog(state, [
      "⚠️ <b>KING VAC</b> marks a blast zone — move out of the red stripes!",
      "🔥 KING VAC is BURNING from Kiko's yarn!",
      "⬆️ Squad upgrades: ⚔️ SHARP CLAWS · ❤️ COZY BEDS",
    ]);
    api.refreshHud();
  }
}
