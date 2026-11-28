import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');

// Build the same context shape check-game uses for contexthoused file eval.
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

console.log('context prepared; typeof ctx.Object:', typeof ctx.Object);
console.log('ctx.Object === Object:', ctx.Object === Object);
console.log('ctx.globalThis === ctx:', ctx.globalThis === ctx);

// Evaluate a tiny expression that the file's first statement will exercise.
const smokeExpr = '"object" == typeof exports && "undefined" != typeof module';
try {
  const r = runInContext(smokeExpr, ctx);
  console.log('smoke (export/module test):', r);
} catch (e) {
  console.error('smoke FAIL:', e.message);
}

// Try eval-ing a mini IIFE that references Object, globalThis, exports, module.
const miniIface = `(function(){ return { o: typeof Object, g: globalThis === this, e: typeof exports, m: typeof module }; })()`;
try {
  const r = runInContext(miniIface, ctx);
  console.log('mini IIFE result:', JSON.stringify(r));
} catch (e) {
  console.error('mini IIFE FAIL:', e.message);
}

// Now the full config file as a Script (precompiled) evaluated inside ctx.
try {
  const script = new Script(src, { filename: 'config.js' });
  runInContext(script, ctx);
  console.log('full file eval OK');
  console.log('BC present:', !!ctx.BC);
  console.log('BC.config:', ctx.BC && ctx.BC.config);
} catch (e) {
  console.error('full file eval FAIL:', e.message);
  console.error('stack line1:', e.stack && e.stack.split('\n')[1]);
}
