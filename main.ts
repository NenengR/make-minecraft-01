#!/usr/bin/env -S node --no-warnings

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO = process.cwd();
const GAME_SRC = join(REPO, 'game');
const SCREEN_SRC = join(REPO, 'screenshots');
const OUT = process.env['MAKEFUN_OUTPUT_DIR'] ? process.env['MAKEFUN_OUTPUT_DIR'] : join(REPO, 'out');
const OUT_GAME = join(OUT, 'game');
const OUT_SCREENS = join(OUT, 'screenshots');

// Ensure output directories exist.
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });
if (!existsSync(OUT_GAME)) mkdirSync(OUT_GAME, { recursive: true });
if (!existsSync(OUT_SCREENS)) mkdirSync(OUT_SCREENS, { recursive: true });

// Copy game/ into /output/game/ (recursive, preserve structure).
cpSync(GAME_SRC, OUT_GAME, { recursive: true });

// Copy screenshots/ into /output/screenshots/ if present.
if (existsSync(SCREEN_SRC)) {
  cpSync(SCREEN_SRC, OUT_SCREENS, { recursive: true });
}

// Build dossier.json from /output (which now holds game/ and screenshots/).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierBytes = buildDossier(OUT, caps);
writeFileSync(join(OUT, 'dossier.json'), dossierBytes);

console.log('main.ts: wrote ' + join(OUT, 'dossier.json'));
console.log('main.ts: dossier ' + dossierBytes.length + ' bytes');
