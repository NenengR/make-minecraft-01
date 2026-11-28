import { createContext, runInContext, Script } from 'vm';
import { readFileSync } from 'fs';

const src = readFileSync('/data/home/makefun/entry-make-minecraft-01/game/vendor/three.min.js', 'utf8');
const ctx = createContext({
  Object, Array, Number, String, Boolean, Date, RegExp, Function, Symbol, Map, Set,
  Error, TypeError, RangeError, SyntaxError, ReferenceError,
  parseInt, parseFloat, isNaN, isFinite,
  decodeURI, decodeURIComponent, encodeURI, encodeURIComponent,
  Infinity, NaN, undefined, Math, JSON, console, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  globalThis: undefined, self: undefined, window: undefined, document: undefined,
  navigator: { userAgent: 'Node.js' },
}, { filename: 'global.js' });
ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.THREE = undefined;

try {
  runInContext(new Script(src, { filename: 'three.min.js' }), ctx);
  console.log('evaluated OK, THREE present:', !!ctx.THREE);
  console.log('Scene:', typeof ctx.THREE.Scene);
} catch (e) {
  console.error('THREW:', e.message);
  console.error('stack:', e.stack && e.stack.split('\n')[1]);
}
