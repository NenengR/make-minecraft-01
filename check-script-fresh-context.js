import { createContext, runInContext, Script } from 'vm';

// Fresh context with ONLY minimal stuff — no Object, Array, etc.
const ctx = createContext({
  console,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  parseFloat, parseInt,
}, { filename: 'g.js' });
ctx.globalThis = ctx;
ctx.self = ctx;

// Now create a Script (module scope has Object).
console.log('--- fresh context, precompiled Script for "42" ---');
const s = new Script('42', { filename: 'num.js' });
try {
  const r = runInContext(s, ctx);
  console.log('[OK] 42:', r);
} catch (e) {
  console.log('[FAIL] 42:', e.message);
}

// Now add Object to context and try.
ctx.Object = Object;
console.log('--- fresh context + Object, precompiled "42" ---');
try {
  const r = runInContext(s, ctx);
  console.log('[OK] 42:', r);
} catch (e) {
  console.log('[FAIL] 42:', e.message);
}

console.log('--- fresh context + Object, precompiled "typeof Object" ---');
const s2 = new Script('typeof Object', { filename: 't.js' });
try {
  const r = runInContext(s2, ctx);
  console.log('[OK] typeof Object:', r);
} catch (e) {
  console.log('[FAIL] typeof Object:', e.message);
}
