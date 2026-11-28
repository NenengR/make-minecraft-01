#!/usr/bin/env -S node --no-warnings

import { execSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCREENSHOT_DIR = join(dirname(fileURLToPath(import.meta.url)), 'screenshots');

try {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
} catch {}

const take = (name, waitSec, width, height) => {
  const out = join(SCREENSHOT_DIR, name);
  const timeoutMs = String(Math.round((waitSec + 10) * 1000));
  const cmd = [
    'chromium',
    '--headless',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--virtual-time-budget=8000',
    '--screenshot=' + out,
    '--window-size=' + width + ',' + height,
    '--default-background-color=00000000',
    '--timeout=' + timeoutMs,
    'http://127.0.0.1:8181/index.html',
  ].join(' ');

  try {
    execSync(cmd, { stdio: 'pipe', timeout: (waitSec + 15) * 1000 });
    console.log('screenshot saved: ' + out + ' (' + statSync(out).size + ' bytes)');
  } catch (e) {
    console.error('FAILED ' + name + ': ' + (e.message || String(e)));
  }
};

// Layar judul
take('01-title.png', 35, 1280, 720);
// Dunia / gameplay
take('02-gameplay.png', 55, 1280, 720);
// Dunia dekat
take('03-world.png', 65, 1280, 720);
