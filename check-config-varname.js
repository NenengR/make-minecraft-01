import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');

// Context with only a minimal set including a renamed Object-like variable.
const ctx = createContext({
  console,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  parseFloat, parseInt,
  // Provide a renamed global so we can see whether the failure is about the
  // name 'Object' or about the value.
  MyOb: Object,
  Array, Number, String, Boolean, Date, RegExp, Function, Symbol,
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

console.log('ctx has MyOb:', typeof ctx.MyOb);

// Try the real config.js.
try {
  const script = new Script(src, { filename: 'config.js' });
  runInContext(script, ctx);
  console.log('real config OK');
} catch (e) {
  console.error('real config FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
}

// Try a synthetic file that references 'Object' but not via the global.
const synthetic = `(function () { 'use strict'; var O = Object; return typeof O; })()`;
try {
  const script = new Script(synthetic, { filename: 'synth.js' });
  const r = runInContext(script, ctx);
  console.log('synthetic (var O = Object) OK, result:', r);
} catch (e) {
  console.error('synthetic FAIL:', e.message);
}

// Does a plain expression referencing Object work?
try {
  const r = runInContext('"use strict"; typeof Object', ctx);
  console.log('plain typeof Object:', r);
} catch (e) {
  console.error('plain typeof Object FAIL:', e.message);
}
