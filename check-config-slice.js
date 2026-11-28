import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');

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
  // globalThis/self/window/document intentionally absent; seed them manually
  // AFTER createContext so the bundle's browser path resolves.
}, { filename: 'g.js' });
// Make browser UMD path win.
ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.document = ctx;
// Also seed window as a self-ref (the game uses window.BC = window.BC || {}).
ctx.window = ctx;

// Evaluate progressively larger prefixes to find the failure point.
for (const len of [50, 100, 150, 200, 300, 400, 500, 600, 700, 800]) {
  const prefix = src.slice(0, len);
  try {
    runInContext(new Script(prefix, { filename: 'prefix.js' }), ctx);
    console.log(`prefix ${len} chars: OK`);
  } catch (e) {
    console.log(`prefix ${len} chars: FAIL`, e.message);
    console.log('  prefix text:', JSON.stringify(prefix.slice(-40)));
    break;
  }
}

// Now try the full file.
console.log('--- full file ---');
try {
  runInContext(new Script(src, { filename: 'config.js' }), ctx);
  console.log('full OK');
  console.log('BC:', !!ctx.BC);
} catch (e) {
  console.log('full FAIL:', e.message);
  console.log('stack line1:', e.stack && e.stack.split('\n')[1]);
}
