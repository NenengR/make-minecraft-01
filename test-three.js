import { createContext, runInContext, Script } from 'vm';
import { readFileSync } from 'fs';

const THREE_SRC = readFileSync('/data/home/makefun/entry-make-minecraft-01/game/vendor/three.min.js', 'utf8');

const ASSIGN = [
  'Object','Array','Number','String','Boolean','Date','RegExp','Function','Symbol',
  'Map','Set','WeakMap','WeakSet',
  'Error','TypeError','RangeError','SyntaxError','ReferenceError','EvalError','URIError',
  'parseInt','parseFloat','isNaN','isFinite',
  'decodeURI','decodeURIComponent','encodeURI','encodeURIComponent',
  'Infinity','NaN','undefined',
  'Math','JSON',
  'console',
  'setTimeout','clearTimeout','setInterval','clearInterval','queueMicrotask',
];
const G = {};
G.globalThis = undefined;
G.self = undefined;
G.window = undefined;
G.document = undefined;
G.navigator = { userAgent: 'Node.js' };
G.THREE = undefined;
G.module = undefined;
G.exports = undefined;
G.define = undefined;
for (const k of ASSIGN) G[k] = eval(k);

const ctx = createContext(G, { filename: 'global.js' });
ctx.globalThis = ctx;
ctx.self = ctx;
ctx.window = ctx;
ctx.document = ctx;

console.log('ctx.Object === Object:', ctx.Object === Object);
console.log('ctx.globalThis === ctx:', ctx.globalThis === ctx);

const code = THREE_SRC.slice(THREE_SRC.match(/^\/\*\*[\s\S]*?\*\//)[0].length).replace(/^[\r\n]+/,'');
console.log('code starts:', JSON.stringify(code.slice(0,80)));

try {
  const script = new Script(code, { filename: 'three.min.js' });
  runInContext(script, ctx);
  console.log('eval OK');
  console.log('ctx.THREE present:', !!ctx.THREE);
  console.log('THREE.Scene:', typeof ctx.THREE.Scene);
  console.log('THREE.REVISION:', ctx.THREE.REVISION);
  console.log('THREE.Mesh:', typeof ctx.THREE.Mesh);
} catch (e) {
  console.error('FAIL:', e.message);
  console.error('stack line1:', e.stack && e.stack.split('\n')[1]);
}
