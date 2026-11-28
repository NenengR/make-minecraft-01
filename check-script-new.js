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

// Check: does 'new Script' work when called in a context that has Object?
console.log('--- new Script called in module scope (has Object) ---');
const s1 = new Script('2 + 2', { filename: 's1.js' });
console.log('s1 created OK');
try {
  const r = runInContext(s1, ctx);
  console.log('[OK] run s1 (2+2):', r);
} catch (e) {
  console.log('[FAIL] run s1:', e.message);
}

// Now create a Script inside the context.
console.log('--- new Script called INSIDE context ---');
try {
  const s2 = runInContext('new Script("3 + 3", { filename: "s2.js" })', ctx);
  console.log('s2 created inside context, type:', typeof s2);
  const r = runInContext(s2, ctx);
  console.log('[OK] run s2 (3+3):', r);
} catch (e) {
  console.log('[FAIL] create/run s2 inside context:', e.message);
  console.log('stack line1:', e.stack && e.stack.split('\n')[1]);
}

// Check: is the issue that 'new Script' is a constructor that uses 'Object'?
// Try using vm.compileFunction instead.
console.log('--- compileFunction ---');
try {
  const f = runInContext('require("vm").compileFunction("4 + 4", {})', ctx);
  console.log('compileFunction returned:', typeof f);
} catch (e) {
  console.log('[FAIL] compileFunction:', e.message);
}
