import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');

// Print length and first 800 chars to confirm it's plain text we read.
console.log('src length:', src.length);
console.log('src[0..120]:', JSON.stringify(src.slice(0, 120)));

// Look for non-printable / hidden characters.
const bad = [];
for (let i = 0; i < src.length; i++) {
  const ch = src.charCodeAt(i);
  if (ch < 32 && ch !== 10 && ch !== 13 && ch !== 9) {
    bad.push({ i, ch, hex: ch.toString(16) });
  }
}
console.log('non-printable chars (excl whitespace):', bad.slice(0, 20));
console.log('total bad count:', bad.length);

// Also check for BOM.
console.log('starts with BOM:', src.charCodeAt(0) === 0xFEFF);

// Now eval as a Script inside a context created exactly like check-game's.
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

console.log('ctx prepared; typeof ctx.Object:', typeof ctx.Object);
console.log('ctx.Object === Object:', ctx.Object === Object);

try {
  runInContext(new Script(src, { filename: 'config.js' }), ctx);
  console.log('config eval OK');
  console.log('BC:', !!ctx.BC);
  console.log('BC.config:', ctx.BC && ctx.BC.config);
} catch (e) {
  console.log('config eval FAIL:', e.message);
  console.log('stack line1:', e.stack && e.stack.split('\n')[1]);
}
