// Live drawing server: serves the web app and pairs people up over WebSockets.
// One process, no database. Everything lives in memory and is gone on restart.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC = path.join(__dirname, 'public');
const MOCKUPS = path.join(__dirname, '..', 'mockups');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon',
};

function serveFile(res, root, urlPath) {
  const rel = decodeURIComponent(urlPath).replace(/^\/+/, '') || 'index.html';
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    const target = st.isDirectory() ? path.join(file, 'index.html') : file;
    fs.readFile(target, (e, buf) => {
      if (e) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
      res.writeHead(200, {
        'content-type': TYPES[path.extname(target)] || 'application/octet-stream',
        'cache-control': /\.(png|jpg|svg)$/.test(target) ? 'public, max-age=86400' : 'no-cache',
      });
      res.end(buf);
    });
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/health') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, online: clients.size })); return; }
  if (url.pathname === '/mockups' ) { res.writeHead(301, { location: '/mockups/' }).end(); return; }
  if (url.pathname.startsWith('/mockups/')) {
    const p = url.pathname.slice('/mockups'.length);
    return serveFile(res, MOCKUPS, p === '/' ? 'app-screens.html' : p);
  }
  serveFile(res, PUBLIC, url.pathname);
});

/* ---------------- matching ---------------- */

const clients = new Map();   // id -> client
let waiting = [];            // ids waiting for a random match

const PROMPTS = [
  'Draw your perfect Sunday in Hamburg',
  'Draw the last thing that made you laugh',
  'Draw each other as a fish',
  'Draw a terrible tattoo idea',
  'Draw your dream flat, badly',
  'Draw what you had for breakfast',
  'Draw a new animal for Planten un Blomen',
  'Draw the view from your window',
];

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);
const okArr = a => Array.isArray(a) && JSON.stringify(a).length < 80000 ? a.slice(0, 60) : [];
const PAPERS = ['#f4ecdc', '#f5dcd6', '#f6e0c8', '#f3ebc4', '#d9ebdf', '#d8e6f0', '#e4ddf0', '#e1e6d3'];

function send(c, msg) { if (c && c.ws.readyState === 1) c.ws.send(JSON.stringify(msg)); }
function partnerOf(c) { return c && c.partner ? clients.get(c.partner) : null; }
function profile(c) { return { name: c.name, paper: c.paper, kiez: c.kiez, portrait: c.portrait }; }
function broadcastOnline() { for (const c of clients.values()) if (c.state === 'waiting') send(c, { t: 'online', n: onlineCount() }); }
function onlineCount() { let n = 0; for (const c of clients.values()) if (c.name) n++; return n; }

function pair(a, b) {
  waiting = waiting.filter(id => id !== a.id && id !== b.id);
  a.partner = b.id; b.partner = a.id;
  a.state = b.state = 'drawing';
  a.again = b.again = false;
  const prompt = Math.floor(Math.random() * PROMPTS.length);
  const startedAt = Date.now();
  send(a, { t: 'matched', partner: profile(b), surprise: b.doodle, prompt, prompts: PROMPTS, startedAt });
  send(b, { t: 'matched', partner: profile(a), surprise: a.doodle, prompt, prompts: PROMPTS, startedAt });
  broadcastOnline();
}

function tryMatch(c) {
  // invited by a friend: wait specifically for them, or pair right away if they're there
  if (c.withId) {
    const f = clients.get(c.withId);
    if (f && f.state === 'waiting' && (!f.withId || f.withId === c.id)) return pair(f, c);
    return; // wait; the friend will find us via their own `with` or random queue
  }
  // someone invited *me* and is waiting
  for (const id of waiting) { const o = clients.get(id); if (o && o.withId === c.id) return pair(o, c); }
  const other = waiting.map(id => clients.get(id)).find(o => o && o.id !== c.id && !o.withId && !o.left?.includes(c.id) && !c.left?.includes(o.id));
  if (other) return pair(other, c);
  if (!waiting.includes(c.id)) waiting.push(c.id);
}

// someone on the pen-down card moved on: their old partner stops waiting for "draw again"
function moveOn(c) {
  const o = c.partner ? clients.get(c.partner) : null;
  if (o && o.state === 'ended' && o.partner === c.id) send(o, { t: 'again-no' });
  c.again = false; c.partner = null;
}

function endSession(c, reason) {
  const p = partnerOf(c);
  if (p) { send(p, { t: 'ended', reason, by: c.name }); p.state = 'ended'; p.partner = c.id; }
  c.state = 'ended';
}

/* ---------------- websocket ---------------- */

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 });

wss.on('connection', ws => {
  const c = { id: crypto.randomBytes(5).toString('hex'), ws, state: 'new', alive: true, left: [], bucket: 400, last: Date.now() };
  clients.set(c.id, c);
  send(c, { t: 'hi', id: c.id });
  ws.on('pong', () => { c.alive = true; });

  ws.on('message', raw => {
    // light rate limit: about 200 messages a second, bursts up to 400
    const now = Date.now(); c.bucket = Math.min(400, c.bucket + (now - c.last) * 0.2); c.last = now;
    if (--c.bucket < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const p = partnerOf(c);

    switch (m.t) {
      case 'join': {
        c.name = clean(m.name, 20) || 'pencil';
        c.paper = PAPERS.includes(m.paper) ? m.paper : PAPERS[0];
        c.kiez = clean(m.kiez, 24);
        c.portrait = Array.isArray(m.portrait) && JSON.stringify(m.portrait).length < 60000 ? m.portrait.slice(0, 80) : [];
        c.withId = clean(m.with, 12) || null;
        break;
      }
      case 'look': { // start looking for a match, with the doodle drawn so far
        if (!c.name) return;
        c.doodle = okArr(m.doodle);
        if (c.state === 'ended') moveOn(c);
        c.state = 'waiting'; c.partner = null;
        tryMatch(c);
        if (c.state === 'waiting') send(c, { t: 'waiting', n: onlineCount() });
        broadcastOnline();
        break;
      }
      case 'doodle': { if (c.state === 'waiting') c.doodle = okArr(m.doodle); break; }
      // live canvas traffic is relayed to the partner as is (with size limits)
      case 's': case 'p': case 'e': case 'undo': case 'cur': case 'stk': case 'prompt': case 'typing': {
        if (c.state !== 'drawing' || !p) return;
        send(p, m);
        break;
      }
      case 'chat': {
        if (c.state !== 'drawing' || !p) return;
        const text = clean(m.text, 300); if (!text) return;
        send(p, { t: 'chat', text });
        break;
      }
      case 'leave': { if (c.state === 'drawing') { c.left.push(c.partner); endSession(c, 'pen'); } break; }
      case 'block': case 'report': {
        if (c.partner) c.left.push(c.partner);
        if (m.t === 'report') console.log(`[report] ${c.name} (${c.id}) reported ${p?.name} (${c.partner}): ${clean(m.reason, 80)}`);
        if (c.state === 'drawing') endSession(c, 'pen');
        break;
      }
      case 'letbe': { if (c.state === 'ended') moveOn(c); break; }
      case 'again': {
        c.again = true;
        const o = clients.get(c.partner);
        if (o && o.again && o.state === 'ended' && c.state === 'ended') {
          o.left = o.left.filter(x => x !== c.id); c.left = c.left.filter(x => x !== o.id);
          o.doodle = c.doodle = []; pair(o, c);
        } else if (!o || o.state !== 'ended' || o.partner !== c.id) send(c, { t: 'again-no' });
        else { send(c, { t: 'again-wait' }); send(o, { t: 'again-asked', by: c.name }); }
        break;
      }
    }
  });

  ws.on('close', () => {
    if (c.state === 'drawing') endSession(c, 'gone');
    else if (c.state === 'ended') moveOn(c);
    waiting = waiting.filter(id => id !== c.id);
    clients.delete(c.id);
    broadcastOnline();
  });
});

// drop dead connections (phones going to sleep etc.)
setInterval(() => {
  for (const c of clients.values()) {
    if (!c.alive) { c.ws.terminate(); continue; }
    c.alive = false; try { c.ws.ping(); } catch {}
  }
}, 20000);

server.listen(PORT, HOST, () => console.log(`Live drawing app on http://${HOST}:${PORT}  (mockups at /mockups/)`));
