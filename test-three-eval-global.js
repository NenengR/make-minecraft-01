import { readFileSync } from 'fs';
import { Script } from 'vm';

const THREE_SRC = readFileSync('/data/home/makefun/entry-make-minecraft-01/game/vendor/three.min.js', 'utf8');
const code = THREE_SRC.slice(THREE_SRC.match(/^\/\*\*[\s\S]*?\*\//)[0].length).replace(/^[\r\n]+/,'');

// Shallow global scope via eval in the current module scope.
// We override globals needed for the browser UMD path, then eval the bundle,
// then restore.  This mirrors how a <script> tag runs in a real browser.
const original = {};
const OVERRIDES = [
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
for (const k of OVERRIDES) {
  original[k] = globalThis[k];
}

// Make the browser path win: exports/module must be undefined so the bundle
// does not treat this as a CJS environment.
globalThis.globalThis = globalThis;
globalThis.self = globalThis;
globalThis.window = globalThis;
globalThis.document = globalThis;
globalThis.THREE = undefined;
globalThis.module = undefined;
globalThis.exports = undefined;
globalThis.define = undefined;

try {
  // eslint-disable-next-line no-eval
  eval(code);
} catch (e) {
  console.error('BUNDLE eval FAIL:', e.message);
  console.error('line1:', e.stack && e.stack.split('\n')[1]);
  // Restore and exit.
  for (const k of OVERRIDES) globalThis[k] = original[k];
  process.exit(1);
}

console.log('eval OK');
console.log('typeof THREE:', typeof globalThis.THREE);
console.log('THREE.Scene:', typeof globalThis.THREE.Scene);
console.log('REVISION:', globalThis.THREE.REVISION);
console.log('THREE.Mesh:', typeof globalThis.THREE.Mesh);

// Restore originals.
for (const k of OVERRIDES) globalThis[k] = original[k];

const THREE = globalThis.THREE;
console.log('After restore: THREE still set:', !!THREE);
console.log('=== EVAL BUNDLE TEST PASSED ===');
