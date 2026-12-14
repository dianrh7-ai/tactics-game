// data.js — every fact about the squad, the enemy machines, terrain and missions.
// No logic lives here; board.js, combat.js and ai.js read these tables.

export const COLS = 10;
export const ROWS = 8;
export const TILE = 76;

// Terrain codes used by the mission maps below.
//   .  lawn          ,  flower bed (cover)   T  tree (cover, blocks)
//   #  crate (blocks, cover for neighbours)  ~  pond (blocks)
//   S  scratching tower (mission 2 objective, blocks)
export const TERRAIN = {
  ".": { name: "Lawn", passable: true, cover: 0 },
  ",": { name: "Flower bed", passable: true, cover: 4 },
  "T": { name: "Tree", passable: false, cover: 0 },
  "#": { name: "Crate", passable: false, cover: 0 },
  "~": { name: "Pond", passable: false, cover: 0 },
  "S": { name: "Scratching Tower", passable: false, cover: 0 },
  "Y": { name: "Yarn Bomb", passable: true, cover: 0 },
  "N": { name: "Catnip Patch", passable: true, cover: 0 },
  "L": { name: "Lantern", passable: true, cover: 4 },
};

// The four cats. `range` is Manhattan distance; `ability` is the special move
// each cat can spend its action on instead of a normal attack.
export const CATS = [
  {
    id: "mochi", name: "Mochi", face: "🐱", role: "Leader · balanced",
    hp: 32, move: 4, atk: 10, range: 1, fur: "#f6c453", stripe: "#d98e2b", scarf: "#ef476f",
    weapon: "Paw Swipe",
    ability: { id: "pounce", name: "Pounce", icon: "🐾", range: 3, dmg: 13, cooldown: 3,
      blurb: "Leap up to 3 tiles onto a foe: 13 dmg + STUN" },
  },
  {
    id: "kiko", name: "Kiko", face: "😸", role: "Scout · fast yarn thrower",
    hp: 24, move: 6, atk: 7, range: 3, fur: "#c9ced6", stripe: "#8b95a7", scarf: "#41a6f6",
    weapon: "Yarn Toss",
    ability: { id: "rapid", name: "Rapid Yarn", icon: "🧶", range: 3, dmg: 6, cooldown: 3,
      blurb: "Throw yarn twice: 6 + 6 dmg + 🔥 BURN 4/turn" },
  },
  {
    id: "suki", name: "Suki", face: "😻", role: "Medic · heals + shields",
    hp: 26, move: 4, atk: 6, range: 2, fur: "#f7e8d8", stripe: "#d9a05b", scarf: "#38b764",
    weapon: "Bell Chime",
    ability: { id: "heal", name: "Purr Heal", icon: "💚", range: 3, heal: 14, cooldown: 2,
      blurb: "Heal an ally 14 HP and give a 🛡 shield" },
  },
  {
    id: "tama", name: "Tama", face: "🦁", role: "Tank · huge paws",
    hp: 46, move: 3, atk: 12, range: 1, fur: "#b07a45", stripe: "#7c4f24", scarf: "#7e2553",
    weapon: "Mega Paw",
    ability: { id: "slam", name: "Ground Slam", icon: "💥", range: 0, dmg: 9, cooldown: 3,
      blurb: "Slam: 9 dmg to EVERY adjacent foe + SLOW" },
  },
];

// Enemy machines. `kind` picks the drawing in render.js.
export const FOES = {
  mouse: { kind: "mouse", name: "Wind-up Mouse", face: "🐭", hp: 14, move: 5, atk: 6, range: 1, score: 100 },
  vac:   { kind: "vac",   name: "Robo-Vac",      face: "🤖", hp: 26, move: 3, atk: 9, range: 1, score: 200 },
  zap:   { kind: "zap",   name: "Zapper Drone",  face: "🛸", hp: 18, move: 4, atk: 7, range: 2, score: 250 },
  elite: { kind: "elite", name: "Turbo-Vac Elite", face: "👾", hp: 40, move: 3, atk: 12, range: 1, score: 400 },
  boss:  { kind: "boss",  name: "KING VAC",      face: "👑", hp: 95, move: 2, atk: 14, range: 1, score: 1500 },
  owl:   { kind: "owl",   name: "Owl Drone",     face: "🦉", hp: 20, move: 4, atk: 8, range: 3, score: 300 },
  turret:{ kind: "turret",name: "Laser Turret",  face: "🔴", hp: 24, move: 0, atk: 9, range: 4, score: 350 },
};

// Three missions. `cats` / `foes` are [id-or-kind, x, y] start tiles.
// `objective` is the banner text; `towerHp` only on mission 2.
export const MISSIONS = [
  {
    name: "Mission 1 — Garden Gate",
    objective: "🎯 Defeat every machine in the garden!",
    map: [
      "....TT.Y..",
      "..,,....#.",
      "....~~....",
      ".#..~~..,,",
      "....##..Y.",
      "..,,....T.",
      "..N.TT....",
      ".#......#.",
    ],
    cats: [["mochi", 1, 3], ["kiko", 1, 5], ["suki", 0, 4], ["tama", 2, 4]],
    foes: [["mouse", 7, 2], ["mouse", 8, 5], ["vac", 8, 3], ["vac", 6, 6], ["zap", 9, 1]],
  },
  {
    name: "Mission 2 — Protect the Tower",
    objective: "🎯 Keep the Scratching Tower standing — defeat all machines!",
    towerHp: 45,
    map: [
      "..,,....,,",
      "....##....",
      ".T......T.",
      "....S.....",
      "..,,..,..",
      ".#..~~..#.",
      "....~~....",
      "..,,....,,",
    ],
    cats: [["mochi", 3, 3], ["kiko", 6, 5], ["suki", 3, 5], ["tama", 5, 3]],
    foes: [["mouse", 0, 0], ["mouse", 9, 7], ["vac", 9, 0], ["vac", 0, 7],
           ["zap", 9, 3], ["zap", 0, 4], ["elite", 8, 6]],
  },
  {
    name: "Mission 3 — Moonlit Rooftops 🌙",
    objective: "🌙 Cross the rooftops! 🦉 Owl Drones + Laser Turrets MARK cats (+4 dmg taken). Step on 🧶 Yarn Bombs, heal on catnip!",
    night: true,
    map: [
      "..L..##.L.",
      ".Y..,,..N.",
      "..##....#.",
      "L...~~....",
      ".#..Y...#.",
      "..,,..##..",
      ".N...L....",
      "..#....#..",
    ],
    cats: [["mochi", 1, 3], ["kiko", 1, 5], ["suki", 0, 4], ["tama", 2, 4]],
    foes: [["owl", 8, 1], ["owl", 7, 6], ["turret", 9, 5], ["vac", 7, 3],
           ["mouse", 6, 2], ["elite", 6, 6], ["zap", 9, 0]],
  },
  {
    name: "Mission 4 — KING VAC",
    objective: "👑 Defeat KING VAC! Red striped tiles = his next blast zone!",
    map: [
      "....##....",
      "..,,....,,",
      ".T..~~..T.",
      "....~~....",
      "..#....#..",
      "..Y.,,..N.",
      ".T......T.",
      "....##....",
    ],
    cats: [["mochi", 1, 3], ["kiko", 1, 5], ["suki", 0, 4], ["tama", 2, 4]],
    foes: [["boss", 8, 3], ["elite", 7, 5], ["vac", 7, 1], ["mouse", 6, 6], ["zap", 9, 6]],
  },
];

export const SCORE = {
  hit: 10, crit: 30, ko: 50, heal: 25, missionClear: 500, turnBonus: 40, flawless: 300,
};
