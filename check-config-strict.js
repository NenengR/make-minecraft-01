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
  { name: 'no strict, no window', body: '(function () { return typeof Object; })()' },
  { name: 'strict, no window', body: '(function () { "use strict"; return typeof Object; })()' },
  { name: 'no strict, with window', body: '(function () { window.BC = window.BC || {}; return typeof Object; })()' },
  { name: 'strict, with window', body: '(function () { "use strict"; window.BC = window.BC || {}; return typeof Object; })()' },
  { name: 'strict, window, then Object after', body: '(function () { "use strict"; window.BC = window.BC || {}; var O = Object; return typeof O; })()' },
];

for (const t of tests) {
  try {
    const script = new Script(t.body, { filename: 'test.js' });
    const r = runInContext(script, ctx);
    console.log(`[OK] ${t.name}:`, r);
  } catch (e) {
    console.log(`[FAIL] ${t.name}:`, e.message);
  }
}
