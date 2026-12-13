// shots.js — staged scenes for the entry screenshots (?shot=<name>).
// Each scene drives the real game state into a readable moment:
// title, mid-battle board, attack preview, and the KING VAC boss fight.

function place(state, id, x, y, hp) {
  const u = state.units.find((unit) => unit.id === id || unit.kind === id);
  if (u) { u.x = x; u.y = y; if (hp !== undefined) u.hp = hp; }
  return u;
}

export function stageShot(name, state, api) {
  if (name === "title") {
    api.startMission(0, null);
    api.showTitle();
    api.refreshHud();
    return;
  }

  if (name === "board") {
    api.startMission(0, null);
    state.score = 640;
    state.turn = 3;
    state.kos = 1;
    // mid-battle: Mochi face-to-face with a Robo-Vac (red target tile),
    // blue move tiles around her, squad and machines closing in
    place(state, "mochi", 6, 4, 26);
    place(state, "kiko", 5, 6, 24);
    place(state, "suki", 4, 5, 20).shield = 8;
    place(state, "tama", 6, 5, 38);
    place(state, "vac", 7, 4, 17);
    const mouse = place(state, "mouse", 8, 6, 9);
    mouse.stun = 1;
    place(state, "zap", 8, 2, 18);
    // one mouse and the second vac already scrapped
    const deadMouse = state.units.filter((u) => u.kind === "mouse")[1];
    if (deadMouse) deadMouse.hp = 0;
    const deadVac = state.units.filter((u) => u.kind === "vac")[1];
    if (deadVac) deadVac.hp = 0;
    state.kos = 2;
    const mochi = state.units.find((u) => u.id === "mochi");
    api.selectCat(mochi); // blue move tiles + red attack target beside her
    api.floater(8, 6, "💫 STUNNED!", "#ffd166", 26);
    api.floater(7, 4, "-9 ⚔️", "#ff5c8a", 32);
    state.log = [
      "🐾 <b>Mochi</b> pounces on Robo-Vac for <b>13</b> — 💫 stunned!",
      "💚 <b>Suki</b> purr-heals Mochi +14 HP and a shield!",
      "🤖 <b>Robo-Vac</b> attacks Tama for 5 (🌿 cover)",
    ];
    document.getElementById("log").innerHTML =
      state.log.map((l) => `<div>${l}</div>`).join("");
    api.refreshHud();
    return;
  }

  if (name === "attack") {
    api.startMission(0, null);
    state.score = 980;
    state.turn = 4;
    state.kos = 2;
    place(state, "mochi", 6, 4, 24);
    place(state, "tama", 7, 5, 40); // beside the vac: COMBO +3
    place(state, "kiko", 5, 6, 18);
    place(state, "suki", 4, 4, 26).shield = 8;
    const vac = place(state, "vac", 7, 4, 11);
    place(state, "zap", 8, 2, 12);
    const mouse = place(state, "mouse", 8, 6, 14);
    mouse.slow = 1;
    // the other mouse and vac are already scrapped (KOs 2, 3 foes left)
    const deadMouse = state.units.filter((u) => u.kind === "mouse")[1];
    if (deadMouse) deadMouse.hp = 0;
    const deadVac = state.units.filter((u) => u.kind === "vac")[1];
    if (deadVac) deadVac.hp = 0;
    const mochi = state.units.find((u) => u.id === "mochi");
    api.selectCat(mochi);
    state.preview = {
      attacker: mochi, target: vac,
      info: api.previewStrike(state, mochi, vac, mochi.atk),
    };
    api.floater(7, 4, "CRIT -16", "#ffd166", 40);
    api.floater(6, 4, "COMBO +3!", "#a7f070", 26);
    api.floater(8, 6, "🐌 SLOWED!", "#a8c8ec", 24);
    state.log = [
      "💥 <b>Tama</b> slams Wind-up Mouse for <b>9</b> — 🐌 slowed!",
      "🧶 <b>Kiko</b> yarns Zapper Drone for <b>7</b>",
      "⚔️ <b>Mochi</b> lines up a combo strike…",
    ];
    document.getElementById("log").innerHTML =
      state.log.map((l) => `<div>${l}</div>`).join("");
    api.refreshHud();
    return;
  }

  if (name === "boss") {
    api.startMission(2, null);
    state.score = 2850;
    state.turn = 5;
    state.kos = 11;
    place(state, "mochi", 5, 3, 22);
    place(state, "kiko", 4, 5, 16);
    place(state, "suki", 3, 4, 20).shield = 8;
    place(state, "tama", 6, 4, 34);
    const boss = place(state, "boss", 7, 4, 58);
    place(state, "elite", 8, 2, 29);
    place(state, "vac", 7, 6, 14);
    place(state, "zap", 8, 5, 18);
    const mouse = state.units.find((u) => u.kind === "mouse");
    if (mouse) mouse.hp = 0;
    // telegraphed blast zone over Mochi + Kiko + Tama (boss stands clear)
    state.telegraph = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        state.telegraph.push({ x: 5 + dx, y: 4 + dy });
    const tama = state.units.find((u) => u.id === "tama");
    api.selectCat(tama); // blue move tiles out of the zone + red boss target
    api.floater(boss.x, boss.y, "⚠️ BLAST ZONE!", "#ff5c8a", 28);
    api.floater(5, 3, "-16 💥", "#ff5c8a", 32);
    state.log = [
      "⚠️ <b>KING VAC</b> marks a blast zone — move out of the red stripes!",
      "🐾 <b>Mochi</b> pounces on KING VAC for <b>13</b>",
      "💚 <b>Suki</b> purr-heals Tama +14 HP and a shield!",
    ];
    document.getElementById("log").innerHTML =
      state.log.map((l) => `<div>${l}</div>`).join("");
    api.refreshHud();
  }
}
