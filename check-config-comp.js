import { readFileSync } from 'fs';
import { createContext, runInContext, Script } from 'vm';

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

const tests = [
  { name: 'typeof Object', body: 'typeof Object' },
  { name: 'function returns typeof Object', body: '(function () { return typeof Object; })()' },
  { name: 'function returns typeof Object (precompiled Script)', body: '(function () { return typeof Object; })()' },
  { name: 'eval of function body', body: 'function f() { return typeof Object; } f()' },
];

for (const t of tests) {
  try {
    if (t.name.includes('precompiled')) {
      const script = new Script(t.body, { filename: 'test.js' });
      const r = runInContext(script, ctx);
      console.log(`[OK] ${t.name}:`, r);
    } else {
      const r = runInContext(t.body, ctx);
      console.log(`[OK] ${t.name}:`, r);
    }
  } catch (e) {
    console.log(`[FAIL] ${t.name}:`, e.message);
  }
}

// What if we put the context's Object onto a variable first?
console.log('--- via temp var ---');
try {
  const r = runInContext('var O = Object; (function(){ return typeof O; })()', ctx);
  console.log('[OK] via temp var:', r);
} catch (e) {
  console.log('[FAIL] via temp var:', e.message);
}

// What if we eval the whole expression including function body?
console.log('--- eval whole ---');
try {
  const r = runInContext('(function(){ return typeof Object; })()', ctx);
  console.log('[OK] eval whole:', r);
} catch (e) {
  console.log('[FAIL] eval whole:', e.message);
}

// Check: is 'Object' in ctx's own property descriptors?
console.log('--- ctx.Object descriptor ---');
const desc = Object.getOwnPropertyDescriptor(ctx, 'Object');
console.log('descriptor:', JSON.stringify(desc));
console.log('has own Object:', Object.prototype.hasOwnProperty.call(ctx, 'Object'));

// What about 'this.Object' inside a function?
console.log('--- this.Object ---');
try {
  const r = runInContext('(function(){ return typeof this.Object; })()', ctx);
  console.log('[OK] this.Object:', r);
} catch (e) {
  console.log('[FAIL] this.Object:', e.message);
}
