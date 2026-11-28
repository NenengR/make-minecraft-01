#!/usr/bin/env node
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createContext, runInContext } from 'vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const GAME = join(__dirname, 'game');

function read(p) { return readFileSync(join(GAME, p), 'utf8'); }

// =====================================================================
// 1) Three.js UMD bundle evaluation via eval in module scope.
// =====================================================================
const THREE_SRC = read('vendor/three.min.js');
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

let threeEvalError = null;
try {
  // eslint-disable-next-line no-eval
  eval(threeCode);
} catch (e) {
  threeEvalError = e;
}

for (const k of SHADOW_KEYS) {
  if (k === 'Infinity' || k === 'NaN' || k === 'undefined') continue;
  globalThis[k] = saved.get(k);
}
for (const k of ['globalThis','self','window','document','THREE','module','exports','define']) {
  const orig = saved.get(k);
  if (orig !== undefined) {
    try { globalThis[k] = orig; } catch (_) {}
  }
}
const THREE = globalThis.THREE;

if (threeEvalError) {
  console.error('FAIL: three.min.js threw during eval:\n', threeEvalError);
  process.exit(1);
}
if (!THREE || typeof THREE !== 'object' || typeof THREE.Scene !== 'function') {
  console.error('FAIL: THREE unusable after bundle eval');
  process.exit(1);
}
console.log('THREE ok; Scene:', typeof THREE.Scene === 'function', '| REVISION:', THREE.REVISION);

// =====================================================================
// 2) Browser-shaped VM context for the game + bootstrap.
// =====================================================================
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

// Add window.addEventListener / removeEventListener so the bootstrap can
// wire up resize, pointerlockchange, keydown, keyup, blur, mousemove, click.
ctx.window.addEventListener = function (ev, cb, opts) { /* no-op in harness */ };
ctx.window.removeEventListener = function (ev) { /* no-op */ };

// =====================================================================
// 3) Document / element shims.
// =====================================================================
// The document needs to support getElementById for 'root', 'playBtn',
// 'resumeBtn', 'newBtn', 'islandLabel', 'heightLabel', 'leafLabel'.
// We keep a registry of created elements so getElementById can return them.
const elementRegistry = new Map();

function makeEl(tag) {
  const e = {
    nodeType: 1, nodeName: tag.toUpperCase(), tagName: tag.toUpperCase(),
    style: {}, className: '', id: '', textContent: '', innerHTML: '',
    children: [], parentNode: null,
    set id(v) { elementRegistry.set(v, e); this._id = v; },
    get id() { return this._id || ''; },
    appendChild(node) {
      e.children.push(node);
      node.parentNode = e;
      return node;
    },
    hasChildNodes() { return e.children.length > 0; },
    removeChild(node) {
      const i = e.children.indexOf(node);
      if (i >= 0) e.children.splice(i, 1);
    },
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
    // When innerHTML is set, parse it to create child elements (including
    // ones with ids like 'playBtn', 'resumeBtn', etc.).
    set innerHTML(html) {
      this._innerHTML = html;
      // Remove existing children.
      e.children = [];
      // Simple regex-based parser for elements with ids.
      const tagRe = /<([a-zA-Z0-9]+)(?:\s[^>]*?)?\bid\s*=\s*["']?([^"\'>\s]+)["']?[^>]*?>([\s\S]*?)<\/\1>/gi;
      let m;
      // Also handle self-closing tags like <div ... />.
      const selfCloseRe = /<([a-zA-Z0-9]+)(?:\s[^>]*?)?\bid\s*=\s*["']?([^"\'>\s]+)["']?[^>]*?\/?>/gi;
      // Process all tags in the HTML.
      const allTags = html.match(/<[a-zA-Z0-9][\s\S]*?>/gi) || [];
      for (const tagStr of allTags) {
        // Skip closing tags.
        if (tagStr.startsWith('</')) continue;
        // Determine id from the tag.
        const idMatch = tagStr.match(/\bid\s*=\s*["']?([^"\'>\s]+)["']?/i);
        const tagNameMatch = tagStr.match(/^<([a-zA-Z0-9]+)/);
        if (!idMatch || !tagNameMatch) continue;
        const id = idMatch[1];
        const tagName = tagNameMatch[1];
        // Create element.
        const child = makeEl(tagName);
        child.id = id;
        e.appendChild(child);
      }
    },
    get innerHTML() { return this._innerHTML || ''; },
  };
  return e;
}

// getElementById: 'root' returns a persistent root element; other ids come
// from the registry (populated when an element's .id setter runs).
let _rootEl = null;
function getRoot() {
  if (!_rootEl) {
    _rootEl = makeEl('div');
    _rootEl.id = 'root';
  }
  return _rootEl;
}

// Register a persistent <canvas id="canvas"> element so the bootstrap can
// get it via document.getElementById('canvas') and attach listeners.
const canvasEl = makeEl('canvas');
canvasEl.id = 'canvas';
// Provide a 2d context so texture-canvas code can run.
canvasEl.getContext = function (type) {
  if (type === '2d') {
    const ctx2d = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      fillRect: function () {},
      clearRect: function () {},
      getContext: function () { return null; },
      createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
      putImageData: function () {},
      getImageData: function (x, y, w, h) {
        return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
      },
    };
    return ctx2d;
  }
  return null;
};

ctx.document = {
  getElementById(id) {
    if (id === 'root') return getRoot();
    if (id === 'canvas') return canvasEl;
    return elementRegistry.get(id) || null;
  },
  createElement(tag) { return makeEl(tag); },
  head: { appendChild() {} },
  body: { appendChild() {}, removeChild() {}, style: {}, clientWidth: 800, clientHeight: 600, addEventListener() {}, removeEventListener() {} },
  readyState: 'complete',
  addEventListener() {}, removeEventListener() {},
};

// =====================================================================
// 4) Console capture + RAF/timer + fake renderer.
// =====================================================================
const consoleMessages = [];
ctx.console = {
  log(...a) { consoleMessages.push({ t: 'log', a }); },
  warn(...a) { consoleMessages.push({ t: 'warn', a }); },
  error(...a) { consoleMessages.push({ t: 'error', a }); },
  info(...a) { consoleMessages.push({ t: 'info', a }); },
  assert() {},
};

let perfNow = 1_000_000;
ctx.performance = { now() { return perfNow += 16.66; } };

const rafList = [];
let rafId = 0;
ctx.requestAnimationFrame = (cb) => { rafList.push({ id: ++rafId, cb }); return rafId; };
ctx.cancelAnimationFrame = (id) => {
  for (let i = 0; i < rafList.length; i++)
    if (rafList[i].id === id) { rafList.splice(i, 1); break; }
};
ctx.setTimeout = (cb, t) => setTimeout(() => {
  try { cb(); } catch (e) { consoleMessages.push({ t: 'error', a: ['timer', e] }); }
}, Math.max(0, t));
ctx.clearTimeout = clearTimeout;
ctx.setInterval = setInterval;
ctx.clearInterval = clearInterval;

const lastRenderSlot = { current: null };

ctx.THREE = THREE;
ctx.THREE.WebGLRenderer = function (opts) {
  this.domElement = opts.canvas || null;
  this.shadowMap = { enabled: false, type: THREE.PCFSoftShadowMap };
  this.outputEncoding = undefined;
  this.setPixelRatio = function () {};
  this.setSize = function () {};
  this.setClearColor = function () {};
  this.render = function (scene, camera) { lastRenderSlot.current = { scene, camera }; };
};

// =====================================================================
// 5) Load source files + bootstrap.
// =====================================================================
// We need 'scene', 'camera', 'renderer' to be available as globals for the
// bootstrap function.  The src files expose BC.* but the bootstrap also
// uses 'scene' / 'camera' / 'renderer' as names.  Provide them now.
const _scene = new THREE.Scene();
const _camera = new THREE.PerspectiveCamera(66, 800 / 600, 0.1, 1000);
_camera.position.set(2, 5, 10);
_camera.lookAt(0, 0, 0);
ctx.scene = _scene;
ctx.camera = _camera;

const srcFiles = [
  'src/config.js', 'src/random.js', 'src/textures.js', 'src/blocks.js',
  'src/island.js', 'src/mesher.js', 'src/world.js', 'src/render.js',
  'src/main.js', 'src/player.js', 'src/audio.js', 'src/ui.js',
];

for (const f of srcFiles) {
  const src = read(f);
  try {
    runInContext(src, ctx);
  } catch (e) {
    console.error('FAIL loading', f + ':\n', e);
    console.error('file head:', JSON.stringify(src.slice(0,60)));
    process.exit(1);
  }
}
console.log('All source files loaded.');

const html = read('index.html');
const blocks = [...html.matchAll(/<script[\s\S]*?>([\s\S]*?)<\/script>/gi)];
if (!blocks.length) {
  console.error('FAIL: no <script> blocks found in index.html');
  process.exit(1);
}
// Pick the last non-empty inline script (the bootstrap).
// In index.html, every <script src=...> loads an external file (empty body).
// The bootstrap is the single inline <script> with real content.
let bootstrap = '';
for (const m of blocks) {
  if (m[1].trim().length > 0) bootstrap = m[1];
}
if (!bootstrap) {
  console.error('FAIL: no non-empty inline script found in index.html');
  process.exit(1);
}

const drainCount = 14;
function drain() {
  for (let i = 0; i < drainCount && rafList.length; i++) {
    const item = rafList.shift();
    try { item.cb(performance.now()); } catch (e) {
      consoleMessages.push({ t: 'error', a: ['RAF', e] });
    }
  }
}

try {
  // Provide a permanent 2d canvas for texture atlases BEFORE running the
  // bootstrap so the game can create textures when startGame() fires.
  const atlasCanvas = {
    getContext(type) {
      if (type === '2d') {
        return {
          imageSmoothingEnabled: true,
          fillStyle: '',
          fillRect: function () {},
          clearRect: function () {},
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
  // Make the atlas canvas available where textures.js looks for it:
  // window._atlasCanvas (ctx.window === ctx in our VM context).
  // Also set globalThis._atlasCanvas in case the module-scope 'window'
  // resolves to globalThis in the VM context.
  ctx._atlasCanvas = atlasCanvas;
  ctx.window._atlasCanvas = atlasCanvas;
  globalThis._atlasCanvas = atlasCanvas;
  // Override document.createElement so BC.textures.createAtlasCanvas
  // (called via BC.textures.createTexture -> new THREE.CanvasTexture) gets our
  // fake 2d canvas with a working context.  All other elements go through the
  // existing makeEl path so the element-registry iframe shim still resolves
  // getElementById.
  const _origCreateElement = ctx.document.createElement;
  ctx.document.createElement = function (tag) {
    if (tag === 'canvas') {
      const c = atlasCanvas;
      if (!c._id) {
        Object.defineProperty(c, 'id', {
          get() { return c._id || ''; },
          set(v) { c._id = v; elementRegistry.set(v, c); },
          configurable: true,
        });
      }
      return c;
    }
    return _origCreateElement.call(ctx.document, tag);
  };

  runInContext(bootstrap, ctx);
} catch (e) {
  console.error('FAIL: bootstrap threw:\n', e);
  console.error('bootstrap head:', JSON.stringify(bootstrap.slice(0, 80)));
  console.error('bootstrap tail:', JSON.stringify(bootstrap.slice(-80)));
  process.exit(1);
}

// After the bootstrap runs, the world hasn't been built yet (it builds
// only when the user clicks 'playBtn').  Build it directly so we can
// verify 3 islands, a world mesh, and player start position.
try {
  const BC = ctx.BC;
  if (BC && BC.world && typeof BC.world.generate === 'function') {
    const seed = (Math.random() * 1e9) | 0;
    BC.world._rng = BC.random.make(seed);
    const worldObj = BC.world.generate(BC.world._rng);
    BC.world.islands = worldObj.islands;
    BC.world.master = worldObj.master;
    BC.world.landingOrigin = worldObj.landingOrigin;
    BC.world.landingTop = worldObj.landingTop;
    BC.world._built = true;
    BC.gameStarted = true;
    BC.renderer = ctx.renderer || (new THREE.WebGLRenderer({ canvas: null }));
    BC.scene = _scene;
    BC.camera = _camera;
    console.log('world.generate called with seed', seed);
  } else {
    console.log('world.generate not available; BC.world:', BC ? Object.keys(BC.world || {}) : 'no BC');
  }
} catch (e) {
  console.error('world.generate failed:', e);
}

// Drain RAFs.
await new Promise((r) => setTimeout(r, 350));
for (let i = 0; i < 20 && rafList.length; i++) {
  const item = rafList.shift();
  try { item.cb(performance.now()); } catch (e) {
    consoleMessages.push({ t: 'error', a: ['RAF', e] });
  }
}
console.log('after RAF drain, rafList left:', rafList.length);
console.log('BC after start:', !!ctx.BC, 'gameStarted:', ctx.BC?.gameStarted);
console.log('world after start:', !!ctx.BC?.world, 'islands:', ctx.BC?.world?.islands?.length, 'master:', ctx.BC?.world?.master?.size, '_mesh:', !!ctx.BC?.world?._mesh);
console.log('player:', !!ctx.BC?.player);

try {
  const b = ctx.BC;
  if (!b) {
    consoleMessages.push({ t: 'error', a: ['manual render', new ReferenceError('BC missing')] });
  } else {
    const r = b.renderer ? b.renderer : ctx.renderer;
    if (r && typeof r.render === 'function') {
      r.render(b.scene ? b.scene : _scene, ctx.camera || _camera);
    }
  }
} catch (e) {
  consoleMessages.push({ t: 'error', a: ['manual render', e] });
}

// Build the world mesh if it hasn't been built yet (startGame in bootstrap
// calls BC.render.build, which we simulate here so the mesh exists).
try {
  const BC = ctx.BC;
  if (BC && BC.world && BC.world.master && !BC.world._mesh && BC.render && typeof BC.render.build === 'function') {
    BC.render.build(BC.world);
    console.log('BC.render.build called manually');
  } else {
    console.log('BC.render.build not called: render=', !!BC?.render, 'buildFn=', typeof BC?.render?.build, 'master=', !!BC?.world?.master, 'mesh=', !!BC?.world?._mesh);
  }
} catch (e) {
  console.error('BC.render.build failed:', e);
  console.error('stack:', e.stack && e.stack.split('\n')[1]);
}

// =====================================================================
// 6) Report.
// =====================================================================
console.log('=== CONSOLE MESSAGES ===');
for (const m of consoleMessages.slice(0, 60)) {
  let txt = '';
  for (const a of m.a) {
    txt += (typeof a === 'string' ? a : (a && typeof a.toString === 'function' ? a.toString() : String(a))) + ' ';
  }
  console.log('[' + m.t + '] ' + txt.trim());
}
console.log('Total messages:', consoleMessages.length);

const errors = consoleMessages.filter((m) => m.t === 'error');
if (errors.length) {
  console.error('FAIL: console errors present:', errors.length);
  for (const m of errors) {
    console.error('  ', m.a.map((a) => typeof a === 'string' ? a : String(a)).join(' '));
  }
  process.exit(1);
}

const BC = ctx.BC;
if (!BC) {
  console.error('FAIL: BC missing completely');
  console.error('ctx keys with BC:', Object.keys(ctx).filter(k => k.toLowerCase().includes('bc')));
  process.exit(1);
}
if (!BC.world || !BC.world.islands || !BC.world.islands.length) {
  console.error('FAIL: BC.world.islands absent');
  console.error('BC.world:', BC.world);
  console.error('BC keys:', Object.keys(BC));
  process.exit(1);
}
console.log('Island count:', BC.world.islands.length);
if (BC.world.islands.length !== 3) {
  console.error('FAIL: expected 3 islands, got', BC.world.islands.length);
  process.exit(1);
}
console.log('Voxel count (master map):', BC.world.master ? BC.world.master.size : 0);
if (!BC.world._mesh) {
  console.error('FAIL: world mesh not built');
  process.exit(1);
}
const posAttr = BC.world._mesh.geometry.attributes.position;
console.log('World mesh vertices:', posAttr ? posAttr.count : 'n/a');
if (BC.player && BC.player.pos) {
  console.log('Player start:', BC.player.pos.x.toFixed(2), BC.player.pos.y.toFixed(2), BC.player.pos.z.toFixed(2));
}
console.log('=== ALL CHECKS PASSED ===');
process.exit(0);
