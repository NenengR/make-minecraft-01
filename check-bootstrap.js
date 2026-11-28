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

console.log('bootstrap length:', bootstrap.length);
console.log('first 400 chars:');
console.log(bootstrap.slice(0, 400));
console.log('');
console.log('chars 380-450:');
console.log(bootstrap.slice(380, 450));
