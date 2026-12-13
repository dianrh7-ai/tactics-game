// main.ts — hands Mochi's Tactics Squad in: copies game/ and screenshots/
// from this repository into the output directory and writes dossier.json
// with the kit's buildDossier. Runs on Node 22, standard library only.

import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

// The caps this bounty grades with (kit.json + RULES.txt).
const CAPS = {
  text_max_bytes: 163840, // 160 KiB of source text in the dossier
  screenshots: { max: 4, max_bytes: 262144 }, // 4 shots, 256 KiB each
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

// Clear what a previous run left INSIDE the output directory. The
// directory itself is never removed, renamed or chmodded: in the
// grader it is a mount point we may write into but may not remove.
function clearOutput(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

// Copy a tree file by file so modes are exactly what the gate expects:
// directories 0755, files 0644, whatever the checkout had.
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  const entries = readdirSync(from).sort();
  for (const entry of entries) {
    const src = join(from, entry);
    const dst = join(to, entry);
    if (statSync(src).isDirectory()) {
      copyTree(src, dst);
    } else {
      copyFileSync(src, dst);
      chmodSync(dst, 0o644);
    }
  }
}

function main(): void {
  const gameDir = join(repoRoot, "game");
  const shotsDir = join(repoRoot, "screenshots");
  if (!existsSync(join(gameDir, "index.html"))) {
    throw new Error("game/index.html is missing — nothing to hand in");
  }
  if (!existsSync(shotsDir)) {
    throw new Error("screenshots/ is missing — nothing to hand in");
  }

  clearOutput(outputDir);
  copyTree(gameDir, join(outputDir, "game"));
  copyTree(shotsDir, join(outputDir, "screenshots"));

  const dossier = buildDossier(outputDir, CAPS);
  const dossierPath = join(outputDir, "dossier.json");
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);

  const shots = readdirSync(join(outputDir, "screenshots")).length;
  console.log(`Mochi's Tactics Squad handed in: game/ + ${shots} screenshots + dossier.json (${dossier.length} bytes) -> ${outputDir}`);
}

main();
