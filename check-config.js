import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');

// Minimal context: just enough so the file can run.
const ctx = createContext({
  console,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  parseFloat, parseInt,
  // Seed built-ins as own props so typeof works inside.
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

console.log('typeof ctx.Object:', typeof ctx.Object);
console.log('ctx.Object === Object:', ctx.Object === Object);
console.log('ctx.globalThis === ctx:', ctx.globalThis === ctx);

// Run just the first 200 chars of config.js to see where the first eval error hits.
try {
  const r = runInContext(src.slice(0,300), ctx);
  console.log('partial eval OK:', r);
} catch (e) {
  console.error('partial eval FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
}

// Now full file.
try {
  runInContext(new Script(src, { filename: 'config.js' }), ctx);
  console.log('full eval OK');
  console.log('BC present:', !!ctx.BC);
  console.log('BC.config keys:', ctx.BC && Object.keys(ctx.BC.config || {}));
} catch (e) {
  console.error('full eval FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
}
