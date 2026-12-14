# 🐾 Mochi's Tactics Squad — Moonlit Upgrades 🌙

[![Make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dianrh7-ai/tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dianrh7-ai/tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Entry for the Make.fun bounty [**Make the best turn-based tactics game**](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
($100, 50 paid places, deadline Mon 14 Dec 2026 23:00 WIB / 16:00 UTC).

Robot vacuums, wind-up mice, 🦉 owl drones and laser turrets have invaded.
Command a squad of four cats on a 10×8 tactics grid across **4 missions**:
retake the Garden Gate, protect the Scratching Tower, cross the
**🌙 Moonlit Rooftops** by lantern light, and scrap **👑 KING VAC** — whose
red striped blast zone is telegraphed a turn ahead, so you can move out of it.

**New in v2 — Moonlit Upgrades:** a night rooftop mission with two new
enemies (🦉 **Owl Drone** and 🔴 **Laser Turret**, whose laser sight
**🎯 MARKS** a cat for +4 damage taken), a **⬆️ choose-1-of-3 squad upgrade**
after every mission (❤️ +8 max HP / ⚔️ +2 attack / 👣 +1 move), **🔥 BURN**
damage-over-time from Kiko's yarn, a **🔥 CHAIN counter** that makes every
hit in a turn hit harder, and interactive tiles: step on a **🧶 Yarn Bomb**
to blast every adjacent machine for 8, or roll in **🌿 catnip** to heal 8.

## The squad

| Cat | Role | Ability |
|---|---|---|
| 🐱 **Mochi** | Leader, balanced | 🐾 **Pounce** — leap 3 tiles, 13 dmg + 💫 stun |
| 😸 **Kiko** | Fast scout, yarn range 3 | 🧶 **Rapid Yarn** — throw twice + 🔥 burn |
| 😻 **Suki** | Medic | 💚 **Purr Heal** — heal 14 + 🛡 shield |
| 🦁 **Tama** | Tank, 46 HP | 💥 **Ground Slam** — every adjacent foe + 🐌 slow |

## How to play

- Click a cat: **blue tiles** move, **red tiles** attack. Clicking a foe
  first shows the **damage preview** (hit %, crit, cover, combo, KO) —
  click again or press ATTACK to strike.
- Each cat moves **and** acts once per turn, in any order. Big green
  **END TURN** hands over to the machines.
- **COMBO +3**: attacking a foe a teammate stands next to deals bonus damage.
- **🔥 CHAIN**: every cat hit in one turn raises the chain — the next hits
  deal +1 damage per chain level (max +4) and score bonus points.
- **⬆️ Upgrades**: clear a mission, pick 1 of 3 squad-wide upgrades.
- **🧶 Yarn Bombs / 🌿 catnip / 🏮 lanterns**: interactive tiles — blast,
  heal, or take cover in the lantern light.
- **🌿 Cover**: flower beds, crates and trees cut incoming damage and hit chance.
- Enemy AI walks around ponds and crates, hunts your weakest cat, gnaws the
  tower in mission 2, and the boss marks his blast zone before firing.
- Keyboard: WASD/arrows move the cursor, Enter select/confirm, Tab next cat,
  1–4 pick a cat, Esc cancel, E end turn, M mute.
- Fully offline, no network requests, WebAudio synth sound effects.

## Run it

```sh
node serve.ts        # then open http://localhost:8080/
# or just open game/index.html in a desktop browser
```

Handing in (what the grader runs): `node main.ts` copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` via `vendor/makefun-game.ts`.

## Files

- `main.ts` — dossier hand-in program (Node 22, stdlib only)
- `serve.ts` — local static server for playtesting
- `game/index.html`, `game/style.css` — page + HUD/panel styling
- `game/src/data.js` — cats, machines, terrain, the 4 mission maps
- `game/src/board.js` — grid, BFS move ranges, cover, AI pathing
- `game/src/combat.js` — damage preview, combo/crit/shield/status maths
- `game/src/ai.js` — enemy brains, tower gnawing, boss blast zone
- `game/src/render.js` — all canvas drawing (board, units, overlays)
- `game/src/sound.js` — WebAudio synth effects
- `game/src/shots.js` — staged screenshot scenes (`?shot=moonlit|upgrades|boss|title`)
- `game/src/main.js` — state, turn flow, input, HUD, missions
- `screenshots/` — 4 real renders, 1280×720
- `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed. Original cats, machines, maps and sounds.
