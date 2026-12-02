// Live dev server: edit any file in src/ and the open page updates by itself. No dependencies.
//   npm run dev            → http://localhost:5173 (next free port if busy; PORT=xxxx to choose)
//   npm run dev -- --open  → also opens the browser
// What happens on save:
//   • CSS only        → styles are swapped in place. No reload, so the puzzle, open sheet and scroll stay.
//   • JS / HTML / SVG → the page reloads. App state survives (it lives in localStorage); scroll is restored.
//   • Syntax error or missing file → a red overlay names the file and line; the page keeps the last good build.
// Every successful rebuild also rewrites dist/gridjoy.html, so the file is always current.
// The reload client is injected only into the page this server sends. It is never written to dist.
import { createServer } from 'node:http';
import { watch, readFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { Script } from 'node:vm';
import { exec } from 'node:child_process';
import { buildHtml, writeDist, root } from './build.mjs';

const SRC = join(root, 'src');
let current = null, lastError = null, version = 0;
const clients = new Set();

function rebuild(changed = []) {
  const t0 = Date.now();
  try {
    const out = buildHtml();
    // Syntax check: the whole bundle first (fast); if it fails, find the broken file for a precise message.
    try { new Script(out.scripts, { filename: 'bundle.js' }); }
    catch (bundleErr) {
      // Find which file is broken for a precise message.
      for (const p of out.manifest.scripts) {
        const fileCode = readSrc(p);
        try { new Script(fileCode, { filename: 'src/' + p }); }
        catch (e) { throw new Error(`${e.message}\n    at src/${p}${lineOf(e)}`); }
      }
      throw bundleErr;
    }
    const cssOnly = current && changed.length && changed.every(f => extname(f) === '.css');
    current = out; lastError = null; version++;
    writeDist(out.html);
    const kind = cssOnly ? 'css' : 'reload';
    broadcast(kind, kind === 'css' ? out.styles : String(version));
    log(`${changed.length ? changed.join(', ') : 'initial build'} → ${kind === 'css' ? 'styles swapped' : 'reload'} (${Date.now() - t0} ms, ${(Buffer.byteLength(out.html) / 1024).toFixed(0)} KB)`);
  } catch (e) {
    lastError = e.message;
    broadcast('error', lastError);
    log('\x1b[31mBuild failed: ' + lastError.split('\n')[0] + '\x1b[0m\n  ' + (lastError.split('\n')[1] || '').trim());
  }
}

const readSrc = p => readFileSync(join(SRC, p), 'utf8');
const lineOf = e => { const m = /src\/[^:]+:(\d+)/.exec(e.stack || ''); return m ? ':' + m[1] : ''; };
const log = m => console.log(`\x1b[2m${new Date().toLocaleTimeString()}\x1b[0m ${m}`);

function broadcast(event, data) {
  const payload = `event: ${event}\n` + String(data).split('\n').map(l => 'data: ' + l).join('\n') + '\n\n';
  for (const res of clients) res.write(payload);
}

// Injected before </body>. Keeps the app's own code untouched.
const CLIENT = `<script>/* dev reload client: injected by scripts/dev.mjs only */
(() => {
  const KEY = 'gridjoy.dev.scroll';
  const scrollers = () => [...document.querySelectorAll('*')].filter(e => e.scrollTop > 0 && e.id);
  try { const saved = JSON.parse(sessionStorage.getItem(KEY) || '[]'); sessionStorage.removeItem(KEY);
    if (saved.length) setTimeout(() => saved.forEach(([id, y]) => { const e = document.getElementById(id); if (e) e.scrollTop = y; }), 60); } catch (e) {}
  let box;
  const overlay = msg => { if (!box) { box = document.createElement('pre'); box.id = 'gj-dev-error';
      box.style.cssText = 'position:fixed;inset:auto 12px 12px 12px;z-index:2147483647;margin:0;padding:14px 16px;max-height:45vh;overflow:auto;background:#1b0b0e;color:#ffb4b4;border:1px solid #ff5c6c;border-radius:12px;font:12.5px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap;box-shadow:0 10px 40px rgba(0,0,0,.4)';
      box.onclick = () => box.remove(); document.body.appendChild(box); }
    box.textContent = 'Build failed (the page shows the last good build). Fix and save to continue.\\n\\n' + msg; };
  const es = new EventSource('/__events');
  es.addEventListener('css', ev => { const s = document.querySelector('style'); if (s) s.textContent = ev.data; if (box) { box.remove(); box = null; }
    try { window.dispatchEvent(new Event('resize')); } catch (e) {} });
  es.addEventListener('reload', () => { try { sessionStorage.setItem(KEY, JSON.stringify(scrollers().map(e => [e.id, e.scrollTop]))); } catch (e) {} location.reload(); });
  es.addEventListener('error', ev => { if (ev.data) overlay(ev.data); });
  let lost = false; es.onerror = () => { lost = true; };
  es.onopen = () => { if (lost) location.reload(); };
})();
</script>`;

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('retry: 500\n\n'); clients.add(res);
    if (lastError) res.write(`event: error\n${lastError.split('\n').map(l => 'data: ' + l).join('\n')}\n\n`);
    req.on('close', () => clients.delete(res)); return;
  }
  if (url.pathname === '/' || url.pathname === '/index.html') {
    if (!current) { res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('Build failed:\n\n' + lastError); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(current.html.replace('</body>', CLIENT + '\n</body>')); return;
  }
  res.writeHead(404); res.end();
});

// Debounced watcher: editors often write a file in several steps.
let timer = null; const pending = new Set();
watch(SRC, { recursive: true }, (_, file) => {
  if (!file || /(^|[\\/])\.|~$|\.swp$|\.tmp$/.test(file)) return;
  pending.add(relative(SRC, join(SRC, file)));
  clearTimeout(timer); timer = setTimeout(() => { const list = [...pending]; pending.clear(); rebuild(list); }, 80);
});

rebuild();
let port = +(process.env.PORT || 5173);
server.on('error', e => { if (e.code === 'EADDRINUSE' && !process.env.PORT) { port++; server.listen(port); } else throw e; });
server.on('listening', () => {
  const url = `http://localhost:${port}`;
  console.log(`\n  GridJoy dev server  \x1b[36m${url}\x1b[0m\n  Watching src/ · CSS swaps in place · JS/HTML reloads · Ctrl+C to stop\n`);
  if (process.argv.includes('--open')) exec((process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start ""' : 'xdg-open') + ' ' + url);
});
server.listen(port);
