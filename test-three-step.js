import { createContext, runInContext, Script } from 'vm';
import { readFileSync } from 'fs';

const THREE_SRC = readFileSync('/data/home/makefun/entry-make-minecraft-01/game/vendor/three.min.js', 'utf8');

// Only create the minimal shim set.
const ctx = createContext({
  console,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  parseFloat, parseInt,
}, { filename: 'g.js' });

// Stuff built-ins as own props now.
const B = {
  Object, Array, Number, String, Boolean, Date, RegExp, Function, Symbol,
  Map, Set, WeakMap, WeakSet,
  Error, TypeError, RangeError, SyntaxError, ReferenceError, EvalError, URIError,
  isNaN, isFinite,
  decodeURI, decodeURIComponent, encodeURI, encodeURIComponent,
  Infinity, NaN, undefined,
  Math, JSON,
};
for (const [k,v] of Object.entries(B)) ctx[k] = v;

ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.document = ctx;

console.log('ctx.Object === Object:', ctx.Object === Object);
console.log('ctx.globalThis === ctx:', ctx.globalThis === ctx);
console.log('ctx.self === ctx:', ctx.self === ctx);
console.log('ctx.window === ctx:', ctx.window === ctx);

// Quick test: evaluate a tiny script that references Object and globalThis.
try {
  runInContext('console.log(typeof Object, typeof globalThis, globalThis === this)', ctx);
} catch (e) {
  console.error('small eval FAIL:', e.message);
}

// Now the real bundle.
const code = THREE_SRC.slice(THREE_SRC.match(/^\/\*\*[\s\S]*?\*\//)[0].length).replace(/^[\r\n]+/,'');
console.log('code[0..80]:', JSON.stringify(code.slice(0,80)));

try {
  runInContext(new Script(code, { filename: 'three.min.js' }), ctx);
  console.log('BUNDLE OK');
  console.log('THREE present:', !!ctx.THREE);
  console.log('THREE.Scene:', typeof ctx.THREE.Scene);
  console.log('REVISION:', ctx.THREE.REVISION);
} catch (e) {
  console.error('BUNDLE FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
}
