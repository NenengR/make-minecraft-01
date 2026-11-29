// Use Node 22 global WebSocket (no extra deps)
const WebSocket = globalThis.WebSocket;
if (!WebSocket) throw new Error('no WebSocket');
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');

const CDP_URL = 'http://127.0.0.1:9222/json';
const PAGE_URL_PLAY = 'http://127.0.0.1:8181/index.html?scene=play';
const OUT = 'screenshots/02-gameplay.png';

function safeParse(raw) {
  const s = (raw && raw.toString ? raw.toString() : String(raw)).trim();
  if (!s) return null;
  const lines = s.split(/\r?\n/).filter(Boolean);
  const parsed = [];
  for (const line of lines) {
    try { parsed.push(JSON.parse(line)); }
    catch {}
  }
  if (parsed.length === 0) return null;
  return parsed.length === 1 ? parsed[0] : parsed;
}

function send(ws, msg) {
  return new Promise((resolve, reject) => {
    const id = msg.id;
    let settled = false;
    const handler = (e) => {
      if (settled) return;
      const parsed = safeParse(e.data);
      if (!parsed) return;
      let match = null;
      if (Array.isArray(parsed)) match = parsed.find(p => p && p.id === id);
      else if (parsed.id === id) match = parsed;
      if (!match) return;
      settled = true;
      ws.removeEventListener('message', handler);
      if (match.error) reject(new Error(match.error.message || JSON.stringify(match.error)));
      else resolve(match.result);
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify(msg));
    setTimeout(() => {
      if (!settled) {
        ws.removeEventListener('message', handler);
        reject(new Error('send timeout for method ' + msg.method));
      }
    }, 12000);
  });
}

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 3000 }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('bad json: ' + data.slice(0, 200))); }
      });
    });
    req.on('error', reject);
    req.setTimeout(3000, () => { req.destroy(); reject(new Error('fetch timeout')); });
  });
}

function pickPlayPageWs() {
  return fetchJSON(CDP_URL).then(pages => {
    const page = pages.find(p => p.url === PAGE_URL_PLAY);
    if (!page) throw new Error('no bloomcraft play page on 9222');
    return page.webSocketDebuggerUrl;
  });
}

function killChromium() {
  try { execSync('pkill -9 chromium', { stdio: 'pipe' }); } catch {}
}

async function main() {
  killChromium();
  await new Promise(r => setTimeout(r, 700));

  // Launch a fresh chromium headless showing ONLY the play scene
  execSync(
    'chromium --headless --disable-gpu --no-sandbox --disable-dev-shm-usage ' +
    '--remote-debugging-port=9222 ' + PAGE_URL_PLAY + ' >/dev/null 2>&1 &',
    { stdio: 'pipe' }
  );

  let wsUrl;
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 500));
    try { wsUrl = await pickPlayPageWs(); break; }
    catch {}
  }
  if (!wsUrl) throw new Error('chromium play-page CDP did not come up');

  const ws = new WebSocket(wsUrl);
  ws.addEventListener('open', () => {}, { once: true });
  ws.addEventListener('error', () => {}, { once: true });
  await new Promise(r => setTimeout(r, 2500));

  await send(ws, { id: 1, method: 'Runtime.enable' });
  await send(ws, { id: 2, method: 'Page.enable' });

  // Wait for THREE + scene to be ready
  await new Promise(r => setTimeout(r, 10000));

  // Retry the daylight override until BC.scene is present
  let lastErr = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const evalRes = await send(ws, {
        id: 10 + attempt,
        method: 'Runtime.evaluate',
        params: {
          expression: `
            (function () {
              if (typeof BC === 'undefined' || !BC || !BC.scene) {
                return { ok: false, reason: 'no BC.scene' };
              }
              BC.scene.background = new THREE.Color(0xbfdcef);
              if (BC.scene.fog) BC.scene.fog.color.setHex(0xcfe9f4);
              return { ok: true };
            })()
          `,
          returnByValue: true,
        },
      });
      const ok = evalRes && evalRes.ok === true;
      console.log('eval', JSON.stringify(evalRes));
      if (ok) break;
      lastErr = 'eval not ok: ' + JSON.stringify(evalRes);
    } catch (e) {
      lastErr = String(e);
    }
    await new Promise(r => setTimeout(r, 2500));
  }
  if (lastErr) console.warn('override warning:', lastErr);

  // Let the renderer draw one frame with new colors
  await new Promise(r => setTimeout(r, 3000));

  // Capture screenshot
  const png = await send(ws, {
    id: 20,
    method: 'Page.captureScreenshot',
    params: { format: 'png', fromSurface: true },
  });

  const buf = Buffer.from(png.data, 'base64');
  fs.writeFileSync(OUT, buf);
  console.log('saved', OUT, buf.length, 'bytes');
  ws.close();
  killChromium();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
