import { readFileSync } from 'fs';
import { createContext, runInContext } from 'vm';

const GAME = '/data/home/makefun/entry-make-minecraft-01/game';

// Load THREE into module scope.
const THREE_SRC = readFileSync(`${GAME}/vendor/three.min.js`, 'utf8');
const threeCode = THREE_SRC.slice(THREE_SRC.match(/^\/\*\*[\s\S]*?\*\//)[0].length).replace(/^[\r\n]+/,'');

const saved = new Map();
const SHADOW_KEYS = [
  'Object','Array','Number','String','Boolean','Date','RegExp','Function','Symbol',
  'Map','Set','WeakMap','WeakSet',
  'Error','TypeError','RangeError','SyntaxError','ReferenceError','EvalError','URIError',
  'isNaN','isFinite',
  'decodeURI','decodeURIComponent','encodeURI','encodeURIComponent',
  'Infinity','NaN','undefined',
  'Math','JSON',
  'console',
  'setTimeout','clearTimeout','setInterval','clearInterval','queueMicrotask',
  'parseFloat','parseInt',
];
for (const k of SHADOW_KEYS) saved.set(k, globalThis[k]);
globalThis.globalThis = globalThis;
globalThis.self = globalThis;
globalThis.window = globalThis;
globalThis.document = globalThis;
globalThis.THREE = undefined;
globalThis.module = undefined;
globalThis.exports = undefined;
globalThis.define = undefined;
for (const k of SHADOW_KEYS) {
  if (k === 'Infinity' || k === 'NaN' || k === 'undefined') continue;
  globalThis[k] = globalThis[k];
}
try { eval(threeCode); } catch (e) {
  console.error('THREE eval failed:', e);
  process.exit(1);
}
const THREE = globalThis.THREE;
for (const k of SHADOW_KEYS) {
  if (k === 'Infinity' || k === 'NaN' || k === 'undefined') continue;
  globalThis[k] = saved.get(k);
}
for (const k of ['globalThis','self','window','document','THREE','module','exports','define']) {
  const orig = saved.get(k);
  if (orig !== undefined) try { globalThis[k] = orig; } catch (_) {}
}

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
}, { filename: 'global.js' });
ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.document = ctx;
// Some Node versions expose a non-configurable 'window' on the module
// global object.  If ours is writable, shadow it too so that textures.js
// (which references 'window') finds our atlas canvas.
if (Object.getOwnPropertyDescriptor(globalThis, 'window')?.writable) {
  globalThis.window._atlasCanvas = ctx._atlasCanvas;
}

// textures.js checks 'window._atlasCanvas' at load time.  Since our
// VM context's 'window' is 'ctx' itself, set it as ctx._atlasCanvas.
// Also expose it as window._atlasCanvas so code that references
// 'window._atlasCanvas' (esp. the global 'window') finds it.
ctx._atlasCanvas = ctx.window._atlasCanvas = globalThis._atlasCanvas = {
  getContext(type) {
    if (type === '2d') {
      return {
        imageSmoothingEnabled: true,
        fillStyle: '',
        fillRect() {},
        clearRect() {},
        createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData() {},
        getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
      };
    }
    return null;
  },
  width: 64,
  height: 64,
};

ctx.THREE = THREE;
ctx.THREE.WebGLRenderer = function (opts) {
  this.domElement = opts.canvas || null;
  this.shadowMap = { enabled: false, type: THREE.PCFSoftShadowMap };
  this.outputEncoding = undefined;
  this.setPixelRatio = function () {};
  this.setSize = function () {};
  this.setClearColor = function () {};
  this.render = function () {};
};

const files = ['src/config.js', 'src/random.js', 'src/textures.js'];
for (const f of files) {
  try {
    runInContext(readFileSync(`${GAME}/${f}`, 'utf8'), ctx);
    console.log(`${f} loaded OK`);
  } catch (e) {
    console.error(`${f} FAILED:`, e.message);
  }
}

console.log('BC.textures.atlasCanvas:', !!ctx.BC?.textures?.atlasCanvas);
console.log('ctx._atlasCanvas:', !!ctx._atlasCanvas);

// Try to call BC.textures.build() if it exists.
if (typeof ctx.BC?.textures?.build === 'function') {
  try {
    ctx.BC.textures.build();
    console.log('BC.textures.build() OK');
  } catch (e) {
    console.error('BC.textures.build() FAILED:', e.message);
    console.error('stack line1:', e.stack && e.stack.split('\n')[1]);
  }
}

console.log('done');
