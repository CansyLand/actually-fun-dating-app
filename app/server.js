// scribble server: serves the web app, pairs people up over WebSockets,
// and keeps a small JSON store (profiles, friends, chats, unlocks) on disk.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC = path.join(__dirname, 'public');
const MOCKUPS = path.join(__dirname, '..', 'mockups');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const STORE = path.join(DATA, 'store.json');

/* ---------------- static files ---------------- */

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
  if (url.pathname === '/health') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, online: onlineCount() })); return; }
  if (url.pathname === '/mockups') { res.writeHead(301, { location: '/mockups/' }).end(); return; }
  if (url.pathname.startsWith('/mockups/')) {
    const p = url.pathname.slice('/mockups'.length);
    return serveFile(res, MOCKUPS, p === '/' ? 'app-screens.html' : p);
  }
  serveFile(res, PUBLIC, url.pathname);
});

/* ---------------- store ---------------- */

let db = { users: {}, friends: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(STORE, 'utf8')) }; } catch {}
let saveT = null;
function persist() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(STORE + '.tmp', JSON.stringify(db)); fs.renameSync(STORE + '.tmp', STORE); }
    catch (e) { console.error('[store] save failed', e.message); }
  }, 500);
}
const pairKey = (a, b) => [a, b].sort().join('|');
const user = uid => db.users[uid] || (db.users[uid] = { blocked: [], packs: [], sub: false, created: Date.now() });

/* ---------------- helpers ---------------- */

const clients = new Map();   // connection id -> client
let waiting = [];            // connection ids waiting for a match

const PROMPTS = [
  'Draw your perfect Sunday in Hamburg', 'Draw the last thing that made you laugh', 'Draw each other as a fish',
  'Draw a terrible tattoo idea', 'Draw your dream flat, badly', 'Draw what you had for breakfast',
  'Draw a new animal for Planten un Blomen', 'Draw the view from your window', 'Draw your worst haircut',
  'Draw a ship for the Elbe', 'Draw the Fischmarkt at 5 a.m.', 'Draw your spirit vegetable',
];
const PACKS = ['hamburg', 'kiez', 'love', 'bad'];
const TRACKS = 6;
const PAPERS = ['#f4ecdc', '#f5dcd6', '#f6e0c8', '#f3ebc4', '#d9ebdf', '#d8e6f0', '#e4ddf0', '#e1e6d3'];
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);
const okArr = (a, max = 80000, n = 80) => Array.isArray(a) && JSON.stringify(a).length < max ? a.slice(0, n) : [];
const okUid = u => /^[a-f0-9]{16,32}$/.test(String(u || '')) ? String(u) : null;
const okPhoto = p => typeof p === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p) && p.length < 90000 ? p : '';

function send(c, msg) { if (c && c.ws.readyState === 1) c.ws.send(JSON.stringify(msg)); }
const byUid = uid => { for (const c of clients.values()) if (c.uid === uid) return c; return null; };
function partnerOf(c) { return c && c.partner ? clients.get(c.partner) : null; }
function publicProfile(uid) {
  const u = db.users[uid] || {};
  return { uid, name: u.name, paper: u.paper, kiez: u.kiez, portrait: u.portrait || [], photo: u.photo || '', anthem: u.anthem || null, tags: u.tags || [], age: u.year ? new Date().getFullYear() - u.year : null, seen: u.lastSeen || 0 };
}
function onlineCount() { let n = 0; for (const c of clients.values()) if (c.uid && !db.users[c.uid]?.invisible) n++; return n; }
function kiezCounts() { const k = {}; for (const c of clients.values()) { const u = c.uid && db.users[c.uid]; if (u && u.kiez && !u.invisible) k[u.kiez] = (k[u.kiez] || 0) + 1; } return k; }
function broadcastOnline() { const n = onlineCount(); for (const c of clients.values()) if (c.uid && c.state !== 'drawing') send(c, { t: 'online', n }); }

function friendsOf(uid) {
  const out = [];
  for (const [k, f] of Object.entries(db.friends)) {
    const [a, b] = k.split('|'); if (a !== uid && b !== uid) continue;
    const other = a === uid ? b : a;
    if (user(uid).blocked.includes(other)) continue;
    const oc = byUid(other), last = f.msgs[f.msgs.length - 1];
    out.push({ ...publicProfile(other), online: !!oc && !db.users[other]?.invisible, drawing: oc?.state === 'drawing',
      since: f.since, last: last ? { from: last.from === uid ? 'me' : 'them', text: last.text || '✏️ a doodle', at: last.at } : null,
      unread: f.msgs.filter(m => m.from !== uid && m.at > (f.read?.[uid] || 0)).length });
  }
  return out.sort((x, y) => (y.online - x.online) || ((y.last?.at || y.since) - (x.last?.at || x.since)));
}
function pushFriends(uid) { const c = byUid(uid); if (c) send(c, { t: 'friends', list: friendsOf(uid) }); }
function pushFriendsOfFriends(uid) { for (const f of friendsOf(uid)) pushFriends(f.uid); }

/* ---------------- matching ---------------- */

function pair(a, b, again = false) {
  waiting = waiting.filter(id => id !== a.id && id !== b.id);
  // music: one of the two anthems, else something random
  const djs = [a, b].filter(x => Number.isInteger(user(x.uid).anthem?.i) && user(x.uid).anthem.i >= 0 && user(x.uid).anthem.i < TRACKS);
  const dj = djs[Math.floor(Math.random() * djs.length)];
  const track = dj ? { i: user(dj.uid).anthem.i, dj: user(dj.uid).name, djUid: dj.uid } : { i: Math.floor(Math.random() * TRACKS) };
  a.partner = b.id; b.partner = a.id;
  a.state = b.state = 'drawing'; a.again = b.again = false;
  a.withUid = b.withUid = null;
  const prompt = Math.floor(Math.random() * PROMPTS.length), friends = !!db.friends[pairKey(a.uid, b.uid)];
  send(a, { t: 'matched', partner: publicProfile(b.uid), surprise: b.doodle || [], prompt, prompts: PROMPTS, friends, track, again });
  send(b, { t: 'matched', partner: publicProfile(a.uid), surprise: a.doodle || [], prompt, prompts: PROMPTS, friends, track, again });
  broadcastOnline(); pushFriendsOfFriends(a.uid); pushFriendsOfFriends(b.uid);
}
const fits = (a, b) => { const s = user(a.uid).seeking, g = user(b.uid).gender; return !s || s === 'everyone' || !g || (s === 'women' && g === 'woman') || (s === 'men' && g === 'man'); };
const RELAX_MS = 12000; // few testers: after a short wait you meet anyone
const compatible = (a, b, now = Date.now()) => (fits(a, b) && fits(b, a)) || (now - a.since > RELAX_MS && now - b.since > RELAX_MS);
const blockedEither = (a, b) => user(a.uid).blocked.includes(b.uid) || user(b.uid).blocked.includes(a.uid);
function tryMatch(c) {
  if (c.withUid) { // waiting for one specific person (invite link or a friend)
    const f = byUid(c.withUid);
    if (f && f.state === 'waiting' && (!f.withUid || f.withUid === c.uid) && !blockedEither(c, f)) return pair(f, c);
    if (!waiting.includes(c.id)) waiting.push(c.id);
    return;
  }
  for (const id of waiting) { const o = clients.get(id); if (o && o.withUid === c.uid && !blockedEither(o, c)) return pair(o, c); }
  const other = waiting.map(id => clients.get(id)).find(o => o && o.uid !== c.uid && !user(o.uid).invisible && !o.withUid && !blockedEither(o, c)
    && !o.skip?.includes(c.uid) && !c.skip?.includes(o.uid) && compatible(o, c));
  if (other) return pair(other, c);
  if (!waiting.includes(c.id)) waiting.push(c.id);
}
function moveOn(c) {
  const o = c.partner ? clients.get(c.partner) : null;
  if (o && o.state === 'ended' && o.partner === c.id) send(o, { t: 'again-no' });
  c.again = false; c.partner = null;
}
function endSession(c, reason) {
  const p = partnerOf(c);
  if (p) { send(p, { t: 'ended', reason }); p.state = 'ended'; p.partner = c.id; }
  c.state = 'ended';
  if (p) { pushFriendsOfFriends(p.uid); } pushFriendsOfFriends(c.uid);
}
function stopLooking(c) {
  waiting = waiting.filter(id => id !== c.id);
  if (c.state === 'ended') moveOn(c);
  if (c.state !== 'drawing') { c.state = 'idle'; c.withUid = null; }
}

/* ---------------- websocket ---------------- */

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 512 * 1024 });

wss.on('connection', ws => {
  const c = { id: crypto.randomBytes(5).toString('hex'), ws, state: 'new', alive: true, skip: [], bucket: 400, last: Date.now() };
  clients.set(c.id, c);
  send(c, { t: 'hi', kiez: kiezCounts() });
  ws.on('pong', () => { c.alive = true; });

  ws.on('message', raw => {
    const now = Date.now(); c.bucket = Math.min(400, c.bucket + (now - c.last) * 0.2); c.last = now;
    if (--c.bucket < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const p = partnerOf(c);

    // everything except "join" needs to know who you are
    if (m.t !== 'join' && !c.uid) return;

    switch (m.t) {
      case 'join': {
        const uid = okUid(m.uid); if (!uid) return;
        const old = byUid(uid); if (old && old !== c) { try { old.ws.close(4000, 'opened elsewhere'); } catch {} }
        c.uid = uid;
        const u = user(uid);
        u.name = clean(m.name, 20) || 'pencil';
        u.paper = PAPERS.includes(m.paper) ? m.paper : PAPERS[0];
        u.kiez = clean(m.kiez, 24);
        u.portrait = okArr(m.portrait, 60000);
        if (m.photo !== undefined) u.photo = okPhoto(m.photo);
        u.year = Number.isInteger(m.year) && m.year > 1940 && m.year < 2010 ? m.year : u.year;
        u.seeking = ['women', 'men', 'everyone'].includes(m.seeking) ? m.seeking : u.seeking;
        u.gender = ['woman', 'man', 'nonbinary'].includes(m.gender) ? m.gender : u.gender;
        u.anthem = m.anthem && typeof m.anthem === 'object' ? { i: Number.isInteger(m.anthem.i) ? m.anthem.i : -1, title: clean(m.anthem.title, 40), artist: clean(m.anthem.artist, 40) } : u.anthem;
        u.tags = Array.isArray(m.tags) ? m.tags.slice(0, 6).map(t => clean(t, 24)).filter(Boolean) : u.tags;
        u.invisible = !!m.invisible;
        u.lastSeen = now;
        persist();
        send(c, { t: 'me', packs: u.packs, sub: u.sub, gifts: u.gifts || [], online: onlineCount() });
        pushFriends(uid); pushFriendsOfFriends(uid); broadcastOnline();
        break;
      }
      case 'look': {
        c.doodle = okArr(m.doodle);
        if (c.state === 'ended') moveOn(c);
        c.state = 'waiting'; c.partner = null; c.since = now;
        c.withUid = okUid(m.with) && m.with !== c.uid ? m.with : null;
        if (c.withUid && db.friends[pairKey(c.uid, c.withUid)]) { // a friend: ping them
          const f = byUid(c.withUid); if (f) send(f, { t: 'draw-req', from: publicProfile(c.uid) });
        }
        tryMatch(c);
        if (c.state === 'waiting') send(c, { t: 'waiting', n: onlineCount() });
        broadcastOnline();
        break;
      }
      case 'stop': { stopLooking(c); broadcastOnline(); break; }
      case 'doodle': { if (c.state === 'waiting') c.doodle = okArr(m.doodle); break; }

      // live canvas traffic, relayed to the partner
      case 's': case 'p': case 'e': case 'undo': case 'cur': case 'stk': case 'prompt': case 'typing': case 'track': {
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
      case 'gift': { // a sticker pack for the person you're drawing with
        const pack = PACKS.includes(m.pack) ? m.pack : null; if (!pack || !p) return;
        const pu = user(p.uid); if (!pu.packs.includes(pack)) pu.packs.push(pack);
        pu.gifts = [...(pu.gifts || []), { pack, from: user(c.uid).name, note: clean(m.note, 80), at: now }].slice(-10);
        persist();
        send(p, { t: 'gift', pack, from: user(c.uid).name, note: clean(m.note, 80) });
        send(c, { t: 'gift-sent', pack });
        break;
      }
      case 'unlock': { // prototype "purchase": nothing is charged
        const u = user(c.uid);
        if (m.what === 'sub') u.sub = true;
        else if (PACKS.includes(m.pack) && !u.packs.includes(m.pack)) u.packs.push(m.pack);
        persist(); send(c, { t: 'me', packs: u.packs, sub: u.sub, gifts: u.gifts || [], online: onlineCount() });
        break;
      }
      case 'leave': { if (c.state === 'drawing') { if (p) c.skip.push(p.uid); endSession(c, 'pen'); } break; }
      case 'block': case 'report': {
        const other = p?.uid || okUid(m.uid);
        if (other) {
          if (m.t === 'block' || m.alsoBlock) { const u = user(c.uid); if (!u.blocked.includes(other)) u.blocked.push(other); delete db.friends[pairKey(c.uid, other)]; persist(); }
          c.skip.push(other);
        }
        if (m.t === 'report') console.log(`[report] ${user(c.uid).name} (${c.uid}) reported ${db.users[other]?.name} (${other}): ${clean(m.reason, 80)}`);
        if (c.state === 'drawing') endSession(c, 'pen');
        pushFriends(c.uid); if (other) pushFriends(other);
        break;
      }
      case 'letbe': { if (c.state === 'ended') moveOn(c); break; }
      case 'again': {
        c.again = true;
        const o = clients.get(c.partner);
        if (o && o.again && o.state === 'ended' && c.state === 'ended') {
          o.skip = o.skip.filter(x => x !== c.uid); c.skip = c.skip.filter(x => x !== o.uid);
          const k = pairKey(c.uid, o.uid);
          if (!db.friends[k]) { db.friends[k] = { since: now, msgs: [], read: {} }; persist(); }
          o.doodle = c.doodle = []; pair(o, c, true);
        } else if (!o || o.state !== 'ended' || o.partner !== c.id) send(c, { t: 'again-no' });
        else { send(c, { t: 'again-wait' }); send(o, { t: 'again-asked' }); }
        break;
      }

      // chats between friends (people who both said "draw again")
      case 'friends': { pushFriends(c.uid); break; }
      case 'thread': {
        const to = okUid(m.with), f = to && db.friends[pairKey(c.uid, to)]; if (!f) return;
        f.read = f.read || {}; f.read[c.uid] = now; persist();
        send(c, { t: 'thread', with: to, msgs: f.msgs.slice(-200).map(x => ({ ...x, from: x.from === c.uid ? 'me' : 'them' })) });
        pushFriends(c.uid);
        break;
      }
      case 'dm': {
        const to = okUid(m.to), f = to && db.friends[pairKey(c.uid, to)]; if (!f) return;
        const msg = { from: c.uid, at: now };
        if (m.doodle) { msg.doodle = okArr(m.doodle, 60000, 60); if (!msg.doodle.length) return; }
        else { msg.text = clean(m.text, 500); if (!msg.text) return; }
        f.msgs.push(msg); if (f.msgs.length > 500) f.msgs.splice(0, f.msgs.length - 500);
        f.read = f.read || {}; f.read[c.uid] = now; persist();
        send(c, { t: 'dm', with: to, msg: { ...msg, from: 'me' } });
        const oc = byUid(to); if (oc) send(oc, { t: 'dm', with: c.uid, name: user(c.uid).name, msg: { ...msg, from: 'them' } });
        pushFriends(c.uid); pushFriends(to);
        break;
      }
      case 'forget': { // "start over": delete my profile on the server
        const uid = c.uid; delete db.users[uid];
        for (const k of Object.keys(db.friends)) if (k.split('|').includes(uid)) delete db.friends[k];
        persist(); break;
      }
    }
  });

  ws.on('close', () => {
    if (c.state === 'drawing') endSession(c, 'gone');
    else if (c.state === 'ended') moveOn(c);
    waiting = waiting.filter(id => id !== c.id);
    clients.delete(c.id);
    if (c.uid) { if (db.users[c.uid]) db.users[c.uid].lastSeen = Date.now(); pushFriendsOfFriends(c.uid); }
    broadcastOnline();
  });
});

// people waiting a while get another try with relaxed preferences
setInterval(() => { for (const id of [...waiting]) { const c = clients.get(id); if (c && c.state === 'waiting' && !c.withUid) tryMatch(c); } }, 3000);

setInterval(() => {
  for (const c of clients.values()) {
    if (!c.alive) { c.ws.terminate(); continue; }
    c.alive = false; try { c.ws.ping(); } catch {}
  }
}, 20000);

server.listen(PORT, HOST, () => console.log(`scribble on http://${HOST}:${PORT}  (mockups at /mockups/, data in ${DATA})`));
