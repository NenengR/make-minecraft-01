import { createContext, runInContext, Script } from 'vm';

// Test: does creating a Script require Object?  Do it in a context without Object.
const ctx = createContext({
  console,
}, { filename: 'g.js' });

// Try creating a Script while Object is absent.
console.log('--- try new Script without Object in context ---');
console.log('ctx has Object:', 'Object' in ctx);
try {
  const s = new Script('42', { filename: 'num.js' });
  console.log('s created OK, type:', typeof s);
} catch (e) {
  console.log('new Script FAILED:', e.message);
  console.log('stack:', e.stack && e.stack.split('\n')[1]);
}

// Now try with Object.
ctx.Object = Object;
console.log('--- try new Script WITH Object in context ---');
console.log('ctx has Object:', 'Object' in ctx);
try {
  const s = new Script('42', { filename: 'num.js' });
  console.log('s created OK, type:', typeof s);
  const r = runInContext(s, ctx);
  console.log('[OK] 42:', r);
} catch (e) {
  console.log('FAILED:', e.message);
  console.log('stack:', e.stack && e.stack.split('\n')[1]);
}

// Check: does runInContext without precompiled work?
console.log('--- runInContext without precompiled ---');
try {
  const r = runInContext('42', ctx);
  console.log('[OK] 42:', r);
} catch (e) {
  console.log('[FAIL] 42:', e.message);
}
