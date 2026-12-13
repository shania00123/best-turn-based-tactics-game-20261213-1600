// EMBERLINE hand-in program.
//
// The grader runs this file with Node 22 and expects the playable game
// under game/, the screenshots under screenshots/, and a dossier.json
// describing them, built by the vendored make.fun game library.
// Everything here is Node's standard library; the game itself is
// static and makes no network request.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
}

// Intake caps the dossier builder enforces for this competition.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log('EMBERLINE ready: game, screenshots and dossier in', outputDir);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error('EMBERLINE dossier refused:', reason);
  process.exitCode = 1;
}
