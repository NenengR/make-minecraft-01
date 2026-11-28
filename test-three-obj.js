import { readFileSync } from 'fs';
import { runInContext, Script } from 'vm';

const THREE_SRC = readFileSync('/data/home/makefun/entry-make-minecraft-01/game/vendor/three.min.js', 'utf8');
const code = THREE_SRC.slice(THREE_SRC.match(/^\/\*\*[\s\S]*?\*\//)[0].length).replace(/^[\r\n]+/,'');

// Minimal global context just with Object + globalThis + console.
const ctx = runInContext('({})', { filename: 'root.js' });
ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.document = ctx;
ctx.Object = Object;
ctx.console = console;
ctx.setTimeout = setTimeout;
ctx.clearTimeout = clearTimeout;
ctx.setInterval = setInterval;
ctx.clearInterval = clearInterval;
ctx.queueMicrotask = queueMicrotask;
ctx.parseFloat = parseFloat;
ctx.parseInt = parseInt;
ctx.isNaN = isNaN;
ctx.isFinite = isFinite;
ctx.decodeURI = decodeURI;
ctx.decodeURIComponent = decodeURIComponent;
ctx.encodeURI = encodeURI;
ctx.encodeURIComponent = encodeURIComponent;
ctx.Infinity = Infinity;
ctx.NaN = NaN;
ctx.undefined = undefined;
ctx.Math = Math;
ctx.JSON = JSON;

// Copy Array, Function, Date, etc., one by one so they're own props.
for (const k of ['Array','Number','String','Boolean','Date','RegExp','Function','Symbol','Map','Set','WeakMap','WeakSet','Error','TypeError','RangeError','SyntaxError','ReferenceError','EvalError','URIError']) {
  ctx[k] = eval(k);
}

console.log('ctx.Object === Object:', ctx.Object === Object);
console.log('ctx.globalThis === ctx:', ctx.globalThis === ctx);

// Very small expression reproducing the bundle's first 3 clauses.
try {
  const r = runInContext('"object" == typeof exports && "undefined" != typeof module ? "cjs" : "browser"', ctx);
  console.log('smoke:', r);
} catch (e) {
  console.error('smoke FAIL:', e.message);
}

// Now the bundle.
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
