import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

const gameDir = '/data/home/makefun/entry-make-minecraft-01/game';
const src = readFileSync(`${gameDir}/src/config.js`, 'utf8');

// Most faithful reproduction: same context shape and same eval path as check-game.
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

// Confirm the context works for a tiny comparable expression.
const tiny = 'typeof Object';
try {
  const r = runInContext(tiny, ctx);
  console.log('typeof Object inside:', r);
} catch (e) {
  console.error('tiny FAIL:', e.message);
}

// Now the real IIFE that config.js starts with, evaluated as a Script inside ctx.
const iife = `(function () { 'use strict'; window.BC = window.BC || {}; BC.config = { a: 1 }; return BC; })()`;
try {
  const script = new Script(iife, { filename: 'iife.js' });
  const r = runInContext(script, ctx);
  console.log('mini IIFE eval OK, result:', JSON.stringify(r));
  console.log('ctx.BC after mini IIFE:', ctx.BC);
} catch (e) {
  console.error('mini IIFE FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
}

// Now the real file.
console.log('--- real config.js ---');
try {
  const script = new Script(src, { filename: 'config.js' });
  runInContext(script, ctx);
  console.log('real config eval OK');
  console.log('BC:', !!ctx.BC);
  console.log('BC.config islandCount:', ctx.BC && ctx.BC.config && ctx.BC.config.world && ctx.BC.config.world.islandCount);
} catch (e) {
  console.error('real config FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
}

// For comparison, same expression in module context (what check-game does later).
console.log('--- module-context reproduction ---');
// Create a fresh new context to emulate what happens when check-game later
// re-evaluates the same file but maybe without the Object property.
const ctx2 = createContext({
  console,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  parseFloat, parseInt,
  // Only Object — Array not seeded to see if Array is required.
  Object,
}, { filename: 'g2.js' });
ctx2.globalThis = ctx2;
ctx2.self = ctx2;
ctx2.window = ctx2;
ctx2.document = ctx2;

try {
  const script = new Script(src, { filename: 'config.js' });
  runInContext(script, ctx2);
  console.log('ctx2 config OK');
} catch (e) {
  console.error('ctx2 config FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
}
