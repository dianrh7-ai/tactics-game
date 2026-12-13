# 🐾 Mochi's Tactics Squad

[![Make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dianrh7-ai/tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dianrh7-ai/tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

Entry for the Make.fun bounty [**Make the best turn-based tactics game**](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
($100, 50 paid places, deadline Mon 14 Dec 2026 23:00 WIB / 16:00 UTC).

Robot vacuums and wind-up mice have invaded the garden. Command a squad of
four cats on a 10×8 tactics grid across **3 missions**: retake the Garden
Gate, protect the Scratching Tower, and scrap **👑 KING VAC** — whose red
striped blast zone is telegraphed a turn ahead, so you can move out of it.

## The squad

| Cat | Role | Ability |
|---|---|---|
| 🐱 **Mochi** | Leader, balanced | 🐾 **Pounce** — leap 3 tiles, 13 dmg + 💫 stun |
| 😸 **Kiko** | Fast scout, yarn range 3 | 🧶 **Rapid Yarn** — throw twice |
| 😻 **Suki** | Medic | 💚 **Purr Heal** — heal 14 + 🛡 shield |
| 🦁 **Tama** | Tank, 46 HP | 💥 **Ground Slam** — every adjacent foe + 🐌 slow |

## How to play

- Click a cat: **blue tiles** move, **red tiles** attack. Clicking a foe
  first shows the **damage preview** (hit %, crit, cover, combo, KO) —
  click again or press ATTACK to strike.
- Each cat moves **and** acts once per turn, in any order. Big green
  **END TURN** hands over to the machines.
- **COMBO +3**: attacking a foe a teammate stands next to deals bonus damage.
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
- `game/src/data.js` — cats, machines, terrain, the 3 mission maps
- `game/src/board.js` — grid, BFS move ranges, cover, AI pathing
- `game/src/combat.js` — damage preview, combo/crit/shield/status maths
- `game/src/ai.js` — enemy brains, tower gnawing, boss blast zone
- `game/src/render.js` — all canvas drawing (board, units, overlays)
- `game/src/sound.js` — WebAudio synth effects
- `game/src/shots.js` — staged screenshot scenes (`?shot=title|board|attack|boss`)
- `game/src/main.js` — state, turn flow, input, HUD, missions
- `screenshots/` — 4 real renders, 1280×720
- `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed. Original cats, machines, maps and sounds.
