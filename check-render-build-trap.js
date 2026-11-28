import { readFileSync } from 'fs';
import { createContext, runInContext } from 'vm';

const GAME = '/data/home/makefun/entry-make-minecraft-01/game';
const THREE_SRC = readFileSync(`${GAME}/vendor/three.min.js`, 'utf8');
const threeCode = THREE_SRC.slice(THREE_SRC.match(/^\/\*\*[\s\S]*?\*\//)[0].length).replace(/^[\r\n]+/,'');

// Eval THREE in module scope.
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

// Create context and load textures.js only.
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

ctx.HTMLElement = function () {};
ctx.HTMLDivElement = function () {};
ctx.HTMLCanvasElement = function () {
  this.getContext = function (type) {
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
  };
};
ctx.HTMLButtonElement = function () {};
ctx.HTMLHeadElement = function () {};
ctx.HTMLParagraphElement = function () {};
ctx.HTMLStyleElement = function () {};
ctx.HTMLLinkElement = function () {};

const elRegistry = new Map();
function makeEl(tag) {
  const e = {
    nodeType: 1, nodeName: tag.toUpperCase(), tagName: tag.toUpperCase(),
    style: {}, className: '', id: '', textContent: '', innerHTML: '',
    children: [], parentNode: null,
    set id(v) { elRegistry.set(v, e); this._id = v; },
    get id() { return this._id || ''; },
    appendChild(node) { e.children.push(node); node.parentNode = e; return node; },
    hasChildNodes() { return e.children.length > 0; },
    removeChild(node) { const i = e.children.indexOf(node); if (i >= 0) e.children.splice(i, 1); },
    contains(node) { return e.children.includes(node); },
    classList: {
      add(...c) { e.className = [e.className, ...c].filter(Boolean).join(' '); },
      remove(...c) {
        const cls = e.className.split(' ');
        for (const x of c) { const i = cls.indexOf(x); if (i >= 0) cls.splice(i, 1); }
        e.className = cls.join(' ');
      },
      contains(cls) { return e.className.split(' ').includes(cls); },
    },
    getContext() { return null; },
    addEventListener() {}, removeEventListener() {}, click() {}, blur() {},
    setAttribute() {}, getAttribute() { return null; },
    requestPointerLock() { return {}; },
    exitPointerLock() {},
    set innerHTML(html) {
      e._innerHTML = html;
      e.children = [];
      const tagRe = /<([a-zA-Z0-9]+)(?:[\s][^>]*?)?\bid\s*=\s*["']?([^"'>\s]+)["']?[^>]*?>([\s\S]*?)<\/\1>/gi;
      let m;
      while ((m = tagRe.exec(html)) !== null) {
        const child = makeEl(m[1]);
        child.id = m[2];
        e.appendChild(child);
      }
    },
    get innerHTML() { return e._innerHTML || ''; },
  };
  return e;
}
const getRoot = (() => {
  let r = null;
  return function () {
    if (!r) {
      r = makeEl('div');
      r.id = 'root';
    }
    return r;
  };
})();
const canvasEl = makeEl('canvas');
canvasEl.id = 'canvas';

ctx.document = {
  getElementById(id) {
    if (id === 'root') return getRoot();
    if (id === 'canvas') return canvasEl;
    return elRegistry.get(id) || null;
  },
  createElement(tag) { return makeEl(tag); },
  head: { appendChild() {} },
  body: { appendChild() {}, removeChild() {}, style: {}, clientWidth: 800, clientHeight: 600, addEventListener() {}, removeEventListener() {} },
  readyState: 'complete',
  addEventListener() {}, removeEventListener() {},
};

ctx.window.addEventListener = function () {};
ctx.window.removeEventListener = function () {};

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

// Provide a permanent offscreen canvas for texture atlases.
const atlasCanvas = {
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
// Use ctx.window (which is ctx) so BC.textures.build sees window._atlasCanvas.
// Provide the atlas canvas on ctx.window (which === ctx).  textures.js
// references 'window._atlasCanvas' at runtime; in the VM context that
// resolves to ctx.window.
ctx.window._atlasCanvas = atlasCanvas;

// Load config, random, textures.js only.
const files = ['src/config.js', 'src/random.js', 'src/textures.js'];
for (const f of files) {
  try {
    runInContext(readFileSync(`${GAME}/${f}`, 'utf8'), ctx);
    console.log(`${f} loaded OK`);
  } catch (e) {
    console.error(`${f} FAILED:`, e.message);
    console.error('stack line1:', e.stack && e.stack.split('\n')[1]);
  }
}

// After textures.js, check if BC.textures.atlasCanvas got set.
console.log('After textures.js load:');
console.log('BC.textures:', !!ctx.BC?.textures);
console.log('BC.textures.atlasCanvas:', ctx.BC?.textures?.atlasCanvas ? 'present' : 'absent');
console.log('ctx.window._atlasCanvas:', ctx.window._atlasCanvas ? 'present' : 'absent');

// Try calling BC.textures.build if it exists.
if (ctx.BC?.textures?.build) {
  try {
    ctx.BC.textures.build();
    console.log('BC.textures.build() OK');
  } catch (e) {
    console.error('BC.textures.build() FAILED:', e.message);
    console.error('stack:', e.stack && e.stack.split('\n')[1]);
  }
}

console.log('done');
