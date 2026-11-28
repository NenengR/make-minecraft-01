import { readFileSync } from 'fs';
import { createContext, runInContext } from 'vm';

const GAME = '/data/home/makefun/entry-make-minecraft-01/game';
const html = readFileSync(`${GAME}/index.html`, 'utf8');
const blocks = [...html.matchAll(/<script([\s\S]*)?>([\s\S]*?)<\/script>/gi)];
let bootstrap = '';
for (const m of blocks) {
  if (m[2].includes('bloomcraft') || m[2].includes('document.getElementById') ||
      m[2].includes('pointerlock') || m[2].includes('requestPointerLock')) {
    bootstrap = m[2];
  }
}
if (!bootstrap) bootstrap = blocks[blocks.length - 1][2];

// Show all lines with line numbers.
const lines = bootstrap.split('\n');
for (let i = 0; i < lines.length; i++) {
  console.log(`${i + 1}: ${JSON.stringify(lines[i])}`);
}
