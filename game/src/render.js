// render.js — all canvas drawing: the garden board, terrain, big readable
// cat and machine units, move/attack overlays, HP bars, status icons,
// the boss telegraph zone, and floating damage numbers.

import { COLS, ROWS, TILE } from "./data.js";
import { coverAt } from "./board.js";

const px = (x) => x * TILE;
const py = (y) => y * TILE;

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawTerrain(g, state, t) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = state.map[y][x];
      const X = px(x), Y = py(y);
      g.fillStyle = state.night
        ? ((x + y) % 2 ? "#2e3d6e" : "#35487c")
        : ((x + y) % 2 ? "#5db356" : "#67bf5e");
      g.fillRect(X, Y, TILE, TILE);
      if (state.night) {
        g.strokeStyle = "rgba(160,190,255,0.16)"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(X, Y + 25); g.lineTo(X + TILE, Y + 25);
        g.moveTo(X, Y + 51); g.lineTo(X + TILE, Y + 51); g.stroke();
        if ((x * 31 + y * 17) % 4 === 0) {
          g.fillStyle = "rgba(255,255,210,0.9)";
          g.beginPath(); g.arc(X + 12 + ((x * 13 + y * 7) % 50), Y + 10 + ((x * 5 + y * 11) % 20), 2.2, 0, 7); g.fill();
        }
      }
      // mowing stripes + grass speckles, fixed per tile so frames are stable
      g.fillStyle = "rgba(255,255,255,0.05)";
      if (x % 2 === 0) g.fillRect(X, Y, TILE / 2, TILE);
      g.fillStyle = "rgba(30,90,40,0.35)";
      const s = (x * 37 + y * 17) % 5;
      for (let i = 0; i < 3; i++)
        g.fillRect(X + 8 + ((s * 13 + i * 19) % 56), Y + 10 + ((s * 7 + i * 23) % 54), 3, 6);

      if (cell === ",") drawFlowers(g, X, Y, x, y);
      if (cell === "~") drawPond(g, X, Y, t);
      if (cell === "#") drawCrate(g, X, Y);
      if (cell === "T") drawTree(g, X, Y);
      if (cell === "S") drawTower(g, X, Y, state);
      if (cell === "Y") drawYarnBomb(g, X, Y, t);
      if (cell === "N") drawCatnip(g, X, Y);
      if (cell === "L") drawLantern(g, X, Y, t);
      g.strokeStyle = "rgba(20,60,30,0.28)";
      g.lineWidth = 1.5;
      g.strokeRect(X + 0.75, Y + 0.75, TILE - 1.5, TILE - 1.5);
    }
  }
  // tile labels in a second pass so neighbour tiles never paint over them
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const cell = state.map[y][x], X = px(x), Y = py(y);
      if (cell === "Y") pill(g, X, Y + TILE - 21, "🧶 BOMB -8", "rgba(177,62,83,0.95)");
      if (cell === "N") pill(g, X, Y + TILE - 21, "🌿 CATNIP +8", "rgba(24,110,58,0.95)");
      if (cell === "L") pill(g, X, Y + TILE - 21, "🏮 LANTERN", "rgba(90,58,0,0.92)");
    }
}

function drawFlowers(g, X, Y, x, y) {
  g.fillStyle = "rgba(38,110,52,0.55)";
  roundRect(g, X + 4, Y + 4, TILE - 8, TILE - 8, 14); g.fill();
  const colors = ["#ff8fab", "#ffd166", "#ffffff", "#c77dff"];
  for (let i = 0; i < 7; i++) {
    const fx = X + 14 + ((x * 29 + i * 17) % 48);
    const fy = Y + 14 + ((y * 23 + i * 19) % 48);
    g.fillStyle = colors[(x + y + i) % colors.length];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      g.beginPath(); g.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3.4, 0, 7); g.fill();
    }
    g.fillStyle = "#ff9f1c";
    g.beginPath(); g.arc(fx, fy, 2.6, 0, 7); g.fill();
  }
  g.font = "17px sans-serif";
  g.fillText("🛡", X + TILE - 24, Y + 21);
}

function drawPond(g, X, Y, t) {
  const grad = g.createLinearGradient(X, Y, X, Y + TILE);
  grad.addColorStop(0, "#41a6f6"); grad.addColorStop(1, "#1d6fb8");
  g.fillStyle = grad;
  roundRect(g, X + 2, Y + 2, TILE - 4, TILE - 4, 16); g.fill();
  g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 2.5;
  for (let i = 0; i < 2; i++) {
    const wy = Y + 24 + i * 26 + Math.sin(t / 500 + i * 2) * 2;
    g.beginPath();
    g.arc(X + 22, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
    g.arc(X + 48, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke();
  }
}

function drawCrate(g, X, Y) {
  g.fillStyle = "rgba(0,0,0,0.22)";
  g.beginPath(); g.ellipse(X + 38, Y + 66, 30, 8, 0, 0, 7); g.fill();
  g.fillStyle = "#c98a4b";
  roundRect(g, X + 9, Y + 12, 58, 52, 5); g.fill();
  g.strokeStyle = "#7c4f24"; g.lineWidth = 4;
  roundRect(g, X + 9, Y + 12, 58, 52, 5); g.stroke();
  g.beginPath();
  g.moveTo(X + 9, Y + 12); g.lineTo(X + 67, Y + 64);
  g.moveTo(X + 67, Y + 12); g.lineTo(X + 9, Y + 64);
  g.lineWidth = 3; g.stroke();
  g.font = "16px sans-serif";
  g.fillText("🛡", X + TILE - 23, Y + 20);
}

function drawTree(g, X, Y) {
  g.fillStyle = "rgba(0,0,0,0.22)";
  g.beginPath(); g.ellipse(X + 38, Y + 68, 27, 7, 0, 0, 7); g.fill();
  g.fillStyle = "#7c4f24";
  g.fillRect(X + 32, Y + 44, 12, 24);
  for (const [cx, cy, r, c] of [[38, 30, 27, "#2e7d46"], [22, 40, 18, "#38a05a"], [54, 40, 18, "#38a05a"], [38, 20, 19, "#46b96a"]]) {
    g.fillStyle = c;
    g.beginPath(); g.arc(X + cx, Y + cy, r, 0, 7); g.fill();
  }
  g.fillStyle = "#ef476f";
  for (const [ax, ay] of [[26, 28], [48, 22], [40, 42], [56, 36]]) {
    g.beginPath(); g.arc(X + ax, Y + ay, 4, 0, 7); g.fill();
  }
}

function drawTower(g, X, Y, state) {
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath(); g.ellipse(X + 38, Y + 70, 30, 7, 0, 0, 7); g.fill();
  g.fillStyle = "#8a5a33";
  roundRect(g, X + 30, Y + 26, 16, 42, 4); g.fill();
  g.strokeStyle = "#c98a4b"; g.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    g.beginPath(); g.moveTo(X + 30, Y + 33 + i * 8); g.lineTo(X + 46, Y + 33 + i * 8); g.stroke();
  }
  g.fillStyle = "#ef476f";
  roundRect(g, X + 12, Y + 8, 52, 20, 8); g.fill();
  g.fillStyle = "#ffd166";
  g.beginPath(); g.arc(X + 62, Y + 34, 7, 0, 7); g.fill();
  g.strokeStyle = "#7c4f24"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(X + 52, Y + 22); g.lineTo(X + 62, Y + 28); g.stroke();
  if (state.tower) {
    g.fillStyle = "#fff";
    g.font = "900 15px Trebuchet MS, sans-serif";
    g.textAlign = "center";
    g.fillText("🏰 " + Math.max(0, state.tower.hp), X + 38, Y + TILE - 2);
    g.textAlign = "left";
  }
}

function pill(g, X, Y, text, bg, fg = "#ffffff") {
  g.font = "900 13px Trebuchet MS, sans-serif";
  const w = g.measureText(text).width + 12;
  g.fillStyle = bg;
  roundRect(g, X + 38 - w / 2, Y, w, 19, 8); g.fill();
  g.fillStyle = fg; g.textAlign = "center";
  g.fillText(text, X + 38, Y + 14);
  g.textAlign = "left";
}
function drawYarnBomb(g, X, Y, t) {
  const pulse = 1 + Math.sin(t / 200) * 0.06;
  g.save(); g.translate(X + 38, Y + 34); g.scale(pulse, pulse); g.translate(-38, -34);
  g.fillStyle = "#ff5c8a";
  g.beginPath(); g.arc(38, 34, 20, 0, 7); g.fill();
  g.strokeStyle = "#b13e53"; g.lineWidth = 3;
  for (const r of [14, 8]) { g.beginPath(); g.arc(38, 34, r, 0.4, 5.4); g.stroke(); }
  g.beginPath(); g.moveTo(20, 22); g.quadraticCurveTo(38, 42, 57, 24); g.stroke();
  g.strokeStyle = "#ffd166"; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(38, 14); g.quadraticCurveTo(44, 5, 52, 7); g.stroke();
  g.font = "18px sans-serif"; g.fillText("💥", 47, 15);
  g.restore();
}
function drawCatnip(g, X, Y) {
  g.fillStyle = "rgba(30,110,60,0.55)";
  roundRect(g, X + 5, Y + 6, TILE - 10, TILE - 28, 14); g.fill();
  for (let i = 0; i < 6; i++) {
    const lx = X + 16 + (i % 3) * 22, ly = Y + 20 + Math.floor(i / 3) * 18;
    g.fillStyle = i % 2 ? "#38b764" : "#a7f070";
    g.beginPath(); g.ellipse(lx, ly, 11, 6, (i - 2) * 0.5, 0, 7); g.fill();
  }
  g.font = "19px sans-serif"; g.fillText("🌿", X + 29, Y + 28);
}
function drawLantern(g, X, Y, t) {
  const glow = g.createRadialGradient(X + 38, Y + 28, 4, X + 38, Y + 28, 52);
  glow.addColorStop(0, "rgba(255,205,117,0.55)");
  glow.addColorStop(1, "rgba(255,205,117,0)");
  g.fillStyle = glow;
  g.beginPath(); g.arc(X + 38, Y + 28, 52, 0, 7); g.fill();
  g.fillStyle = "#3a2a4a"; g.fillRect(X + 35, Y + 32, 6, 32);
  g.fillStyle = "#ffd166";
  roundRect(g, X + 24, Y + 10, 28, 26, 7); g.fill();
  g.strokeStyle = "#7c4f24"; g.lineWidth = 3;
  roundRect(g, X + 24, Y + 10, 28, 26, 7); g.stroke();
  g.fillStyle = "#fff3d6";
  g.beginPath(); g.arc(X + 38, Y + 23, 7 + Math.sin(t / 300) * 1.2, 0, 7); g.fill();
}

function drawOverlays(g, state, t) {
  const pulse = 0.72 + Math.sin(t / 220) * 0.18;
  // boss blast telegraph: red striped zone
  for (const z of state.telegraph || []) {
    g.fillStyle = "rgba(255,0,60,0.34)";
    g.fillRect(px(z.x) + 2, py(z.y) + 2, TILE - 4, TILE - 4);
    g.strokeStyle = "#ff004d"; g.lineWidth = 3;
    g.strokeRect(px(z.x) + 3, py(z.y) + 3, TILE - 6, TILE - 6);
    g.save();
    g.beginPath(); g.rect(px(z.x) + 2, py(z.y) + 2, TILE - 4, TILE - 4); g.clip();
    g.strokeStyle = "rgba(255,0,77,0.65)"; g.lineWidth = 5;
    for (let i = -2; i < 5; i++) {
      g.beginPath();
      g.moveTo(px(z.x) + i * 24, py(z.y) + TILE);
      g.lineTo(px(z.x) + i * 24 + TILE, py(z.y));
      g.stroke();
    }
    g.restore();
    g.font = "26px sans-serif";
    g.fillText("⚠️", px(z.x) + 24, py(z.y) + 46);
  }
  // blue move tiles: translucent so the garden still reads underneath
  for (const tile of state.moveTiles || []) {
    g.fillStyle = `rgba(65,166,246,${0.42 * pulse + 0.18})`;
    roundRect(g, px(tile.x) + 5, py(tile.y) + 5, TILE - 10, TILE - 10, 10); g.fill();
    g.strokeStyle = "rgba(191,230,255,0.95)"; g.lineWidth = 2.5;
    roundRect(g, px(tile.x) + 5, py(tile.y) + 5, TILE - 10, TILE - 10, 10); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.beginPath(); g.arc(px(tile.x) + 38, py(tile.y) + 38, 5.5, 0, 7); g.fill();
  }
  // red attack tiles (on enemy units) / purple ability / green heal
  for (const tile of state.targetTiles || []) {
    const colors = { attack: ["rgba(255,0,77,0.42)", "#ff5c8a"], ability: ["rgba(181,80,224,0.45)", "#e0aaff"], heal: ["rgba(56,183,100,0.5)", "#a7f070"] };
    const [fill, line] = colors[tile.mode] || colors.attack;
    g.fillStyle = fill;
    roundRect(g, px(tile.x) + 3, py(tile.y) + 3, TILE - 6, TILE - 6, 10); g.fill();
    g.strokeStyle = line; g.lineWidth = 4;
    roundRect(g, px(tile.x) + 3, py(tile.y) + 3, TILE - 6, TILE - 6, 10); g.stroke();
    // corner brackets, tactics-style
    g.strokeStyle = "#ffffff"; g.lineWidth = 4;
    const X = px(tile.x), Y = py(tile.y), L = 15;
    for (const [cx, cy, dx, dy] of [[X + 5, Y + 5, 1, 1], [X + TILE - 5, Y + 5, -1, 1], [X + 5, Y + TILE - 5, 1, -1], [X + TILE - 5, Y + TILE - 5, -1, -1]]) {
      g.beginPath();
      g.moveTo(cx + dx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * L);
      g.stroke();
    }
  }
  // selected unit ring + keyboard cursor
  if (state.selected && state.selected.hp > 0) {
    const u = state.selected;
    g.strokeStyle = "#ffcd75"; g.lineWidth = 5;
    g.beginPath();
    g.ellipse(px(u.x) + 38, py(u.y) + 62, 30 + Math.sin(t / 180) * 3, 11, 0, 0, 7);
    g.stroke();
  }
  if (state.cursor) {
    g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 3;
    g.setLineDash([8, 6]);
    g.strokeRect(px(state.cursor.x) + 5, py(state.cursor.y) + 5, TILE - 10, TILE - 10);
    g.setLineDash([]);
  }
}

function drawCat(g, u, X, Y, t, active) {
  const bob = active ? Math.sin(t / 240 + u.x) * 2.5 : 0;
  const cy = Y + 40 + bob;
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.beginPath(); g.ellipse(X + 38, Y + 68, 26, 7, 0, 0, 7); g.fill();
  // tail
  g.strokeStyle = u.stripe; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath();
  g.moveTo(X + 58, cy + 16);
  g.quadraticCurveTo(X + 74, cy + 8, X + 70, cy - 12 + Math.sin(t / 300 + u.y) * 4);
  g.stroke();
  // body
  g.fillStyle = u.fur;
  g.beginPath(); g.ellipse(X + 38, cy + 14, 23, 18, 0, 0, 7); g.fill();
  g.strokeStyle = u.stripe; g.lineWidth = 3;
  for (const off of [-10, 0, 10]) {
    g.beginPath(); g.moveTo(X + 38 + off, cy + 2); g.lineTo(X + 38 + off, cy + 12); g.stroke();
  }
  // paws
  g.fillStyle = "#ffffff";
  g.beginPath(); g.ellipse(X + 26, cy + 29, 8, 5, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(X + 50, cy + 29, 8, 5, 0, 0, 7); g.fill();
  // head + ears
  for (const s of [-1, 1]) {
    g.fillStyle = u.fur;
    g.beginPath();
    g.moveTo(X + 38 + s * 20, cy - 22);
    g.lineTo(X + 38 + s * 24, cy - 40);
    g.lineTo(X + 38 + s * 5, cy - 30);
    g.closePath(); g.fill();
    g.fillStyle = "#ffafcc";
    g.beginPath();
    g.moveTo(X + 38 + s * 17, cy - 25);
    g.lineTo(X + 38 + s * 20, cy - 35);
    g.lineTo(X + 38 + s * 9, cy - 29);
    g.closePath(); g.fill();
  }
  g.fillStyle = u.fur;
  g.beginPath(); g.arc(X + 38, cy - 14, 21, 0, 7); g.fill();
  g.strokeStyle = u.stripe; g.lineWidth = 3;
  for (const off of [-8, 0, 8]) {
    g.beginPath(); g.moveTo(X + 38 + off, cy - 33); g.lineTo(X + 38 + off, cy - 26); g.stroke();
  }
  // face
  g.fillStyle = "#22223b";
  g.beginPath(); g.arc(X + 30, cy - 15, 3.2, 0, 7); g.fill();
  g.beginPath(); g.arc(X + 46, cy - 15, 3.2, 0, 7); g.fill();
  g.fillStyle = "#ef476f";
  g.beginPath();
  g.moveTo(X + 35, cy - 9); g.lineTo(X + 41, cy - 9); g.lineTo(X + 38, cy - 5);
  g.closePath(); g.fill();
  g.strokeStyle = "#22223b"; g.lineWidth = 2;
  g.beginPath(); g.arc(X + 38, cy - 4, 5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.strokeStyle = "rgba(34,34,59,0.55)"; g.lineWidth = 1.6;
  for (const s of [-1, 1]) for (const dy of [-8, -4]) {
    g.beginPath();
    g.moveTo(X + 38 + s * 12, cy + dy);
    g.lineTo(X + 38 + s * 24, cy + dy - 2);
    g.stroke();
  }
  // role scarf
  g.fillStyle = u.scarf;
  roundRect(g, X + 20, cy + 2, 36, 9, 4); g.fill();
  g.beginPath();
  g.moveTo(X + 50, cy + 9); g.lineTo(X + 60, cy + 9); g.lineTo(X + 55, cy + 22);
  g.closePath(); g.fill();
  // role badge
  const badge = { mochi: "⭐", kiko: "🧶", suki: "💚", tama: "🛡" }[u.id];
  if (badge) { g.font = "19px sans-serif"; g.fillText(badge, X + 52, Y + 22); }
}

function drawFoe(g, u, X, Y, t) {
  const big = u.kind === "boss" ? 1.28 : u.kind === "elite" ? 1.12 : 1;
  g.save();
  g.translate(X + 38, Y + 44);
  g.scale(big, big);
  g.translate(-38, -44);
  g.fillStyle = "rgba(0,0,0,0.28)";
  g.beginPath(); g.ellipse(38, 68, 27, 7, 0, 0, 7); g.fill();

  if (u.kind === "mouse") {
    g.strokeStyle = "#ffafcc"; g.lineWidth = 4; g.lineCap = "round";
    g.beginPath(); g.moveTo(60, 56); g.quadraticCurveTo(76, 50, 72, 34); g.stroke();
    g.fillStyle = "#9aa3b2";
    g.beginPath(); g.ellipse(38, 50, 24, 17, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(24, 38, 13, 0, 7); g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = "#9aa3b2";
      g.beginPath(); g.arc(24 + s * 10, 27, 8, 0, 7); g.fill();
      g.fillStyle = "#ffafcc";
      g.beginPath(); g.arc(24 + s * 10, 27, 4.5, 0, 7); g.fill();
    }
    g.fillStyle = "#ff004d";
    g.beginPath(); g.arc(19, 38, 3.4, 0, 7); g.fill();
    g.fillStyle = "#ffd166";
    g.fillRect(52, 30, 4, 12);
    g.beginPath(); g.arc(54, 27, 7, 0, 7); g.strokeStyle = "#ffd166"; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = "#566c86";
    g.beginPath(); g.arc(28, 66, 6, 0, 7); g.fill();
    g.beginPath(); g.arc(50, 66, 6, 0, 7); g.fill();
  } else if (u.kind === "owl") {
    const flap = Math.sin(t / 220 + u.x) * 6;
    g.fillStyle = "#6a4c93";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(38 + s * 27, 42 - flap * s * 0.4, 17, 9, s * 0.6, 0, 7); g.fill();
    }
    g.fillStyle = "#8e6cc8";
    g.beginPath(); g.ellipse(38, 46, 23, 25, 0, 0, 7); g.fill();
    g.fillStyle = "#d9c8ff";
    g.beginPath(); g.ellipse(38, 54, 14, 15, 0, 0, 7); g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = "#6a4c93";
      g.beginPath(); g.moveTo(38 + s * 18, 26); g.lineTo(38 + s * 24, 10); g.lineTo(38 + s * 6, 20); g.closePath(); g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(38 + s * 10, 34, 9.5, 0, 7); g.fill();
      g.fillStyle = "#ff004d";
      g.beginPath(); g.arc(38 + s * 10, 34, 4.6, 0, 7); g.fill();
      g.fillStyle = "#fff";
      g.beginPath(); g.arc(38 + s * 10 - 1.5, 32, 1.6, 0, 7); g.fill();
    }
    g.fillStyle = "#ff9f1c";
    g.beginPath(); g.moveTo(33, 43); g.lineTo(43, 43); g.lineTo(38, 50); g.closePath(); g.fill();
    g.font = "17px sans-serif"; g.fillText("🎯", 54, 20);
  } else if (u.kind === "turret") {
    g.fillStyle = "#2b2d42";
    roundRect(g, 14, 52, 48, 16, 5); g.fill();
    g.fillStyle = "#571c2b";
    g.beginPath(); g.arc(38, 46, 24, Math.PI, 0); g.fill();
    g.strokeStyle = "#ff8fa3"; g.lineWidth = 3.5;
    g.beginPath(); g.arc(38, 46, 24, Math.PI, 0); g.stroke();
    g.fillStyle = "#141b3d";
    roundRect(g, 22, 30, 32, 18, 7); g.fill();
    const pulse = 6 + Math.sin(t / 180) * 1.6;
    g.fillStyle = "#ff004d";
    g.beginPath(); g.arc(38, 39, pulse, 0, 7); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(36, 37, 2, 0, 7); g.fill();
    g.strokeStyle = "#8b9bb4"; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath(); g.moveTo(18, 62); g.lineTo(10, 72); g.stroke();
    g.beginPath(); g.moveTo(58, 62); g.lineTo(66, 72); g.stroke();
    g.font = "17px sans-serif"; g.fillText("🎯", 54, 22);
  } else if (u.kind === "zap") {
    const hover = Math.sin(t / 260 + u.x * 2) * 3;
    g.fillStyle = "#5f4bb6";
    g.beginPath(); g.ellipse(38, 40 + hover, 26, 13, 0, 0, 7); g.fill();
    g.fillStyle = "#9d8cff";
    g.beginPath(); g.arc(38, 32 + hover, 13, Math.PI, 0); g.fill();
    g.fillStyle = "#ff004d";
    g.beginPath(); g.arc(38, 40 + hover, 6, 0, 7); g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(36, 38 + hover, 2, 0, 7); g.fill();
    g.fillStyle = "#ffd166";
    g.font = "20px sans-serif";
    g.fillText("⚡", 52, 30 + hover);
    g.strokeStyle = "rgba(157,140,255,0.7)"; g.lineWidth = 3;
    g.beginPath(); g.ellipse(38, 62, 18, 5, 0, 0, 7); g.stroke();
  } else {
    // robo-vac family: round body, angry eye, brush arms; boss wears a crown
    const body = u.kind === "boss" ? "#3a0d2e" : u.kind === "elite" ? "#571c2b" : "#333c57";
    const trim = u.kind === "boss" ? "#ffd166" : u.kind === "elite" ? "#ff8fa3" : "#8b9bb4";
    g.fillStyle = body;
    g.beginPath(); g.ellipse(38, 48, 29, 21, 0, 0, 7); g.fill();
    g.strokeStyle = trim; g.lineWidth = 4;
    g.beginPath(); g.ellipse(38, 48, 29, 21, 0, 0, 7); g.stroke();
    g.fillStyle = "#141b3d";
    g.beginPath(); g.ellipse(38, 38, 19, 12, 0, 0, 7); g.fill();
    g.fillStyle = "#ff004d";
    g.beginPath(); g.arc(31, 38, 4.6, 0, 7); g.fill();
    g.beginPath(); g.arc(45, 38, 4.6, 0, 7); g.fill();
    g.strokeStyle = "#ff004d"; g.lineWidth = 3.5; g.lineCap = "round";
    g.beginPath(); g.moveTo(24, 29); g.lineTo(35, 34); g.stroke();
    g.beginPath(); g.moveTo(52, 29); g.lineTo(41, 34); g.stroke();
    g.fillStyle = trim;
    for (let i = 0; i < 5; i++) g.fillRect(20 + i * 9, 58, 5, 8);
    g.strokeStyle = trim; g.lineWidth = 5;
    g.beginPath(); g.moveTo(10, 48); g.lineTo(2, 58); g.stroke();
    g.beginPath(); g.moveTo(66, 48); g.lineTo(74, 58); g.stroke();
    if (u.kind === "boss") {
      g.font = "30px sans-serif";
      g.fillText("👑", 22, 20);
    } else if (u.kind === "elite") {
      g.font = "19px sans-serif";
      g.fillText("🔥", 54, 24);
    }
  }
  g.restore();
}

function drawUnitChrome(g, state, u, X, Y) {
  // name plate
  g.font = "900 14px Trebuchet MS, sans-serif";
  g.textAlign = "center";
  const label = u.side === "cat" ? u.name : u.name.replace("Wind-up ", "").replace("Turbo-Vac ", "").replace("Laser ", "").replace(" Drone", "");
  const w = g.measureText(label).width + 12;
  g.fillStyle = u.side === "cat" ? "rgba(20,90,50,0.92)" : "rgba(120,25,40,0.92)";
  roundRect(g, X + 38 - w / 2, Y + 1, w, 17, 6); g.fill();
  g.fillStyle = "#ffffff";
  g.fillText(label, X + 38, Y + 14);
  g.textAlign = "left";
  // HP bar
  const bw = 58, bx = X + 38 - bw / 2, by = Y + TILE - 13;
  g.fillStyle = "rgba(0,0,0,0.65)";
  roundRect(g, bx - 2, by - 2, bw + 4, 13, 5); g.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  g.fillStyle = frac > 0.5 ? "#38b764" : frac > 0.25 ? "#ffcd75" : "#ff004d";
  if (frac > 0) { roundRect(g, bx, by, bw * frac, 9, 4); g.fill(); }
  g.fillStyle = "#ffffff";
  g.font = "900 11px Trebuchet MS, sans-serif";
  g.textAlign = "center";
  g.fillText(u.hp + "/" + u.maxHp, X + 38, by + 9);
  g.textAlign = "left";
  // status + cover + shield icons
  let icons = "";
  if (u.stun > 0) icons += "💫";
  if (u.slow > 0) icons += "🐌";
  if (u.shield > 0) icons += "🛡" + u.shield;
  if (coverAt(state, u.x, u.y) > 0) icons += "🌿";
  if (u.burn > 0) pill(g, X, Y + 40, "🔥 BURN -4", "rgba(200,80,0,0.95)");
  if (u.marked > 0) pill(g, X, Y + 40, "🎯 MARKED +4", "rgba(177,30,60,0.95)");
  if (icons) {
    g.font = "900 15px Trebuchet MS, sans-serif";
    g.fillStyle = "rgba(10,14,40,0.85)";
    const iw = g.measureText(icons).width + 10;
    roundRect(g, X + 2, Y + 20, iw, 20, 6); g.fill();
    g.fillStyle = "#ffcd75";
    g.fillText(icons, X + 7, Y + 35);
  }
  if (u.side === "cat" && u.moved && u.acted && state.phase === "player") {
    g.fillStyle = "rgba(20,27,61,0.45)";
    roundRect(g, X + 3, Y + 3, TILE - 6, TILE - 6, 10); g.fill();
    g.font = "24px sans-serif";
    g.fillText("💤", X + 26, Y + 46);
  }
}

export function drawBoard(g, state, t) {
  g.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  drawTerrain(g, state, t);
  if (state.night) {
    g.fillStyle = "rgba(255,243,214,0.25)";
    g.beginPath(); g.arc(716, 40, 34, 0, 7); g.fill();
    g.fillStyle = "#fff3d6";
    g.beginPath(); g.arc(716, 40, 24, 0, 7); g.fill();
    g.fillStyle = "#35487c";
    g.beginPath(); g.arc(728, 32, 20, 0, 7); g.fill();
    g.font = "900 17px Trebuchet MS, sans-serif";
    g.fillStyle = "#fff3d6";
    g.fillText("🌙 MOONLIT ROOFTOPS", 12, 26);
  }
  drawOverlays(g, state, t);
  for (const tur of state.units.filter((u) => u.kind === "turret" && u.hp > 0)) {
    const cats = state.units.filter((u) => u.side === "cat" && u.hp > 0);
    if (!cats.length) break;
    const target = [...cats].sort((a, b) =>
      (Math.abs(a.x - tur.x) + Math.abs(a.y - tur.y)) -
      (Math.abs(b.x - tur.x) + Math.abs(b.y - tur.y)))[0];
    g.strokeStyle = "rgba(255,0,77,0.75)"; g.lineWidth = 2.5;
    g.setLineDash([7, 6]);
    g.beginPath();
    g.moveTo(px(tur.x) + 38, py(tur.y) + 39);
    g.lineTo(px(target.x) + 38, py(target.y) + 40);
    g.stroke(); g.setLineDash([]);
    g.strokeStyle = "#ff004d"; g.lineWidth = 3;
    g.beginPath(); g.arc(px(target.x) + 38, py(target.y) + 40, 17, 0, 7); g.stroke();
  }
  if ((state.chain || 0) >= 2) {
    g.font = "900 24px Trebuchet MS, sans-serif";
    const label = "🔥 CHAIN x" + state.chain + "  +" + Math.min(4, state.chain) + " DMG";
    const w = g.measureText(label).width + 28;
    g.fillStyle = "rgba(160,60,0,0.92)";
    roundRect(g, 380 - w / 2, 8, w, 38, 14); g.fill();
    g.strokeStyle = "#ffd166"; g.lineWidth = 3;
    roundRect(g, 380 - w / 2, 8, w, 38, 14); g.stroke();
    g.fillStyle = "#ffffff"; g.textAlign = "center";
    g.fillText(label, 380, 35);
    g.textAlign = "left";
  }
  const sorted = [...state.units].filter((u) => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const X = px(u.x) + (u.animX || 0), Y = py(u.y) + (u.animY || 0);
    if (u.flash > 0) {
      g.fillStyle = "rgba(255,255,255,0.55)";
      roundRect(g, X + 2, Y + 2, TILE - 4, TILE - 4, 12); g.fill();
    }
    if (u.side === "cat") drawCat(g, u, X, Y, t, state.phase === "player" && !u.acted);
    else drawFoe(g, u, X, Y, t);
    drawUnitChrome(g, state, u, X, Y);
  }
  // target brackets again OVER the units, so red attack tiles never hide
  for (const tile of state.targetTiles || []) {
    const line = { attack: "#ff004d", ability: "#e0aaff", heal: "#a7f070" }[tile.mode] || "#ff004d";
    const X = px(tile.x), Y = py(tile.y), L = 18;
    g.strokeStyle = line; g.lineWidth = 6; g.lineCap = "round";
    for (const [cx, cy, dx, dy] of [[X + 4, Y + 4, 1, 1], [X + TILE - 4, Y + 4, -1, 1], [X + 4, Y + TILE - 4, 1, -1], [X + TILE - 4, Y + TILE - 4, -1, -1]]) {
      g.beginPath();
      g.moveTo(cx + dx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * L);
      g.stroke();
    }
    g.font = "24px sans-serif";
    g.fillText(tile.mode === "heal" ? "💚" : tile.mode === "ability" ? "✨" : "🎯", X + TILE - 30, Y + 28);
  }
  // floating combat text
  for (const f of state.floaters) {
    const a = Math.max(0, 1 - f.age / f.life);
    g.globalAlpha = a;
    g.font = `900 ${f.size || 30}px Trebuchet MS, sans-serif`;
    g.textAlign = "center";
    g.lineWidth = 5;
    g.strokeStyle = "rgba(10,14,40,0.9)";
    const fy = py(f.y) + 34 - f.age * 0.028;
    g.strokeText(f.text, px(f.x) + 38, fy);
    g.fillStyle = f.color;
    g.fillText(f.text, px(f.x) + 38, fy);
    g.textAlign = "left";
    g.globalAlpha = 1;
  }
  // blast particles
  for (const p of state.particles) {
    g.globalAlpha = Math.max(0, 1 - p.age / p.life);
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(p.x + p.vx * p.age * 0.06, p.y + p.vy * p.age * 0.06 + p.age * p.age * 0.004, p.r, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  }
}
