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

// Test: precompiled Script vs string for a simple expression.
const simpleExpr = '2 + 2';
console.log('--- simple expr, precompiled ---');
try {
  const script = new Script(simpleExpr, { filename: 'simple.js' });
  const r = runInContext(script, ctx);
  console.log('[OK] precompiled simple:', r);
} catch (e) {
  console.log('[FAIL] precompiled simple:', e.message);
}

console.log('--- simple expr, string ---');
try {
  const r = runInContext(simpleExpr, ctx);
  console.log('[OK] string simple:', r);
} catch (e) {
  console.log('[FAIL] string simple:', e.message);
}

// Test: precompiled Script vs string for a function returning typeof Object.
const funcExpr = '(function () { return typeof Object; })()';
console.log('--- func expr, precompiled ---');
try {
  const script = new Script(funcExpr, { filename: 'func.js' });
  const r = runInContext(script, ctx);
  console.log('[OK] precompiled func:', r);
} catch (e) {
  console.log('[FAIL] precompiled func:', e.message);
}

console.log('--- func expr, string ---');
try {
  const r = runInContext(funcExpr, ctx);
  console.log('[OK] string func:', r);
} catch (e) {
  console.log('[FAIL] string func:', e.message);
}

// Test: precompiled vs string for a function body that references Object.
const funcBody = 'function f() { return typeof Object; } f()';
console.log('--- func body, precompiled ---');
try {
  const script = new Script(funcBody, { filename: 'fb.js' });
  const r = runInContext(script, ctx);
  console.log('[OK] precompiled funcBody:', r);
} catch (e) {
  console.log('[FAIL] precompiled funcBody:', e.message);
}

console.log('--- func body, string ---');
try {
  const r = runInContext(funcBody, ctx);
  console.log('[OK] string funcBody:', r);
} catch (e) {
  console.log('[FAIL] string funcBody:', e.message);
}

// Check: Script constructor with different options.
console.log('--- Script options ---');
for (const opts of [
  { filename: 'f1.js' },
  { filename: 'f2.js', lineOffset: 0 },
  {},
]) {
  try {
    const script = new Script(funcExpr, opts);
    const r = runInContext(script, ctx);
    console.log(`[OK] opts ${JSON.stringify(opts)}:`, r);
  } catch (e) {
    console.log(`[FAIL] opts ${JSON.stringify(opts)}:`, e.message);
  }
}

// Check: is the issue present only when using `new Script`? Try with createScript.
console.log('--- createScript ---');
try {
  const script = createScript(funcExpr, { filename: 'cs.js' });
  const r = runInContext(script, ctx);
  console.log('[OK] createScript:', r);
} catch (e) {
  console.log('[FAIL] createScript:', e.message);
}
