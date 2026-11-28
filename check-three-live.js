import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext, Script } from 'vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const GAME = join(__dirname, 'game');
const src = readFileSync(join(GAME, 'vendor/three.min.js'), 'utf8');
const code = src.slice(src.match(/^\/\*\*[\s\S]*?\*\//)[0].length).replace(/^[\r\n]+/,'');

const ctx = createContext({ console }, { filename: 'g.js' });
const B = {
  Object, Array, Number, String, Boolean, Date, RegExp, Function, Symbol,
  Map, Set, WeakMap, WeakSet,
  Error, TypeError, RangeError, SyntaxError, ReferenceError, EvalError, URIError,
  isNaN, isFinite,
  decodeURI, decodeURIComponent, encodeURI, encodeURIComponent,
  Infinity, NaN, undefined,
  Math, JSON,
};
for (const k of Object.keys(B)) ctx[k] = B[k];
ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.document = ctx;

console.log('ctx.Object === Object:', ctx.Object === Object);
console.log('ctx.globalThis === ctx:', ctx.globalThis === ctx);

// Run the bundle but capture the direct exception object for inspection.
try {
  runInContext(new Script(code, { filename: 'three.min.js' }), ctx);
  console.log('OK');
} catch (e) {
  console.error('FAIL:', e.message, e.constructor.name, e.stack.split('\n')[1]);
  // Show the raw toString of the thrown value.
  console.error('toString:', String(e));
}

// Most reliable smoke: evaluate a tiny expression that uses Object, globalThis
// and exports — reproduces the exact VM path the bundle takes.
try {
  const smoke = runInContext('"object" == typeof exports && "undefined" != typeof module ? "node" : "browser"', ctx);
  console.log('smoke exports/module check:', smoke);
} catch (e) {
  console.error('smoke FAIL:', e.message);
}
