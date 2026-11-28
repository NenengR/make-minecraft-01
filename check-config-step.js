import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');
const lines = src.split('\n');

// Build the same context as check-game's.
const ctx = createContext({
  console,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  parseFloat, parseInt,
  Object, Array, Number, String, Boolean, Date, RegExp, Function, Symbol,
  Map, Set, WeakMap, WeakSet,
  Error, TypeError, RangeError, SyntaxError, ReferenceError, EvalError, URIError,
  isNaN, isFinite,
  decodeURI, decodeURIComponent, encodeURI, encodeURIComponent,
  Math, JSON,
  Infinity, NaN, undefined,
}, { filename: 'g.js' });
ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.document = ctx;

// Evaluate line by line up to 40 lines.
for (let i = 0; i < Math.min(lines.length, 40); i++) {
  const line = lines[i];
  const expr = line + '\n';
  try {
    const r = runInContext(expr, ctx);
    console.log(`line ${i + 1}: OK`, r !== undefined ? JSON.stringify(r) : '(void)');
  } catch (e) {
    console.log(`line ${i + 1}: FAIL`, e.message, '|', JSON.stringify(line));
    break;
  }
}

// Now try evaluating joined lines.
console.log('--- joined prefix ---');
for (const n of [1, 3, 5, 8, 10, 15, 20, 25, 30, 35]) {
  const prefix = lines.slice(0, n).join('\n') + '\n';
  try {
    runInContext(new Script(prefix, { filename: 'prefix.js' }), ctx);
    console.log(`joined ${n} lines: OK`);
  } catch (e) {
    console.log(`joined ${n} lines: FAIL`, e.message);
    console.log('  last line:', JSON.stringify(lines[n - 1].slice(-40)));
    break;
  }
}
