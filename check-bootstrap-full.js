import { readFileSync } from 'fs';

const GAME = '/data/home/makefun/entry-make-minecraft-01/game';
const html = readFileSync(`${GAME}/index.html`, 'utf8');

// Extract all script blocks.
const blocks = [...html.matchAll(/<script[\s\S]*?>([\s\S]*?)<\/script>/gi)];
for (let i = 0; i < blocks.length; i++) {
  const content = blocks[i][1];
  console.log(`--- script block ${i} (len=${content.length}) ---`);
  console.log(content.slice(0, 300));
  console.log('...');
  console.log(content.slice(-100));
  console.log('');
}
