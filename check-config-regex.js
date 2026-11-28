import { readFileSync } from 'fs';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');

// Locate 'Object' token occurrences with enough context.
const re = /Object/g;
let m;
let count = 0;
while ((m = re.exec(src)) !== null) {
  count++;
  const start = Math.max(0, m.index - 30);
  const end = Math.min(src.length, m.index + 40);
  console.log(`Object @${m.index}: ...${JSON.stringify(src.slice(start, end))}...`);
}
console.log('total Object occurrences:', count);

// Also show first 600 chars with line numbers.
const lines = src.split('\n');
let shown = 0;
for (let i = 0; i < lines.length && shown < 600; i++) {
  const line = lines[i];
  shown += line.length + 1;
  console.log(`${i + 1}: ${JSON.stringify(line.slice(0, 120))}`);
  if (shown >= 600) break;
}
