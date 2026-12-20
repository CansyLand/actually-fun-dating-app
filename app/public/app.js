/* scribble · live drawing prototype
   Screens: join → self-portrait → doodle while matching → shared canvas → pen down */
'use strict';

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

const COLORS = ['#2b2622', '#e0525e', '#3a7bd5', '#f2b134', '#3f9e78'];
const LOCKED = ['#b07cf0'];
const PAPERS = [['Cream', '#f4ecdc'], ['Blush', '#f5dcd6'], ['Peach', '#f6e0c8'], ['Butter', '#f3ebc4'], ['Mint', '#d9ebdf'], ['Sky', '#d8e6f0'], ['Lilac', '#e4ddf0'], ['Sage', '#e1e6d3']];
const KIEZE = ['St. Pauli', 'Schanze', 'Altona', 'Ottensen', 'Eimsbüttel', 'St. Georg', 'Winterhude', 'Wilhelmsburg', 'HafenCity', 'elsewhere'];
const STICKERS = ['star', 'red_heart', 'sparkles', 'hot_beverage', 'pencil', 'sun', 'lollipop', 'wrapped_gift', 'anchor', 'fish', 'crab', 'sailboat'];

/* ---------- small helpers ---------- */
function toast(t, ms = 2200) { const d = $('toast'); d.textContent = t; d.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => d.classList.remove('on'), ms); }
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : lo; };
const okColor = c => COLORS.includes(c) || LOCKED.includes(c) ? c : '#2b2622';
const dOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
function cleanPts(pts, max) { return Array.isArray(pts) ? pts.slice(0, 2000).map(p => [num(p?.[0], -50, max + 50), num(p?.[1], -50, max * 2 + 50)]) : []; }

/* hand-drawn "boil": swap between three rough filters */
const boil = ['', 'boil-b', 'boil-c']; let bi = 0;
setInterval(() => { document.body.classList.remove('boil-b', 'boil-c'); bi = (bi + 1) % 3; if (boil[bi]) document.body.classList.add(boil[bi]); }, 160);

/* ---------- the two little pencils that meet in a heart ---------- */
const PEN = (tip) => `<rect x="-26" y="-4" width="20" height="8" fill="#f2b134" stroke="#2b2622" stroke-width="1.2"/><rect x="-30" y="-4" width="4" height="8" fill="#e88a9a"/><path d="M-6 -4 L4 0 L-6 4 Z" fill="#e8c9a0" stroke="#2b2622" stroke-width="1.2"/><path d="M0 -1.5 L4 0 L0 1.5 Z" fill="${tip}"/>`;
function drawProg(svg, frac) {
  const W = 270, mid = W / 2, half = mid - 14, a = Math.min(frac / .8, 1), h = Math.max(0, (frac - .8) / .2);
  let wave = (x0, dir, n) => { let d = `M${x0} 14`; for (let i = 1; i <= n; i++) d += ` L${x0 + dir * i * 3} ${14 + Math.sin(i * .7) * 4}`; return d; };
  const n = Math.floor(half / 3 * a);
  const lx = 4 + n * 3, rx = W - 4 - n * 3;
  svg.innerHTML = `<path d="${wave(4, 1, n)}" stroke="#e0525e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="${wave(W - 4, -1, n)}" stroke="#3a7bd5" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M${mid} 24 C ${mid - 16} 12, ${mid - 12} 0, ${mid} 8 C ${mid + 12} 0, ${mid + 16} 12, ${mid} 24" fill="${h > .9 ? '#e0525e' : 'none'}" stroke="#e0525e" stroke-width="2.5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - h * 100}"/>
    ${h < 1 ? `<g transform="translate(${lx} 14) rotate(-20)">${PEN('#e0525e')}</g><g transform="translate(${rx} 14) scale(-1 1) rotate(-20)">${PEN('#3a7bd5')}</g>` : ''}`;
}
document.querySelectorAll('#sJoin .prog').forEach(s => drawProg(s, .25));
document.querySelectorAll('#sPortrait .prog').forEach(s => drawProg(s, .6));
(function loopProg(ts) {
  const s = document.querySelector('#sMatch .prog');
  if ($('sMatch').classList.contains('on')) drawProg(s, ((ts / 1000) % 4) / 3.3 > 1 ? 1 : ((ts / 1000) % 4) / 3.3);
  requestAnimationFrame(loopProg);
})(0);

/* ---------- a drawing pad on any svg with a viewBox ---------- */
function makePad(svg, opts) {
  let cur = null;
  const P = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(q.x), Math.round(q.y)]; };
  svg.addEventListener('pointerdown', e => {
    if (opts.locked && opts.locked()) return;
    svg.setPointerCapture(e.pointerId);
    const pt = P(e), c = opts.color(), w = opts.width;
    cur = { pts: [pt], c, w, path: el('path', { stroke: c, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: dOf([pt]) }) };
    (opts.target || svg).appendChild(cur.path);
    opts.onStart && opts.onStart(cur, pt);
  });
  svg.addEventListener('pointermove', e => {
    if (!cur) return; const pt = P(e), l = cur.pts[cur.pts.length - 1];
    if (Math.abs(pt[0] - l[0]) + Math.abs(pt[1] - l[1]) < 2) return;
    cur.pts.push(pt); cur.path.setAttribute('d', dOf(cur.pts));
    opts.onMove && opts.onMove(cur, pt);
  });
  const end = () => { if (!cur) return; opts.onEnd && opts.onEnd(cur); cur = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
}

/* ================= profile ================= */
const params = new URLSearchParams(location.search);
const withId = (params.get('with') || '').replace(/[^a-f0-9]/g, '').slice(0, 12);
let me = JSON.parse(localStorage.getItem('scribble.me') || 'null') || { name: '', kiez: 'St. Pauli', paper: '#f4ecdc', portrait: [] };
const save = () => localStorage.setItem('scribble.me', JSON.stringify(me));

// join screen
$('nameIn').value = me.name;
$('kiezPills').innerHTML = KIEZE.map(k => `<button class="pill sk${k === me.kiez ? ' sel' : ''}">${k}</button>`).join('');
$('kiezPills').onclick = e => { const b = e.target.closest('.pill'); if (!b) return; document.querySelectorAll('#kiezPills .pill').forEach(x => x.classList.toggle('sel', x === b)); me.kiez = b.textContent; };
$('papers').innerHTML = PAPERS.map(([n, c]) => `<button class="paperbtn${c === me.paper ? ' sel' : ''}" style="background:${c}" data-c="${c}" title="${n}"></button>`).join('');
$('papers').onclick = e => { const b = e.target.closest('.paperbtn'); if (!b) return; document.querySelectorAll('.paperbtn').forEach(x => x.classList.toggle('sel', x === b)); me.paper = b.dataset.c; $('pframe').style.background = me.paper; };
const nameOk = () => $('joinNext').classList.toggle('off', !$('nameIn').value.trim());
$('nameIn').addEventListener('input', nameOk); nameOk();
$('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinNext').click(); });
$('joinNext').onclick = () => {
  me.name = $('nameIn').value.trim().slice(0, 20); save();
  if (me.portrait.length) startMatching(); else { $('pframe').style.background = me.paper; show('sPortrait'); }
};

// 15-second self-portrait
let pColor = COLORS[0], pLeft = 15, pTimer = null, pDone = false, portrait = [];
$('pcolors').innerHTML = COLORS.map((c, i) => `<button class="sw${i ? '' : ' sel'}" style="background:${c}" data-c="${c}"></button>`).join('');
$('pcolors').onclick = e => { const b = e.target.closest('.sw'); if (!b) return; pColor = b.dataset.c; document.querySelectorAll('#pcolors .sw').forEach(x => x.classList.toggle('sel', x === b)); };
makePad($('ppad'), {
  width: 5, color: () => pColor, locked: () => pDone,
  onStart: () => {
    if (pTimer) return;
    $('pNext').textContent = 'Drawing…'; $('pNext').classList.add('off');
    pTimer = setInterval(() => {
      $('pnum').textContent = --pLeft;
      if (pLeft <= 0) { clearInterval(pTimer); pDone = true; $('pnum').textContent = '✓'; $('pNext').textContent = 'Masterpiece. Next →'; $('pNext').classList.remove('off'); }
    }, 1000);
  },
  onEnd: s => portrait.push({ c: s.c, pts: s.pts }),
});
$('pNext').onclick = () => { me.portrait = portrait.slice(0, 80); save(); startMatching(); };

function renderStrokes(target, list, w) {
  target.innerHTML = '';
  (Array.isArray(list) ? list : []).slice(0, 80).forEach(s => {
    const pts = cleanPts(s?.pts, 1000); if (!pts.length) return;
    target.appendChild(el('path', { d: dOf(pts), stroke: okColor(s.c), 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  });
}
function avatar(box, person) {
  box.innerHTML = ''; box.style.background = person.paper || '#f4ecdc';
  const s = el('svg', { viewBox: '0 0 250 250' }); box.appendChild(s);
  if (person.portrait && person.portrait.length) renderStrokes(s, person.portrait, 6);
  else { const t = el('text', { x: 125, y: 160, 'text-anchor': 'middle', 'font-size': 120, fill: '#2b2622', 'font-family': 'Chalkboard SE, cursive' }); t.textContent = (person.name || '?')[0].toUpperCase(); s.appendChild(t); }
}

/* ================= connection ================= */
let ws, myId = null, state = 'idle', wantLook = false;
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => {
    $('conn').classList.remove('on');
    if (!wantLook) return;
    sendJoin();
    if (state === 'ended') againLost('The connection dropped, so this canvas is closed.');
    else if (state !== 'drawing') look();
  };
  ws.onclose = () => {
    $('conn').classList.add('on');
    if (state === 'drawing') partnerLeft('gone');
    setTimeout(connect, 1500);
  };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } handle(m); };
}
const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
function sendJoin() { send({ t: 'join', name: me.name, kiez: me.kiez, paper: me.paper, portrait: me.portrait, with: withId }); }
function look() { state = 'waiting'; send({ t: 'look', doodle }); }

/* ================= matching ================= */
let doodle = [], hinting = true;
makePad($('mpad'), {
  width: 4, color: () => '#2b2622',
  onStart: () => { if (hinting) { hinting = false; $('hintG').remove(); } },
  onEnd: s => { doodle.push({ c: '#2b2622', pts: s.pts }); send({ t: 'doodle', doodle }); },
});
// spiral hint: a pencil draws a spiral until you touch the pad
(function () {
  const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * 6 * Math.PI, r = 4 + 50 * i / 120; pts.push([150 + r * Math.cos(t), 200 + r * Math.sin(t) * .9]); }
  $('hintLine').setAttribute('d', 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L'));
  const line = $('hintLine'), L = line.getTotalLength(); line.style.strokeDasharray = L;
  const t0 = performance.now();
  (function f(now) {
    if (!hinting) return;
    const t = ((now - t0) / 1000) % 3.6, k = Math.min(t / 2.6, 1);
    line.style.strokeDashoffset = L * (1 - k);
    const p = line.getPointAtLength(L * k); $('hintPen').setAttribute('transform', `translate(${p.x} ${p.y}) rotate(-35)`);
    $('hintG').style.opacity = t > 3 ? Math.max(0, 1 - (t - 3) / .6) : 1;
    requestAnimationFrame(f);
  })(t0);
})();

function startMatching() {
  show('sMatch'); wantLook = true;
  if (withId) { $('mTitle').textContent = 'Your friend is waiting. Doodle something!'; $('lookTxt').textContent = 'connecting you two…'; $('inviteBtn').classList.add('hidden'); $('inviteHint').classList.add('hidden'); }
  if (!ws) connect(); else if (ws.readyState === 1) { sendJoin(); look(); }
}
$('inviteBtn').onclick = async () => {
  if (!myId) return;
  const url = `${location.origin}/?with=${myId}`;
  const text = `${me.name} wants to draw with you ✏️ Open this and we land on one canvas:`;
  try { if (navigator.share) { await navigator.share({ title: 'Come draw with me', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copied. Send it to a friend!'); } catch { prompt('Send this link to a friend:', url); }
};

/* ================= the shared canvas ================= */
const svg = $('canvas'), G = $('strokes');
let partner = null, color = COLORS[0], strokes = new Map(), order = [], mine = [], seq = 0, msgs = [], startedAt = 0, prompts = [], promptI = 0, unread = 0;

$('tools').innerHTML = COLORS.map((c, i) => `<button style="background:${c}" data-c="${c}" class="${i ? '' : 'sel'}"></button>`).join('') + LOCKED.map(c => `<button style="background:${c}" class="lock" data-lock="1"></button>`).join('');
$('tools').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lock) { toast('More colors come with the paid version 💜'); return; }
  color = b.dataset.c; document.querySelectorAll('#tools button').forEach(x => x.classList.toggle('sel', x === b));
};

function addStroke(id, who, c, w, pts) {
  const s = { id, who, c, w, pts, el: el('path', { stroke: c, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: dOf(pts) }) };
  G.appendChild(s.el); strokes.set(id, s); order.push(id); return s;
}
function addSticker(id, who, n, x, y, r) {
  const im = el('image', { href: `assets/stickers/${n}.png`, width: 150, height: 150, x: x - 75, y: y - 75, transform: `rotate(${r} ${x} ${y})` });
  im.style.animation = 'pop .35s';
  G.appendChild(im); strokes.set(id, { id, who, sticker: n, x, y, r, el: im }); order.push(id);
}
function removeItem(id) { const s = strokes.get(id); if (s) { s.el.remove(); strokes.delete(id); order = order.filter(x => x !== id); } }

// my drawing → partner
let pend = null, flushT = null, curT = 0;
function flush() { if (pend && pend.pts.length) { send({ t: 'p', id: pend.id, pts: pend.pts }); pend.pts = []; } flushT = null; }
makePad(svg, {
  width: 9, color: () => color, target: G, locked: () => state !== 'drawing',
  onStart: (cur, pt) => {
    cur.path.remove(); const id = `${myId}-${++seq}`; const s = addStroke(id, 'me', cur.c, cur.w, cur.pts); cur.path = s.el; cur.id = id;
    mine.push(id); pend = { id, pts: [] }; send({ t: 's', id, c: cur.c, w: cur.w, pt });
  },
  onMove: (cur, pt) => {
    strokes.get(cur.id).pts = cur.pts; pend.pts.push(pt); if (!flushT) flushT = setTimeout(flush, 40);
    const now = Date.now(); if (now - curT > 60) { curT = now; send({ t: 'cur', x: pt[0], y: pt[1] }); }
  },
  onEnd: cur => { flush(); send({ t: 'e', id: cur.id }); },
});
$('undo').onclick = () => { const id = mine.pop(); if (!id) return; removeItem(id); send({ t: 'undo', id }); };

// partner cursor
let curHide = null;
function showCursor(x, y) {
  const r = svg.getScreenCTM(); if (!r) return;
  const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(r);
  const c = $('cursor'); c.style.display = 'block'; c.style.transform = `translate(${q.x}px, ${q.y}px)`;
  clearTimeout(curHide); curHide = setTimeout(() => c.style.display = 'none', 1500);
}

// stickers
$('stgrid').innerHTML = STICKERS.map(n => `<button data-n="${n}"><img src="assets/stickers/${n}.png" alt="${n}"></button>`).join('');
$('stkBtn').onclick = () => openSheet('stkSheet');
$('stgrid').onclick = e => {
  const b = e.target.closest('button'); if (!b || state !== 'drawing') return;
  const n = b.dataset.n, id = `${myId}-${++seq}`, x = 250 + Math.round(Math.random() * 500), y = 600 + Math.round(Math.random() * 700), r = Math.round(Math.random() * 40 - 20);
  addSticker(id, 'me', n, x, y, r); mine.push(id); send({ t: 'stk', id, n, x, y, r }); closeSheets();
};
function openSheet(id) { closeSheets(); $(id).classList.add('open'); }
function closeSheets() { document.querySelectorAll('.sheet').forEach(s => s.classList.remove('open')); $('reasons').classList.remove('open'); }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheets);

// prompts
function setPrompt(i) { promptI = i; $('promptN').textContent = `PROMPT ${i % prompts.length + 1} / ${prompts.length}`; $('promptTxt').textContent = prompts[i % prompts.length]; }
$('prompt').onclick = () => { setPrompt((promptI + 1) % prompts.length); send({ t: 'prompt', i: promptI }); };

// chat
function addMsg(who, text) {
  msgs.push([who, text]);
  const b = document.createElement('div'); b.className = 'bubble' + (who === 'me' ? ' mine' : ''); b.textContent = text; $('chatList').appendChild(b);
  $('chatList').scrollTop = 1e6;
  if (!$('chat').classList.contains('open')) {
    $('lastRow').classList.remove('hidden');
    $('lastBubble').className = 'bubble pop' + (who === 'me' ? ' mine' : ''); $('lastTxt').textContent = text;
    $('lastAv').style.visibility = who === 'me' ? 'hidden' : 'visible';
    if (who !== 'me') unread++;
    $('more').textContent = msgs.length > 1 ? `+${msgs.length - 1}` : '';
  }
}
$('lastBubble').onclick = () => { $('chat').classList.add('open'); $('lastRow').classList.add('hidden'); unread = 0; $('chatList').scrollTop = 1e6; };
$('chatClose').onclick = () => { $('chat').classList.remove('open'); if (msgs.length) $('lastRow').classList.remove('hidden'); };
$('chatForm').onsubmit = e => { e.preventDefault(); const v = $('chatIn').value.trim(); if (!v) return; $('chatIn').value = ''; addMsg('me', v); send({ t: 'chat', text: v }); };
let typT = 0; $('chatIn').addEventListener('input', () => { const n = Date.now(); if (n - typT > 1500) { typT = n; send({ t: 'typing' }); } });
// tap empty space above the chat to go back to drawing
$('chat').addEventListener('pointerdown', e => { if (e.target === $('chat')) $('chatClose').click(); });
// a little speech button when there are no messages yet
function chatHint() { if (!msgs.length) { $('lastRow').classList.remove('hidden'); $('lastBubble').className = 'bubble mine'; $('lastTxt').textContent = 'say hi 👋'; $('lastAv').style.visibility = 'hidden'; } }

// timer
setInterval(() => { if (state !== 'drawing') return; const s = Math.floor((Date.now() - startedAt) / 1000); $('timer').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 1000);

// profile sheet, leave, block, report
$('whoBtn').onclick = () => { if (!partner) return; $('profName').textContent = partner.name; $('profKiez').textContent = partner.kiez ? '📍 ' + partner.kiez : ''; avatar($('profAv'), partner); openSheet('profSheet'); };
$('xBtn').onclick = () => $('leave').classList.toggle('open');
$('lvNo').onclick = () => $('leave').classList.remove('open');
$('lvYes').onclick = $('aLeave').onclick = () => { closeSheets(); $('leave').classList.remove('open'); send({ t: 'leave' }); ended('me'); };
$('aBlock').onclick = () => { send({ t: 'block' }); closeSheets(); toast(`${partner?.name || 'They'} is blocked. You won't meet again.`); backToMatching(); };
$('aReport').onclick = () => $('reasons').classList.toggle('open');
$('rSend').onclick = () => { const r = document.querySelector('#reasons input:checked'); send({ t: 'report', reason: r ? r.value : 'other' }); closeSheets(); toast('Thanks. We look at every report.'); backToMatching(); };

function ended(by) {
  state = 'ended'; $('cursor').style.display = 'none'; $('chat').classList.remove('open'); $('leave').classList.remove('open'); closeSheets();
  const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
  $('endTitle').textContent = by === 'me' ? 'Pen down ✏️' : by === 'gone' ? `${partner?.name || 'They'} got disconnected` : `${partner?.name || 'They'} put the pen down`;
  $('endSub').textContent = `You drew together for ${mins} min.`;
  $('againQ').textContent = `Draw with ${partner?.name || 'them'} again?`;
  clearTimeout(againT);
  $('again').textContent = 'Draw again 💘'; $('again').classList.remove('off', 'hidden');
  $('letbe').textContent = 'Let it be'; $('letbe').classList.add('ghost');
  $('againNote').textContent = 'They only find out if you both say yes.';
  $('ended').classList.add('open');
  if (by === 'gone') againLost(`${partner?.name || 'They'} got disconnected.`);
  saveToSketchbook();
}
function partnerLeft(reason) { if (state === 'drawing') ended(reason === 'gone' ? 'gone' : 'them'); }
let againT = null;
$('again').onclick = () => {
  send({ t: 'again' });
  $('again').classList.add('off'); $('again').innerHTML = '<span class="dots">Waiting</span>';
  $('againNote').textContent = `Asked ${partner?.name || 'them'}. Fingers crossed 🤞`;
  $('letbe').textContent = 'Stop waiting';
  clearTimeout(againT);
  againT = setTimeout(() => againLost(`${partner?.name || 'They'} didn't answer this time.`), 45000);
};
$('letbe').onclick = () => { send({ t: 'letbe' }); backToMatching(); };
// the canvas can't be continued: hide "draw again", leave one clear way forward
function againLost(why) {
  clearTimeout(againT);
  if (!$('ended').classList.contains('open')) return;
  $('again').classList.add('hidden');
  $('againQ').textContent = why;
  $('againNote').textContent = '';
  $('letbe').textContent = 'Find someone new →';
  $('letbe').classList.remove('ghost');
}
function backToMatching() {
  clearTimeout(againT);
  $('ended').classList.remove('open'); $('tl').classList.remove('open');
  doodle = []; $('mpad').querySelectorAll('path').forEach(p => { if (!p.closest('#hintG')) p.remove(); });
  $('mTitle').textContent = "Doodle what's on your mind"; $('lookTxt').textContent = 'looking for a pencil…';
  show('sMatch'); look();
}

// keep the last few canvases on this phone
function saveToSketchbook() {
  try {
    const book = JSON.parse(localStorage.getItem('scribble.book') || '[]');
    book.unshift({ with: partner?.name, at: Date.now(), items: order.map(id => { const s = strokes.get(id); return s.sticker ? { n: s.sticker, x: s.x, y: s.y, r: s.r } : { c: s.c, w: s.w, pts: s.pts, who: s.who }; }) });
    localStorage.setItem('scribble.book', JSON.stringify(book.slice(0, 10)));
  } catch {}
}

function startCanvas(m) {
  partner = { name: String(m.partner?.name || 'pencil').slice(0, 20), kiez: String(m.partner?.kiez || '').slice(0, 24), paper: PAPERS.some(p => p[1] === m.partner?.paper) ? m.partner.paper : '#f4ecdc', portrait: m.partner?.portrait };
  G.innerHTML = ''; strokes.clear(); order = []; mine = []; msgs = []; unread = 0; $('chatList').innerHTML = '';
  $('lastRow').classList.add('hidden'); $('ended').classList.remove('open'); $('tl').classList.remove('open');
  $('paper').style.setProperty('--paper-them', partner.paper); $('paper').style.setProperty('--paper-me', me.paper);
  $('pName').textContent = partner.name; $('pKiez').textContent = partner.kiez ? '📍 ' + partner.kiez : ''; $('curName').textContent = partner.name;
  avatar($('pAv'), partner); avatar($('lastAv'), partner);
  prompts = Array.isArray(m.prompts) && m.prompts.length ? m.prompts.map(p => String(p).slice(0, 80)) : ['Draw anything']; setPrompt(num(m.prompt, 0, 99));
  startedAt = Date.now(); state = 'drawing';
  // their surprise doodle shows first, then fades
  const sp = $('surprise'); sp.style.transition = 'none'; sp.style.opacity = 1; renderStrokes(sp, m.surprise, 4);
  sp.setAttribute('transform', 'translate(140 420) scale(2.4)');
  if (sp.children.length) toast(`${partner.name} doodled this while waiting`, 3000);
  setTimeout(() => { sp.style.transition = 'opacity 1.6s'; sp.style.opacity = 0; }, 3200);
  setTimeout(() => { sp.innerHTML = ''; }, 5200);
  show('sDraw'); chatHint();
  if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
}

/* ================= messages from the server ================= */
function handle(m) {
  switch (m.t) {
    case 'hi': myId = m.id; break;
    case 'waiting': case 'online': {
      const n = num(m.n, 0, 9999);
      $('online').textContent = n > 1 ? `${n} pencils are online right now` : withId ? '' : "You're the only pencil here right now";
      break;
    }
    case 'matched': startCanvas(m); break;
    case 's': { if (state !== 'drawing' || strokes.has(m.id)) break; addStroke(String(m.id).slice(0, 40), 'them', okColor(m.c), num(m.w, 2, 30), cleanPts([m.pt], 1000)); break; }
    case 'p': { const s = strokes.get(m.id); if (!s || s.sticker) break; s.pts.push(...cleanPts(m.pts, 1000)); s.el.setAttribute('d', dOf(s.pts)); const l = s.pts[s.pts.length - 1]; if (l) showCursor(l[0], l[1]); break; }
    case 'cur': showCursor(num(m.x, 0, 1000), num(m.y, 0, 1800)); break;
    case 'undo': { const s = strokes.get(m.id); if (s && s.who === 'them') removeItem(m.id); break; }
    case 'stk': { if (state === 'drawing' && STICKERS.includes(m.n)) addSticker(String(m.id).slice(0, 40), 'them', m.n, num(m.x, 0, 1000), num(m.y, 0, 1800), num(m.r, -45, 45)); break; }
    case 'prompt': setPrompt(num(m.i, 0, 99)); break;
    case 'chat': addMsg('them', String(m.text || '').slice(0, 300)); $('typing').textContent = ''; break;
    case 'typing': $('typing').textContent = `${partner?.name} is typing…`; clearTimeout(handle.ty); handle.ty = setTimeout(() => $('typing').textContent = '', 2500); break;
    case 'ended': partnerLeft(m.reason); break;
    case 'again-asked': if (state === 'ended' && !$('again').classList.contains('off')) $('againNote').textContent = `${partner?.name} wants to draw again! 💘`; break;
    case 'again-no': if (state === 'ended') againLost(`${partner?.name || 'They'} let it be. No worries.`); break;
  }
}

/* ================= timelapse + export ================= */
const tl = { run: null };
function qr(svgEl, seed) {
  let x = seed || 7; const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647; let h = '';
  for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) { if ((i < 8 && j < 8) || (i < 8 && j > 12) || (i > 12 && j < 8)) continue; if (rnd() > .5) h += `<rect x="${j}" y="${i}" width="1" height="1" fill="#2b2622"/>`; }
  const f = (ox, oy) => h += `<rect x="${ox}" y="${oy}" width="7" height="7" fill="#2b2622"/><rect x="${ox + 1}" y="${oy + 1}" width="5" height="5" fill="#fffdf6"/><rect x="${ox + 2}" y="${oy + 2}" width="3" height="3" fill="#2b2622"/>`;
  f(0, 0); f(14, 0); f(0, 14); svgEl.setAttribute('viewBox', '0 0 21 21'); svgEl.innerHTML = h;
}
function bbox() {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const id of order) { const s = strokes.get(id); const pts = s.sticker ? [[s.x - 75, s.y - 75], [s.x + 75, s.y + 75]] : s.pts; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
  if (x0 > x1) return [0, 0, 1000, 1800];
  const pad = 40; return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2];
}
function openTimelapse() {
  $('tl').classList.add('open');
  $('tlcard').style.background = `linear-gradient(170deg, ${partner?.paper || '#f4ecdc'} 8%, ${me.paper} 92%)`;
  $('tlTop').textContent = `drew this with ${partner?.name || 'a stranger'}${me.kiez && me.kiez !== 'elsewhere' ? ' in ' + me.kiez : ''} ✏️`;
  $('tlUrl').textContent = location.host; qr($('qr'), 11);
  playTimelapse();
}
function playTimelapse() {
  const g = document.querySelector('#tlsvg .tlg'); g.innerHTML = '';
  const [x, y, w, h] = bbox(); $('tlsvg').setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  const items = order.map(id => { const s = strokes.get(id); const c = s.el.cloneNode(true); c.style.animation = 'none'; g.appendChild(c); if (!s.sticker) { c._L = c.getTotalLength(); c.style.strokeDasharray = c._L; c.style.strokeDashoffset = c._L; } else c.style.opacity = 0; return c; });
  const run = tl.run = {}; let i = 0, t0 = null;
  (function step(ts) {
    if (tl.run !== run) return; const it = items[i];
    if (!it) return;
    if (it._L === undefined) { it.style.opacity = 1; i++; return requestAnimationFrame(step); }
    t0 ??= ts; const k = Math.min((ts - t0) / Math.max(120, Math.min(900, it._L * 1.2)), 1);
    it.style.strokeDashoffset = it._L * (1 - k);
    if (k >= 1) { i++; t0 = null; }
    requestAnimationFrame(step);
  })(performance.now());
}
$('tlOpen').onclick = openTimelapse;
$('tlReplay').onclick = playTimelapse;
$('tlClose').onclick = () => { tl.run = null; $('tl').classList.remove('open'); };

// render a 1080×1920 PNG for Stories
const stickerData = {};
async function stickerURL(n) {
  if (stickerData[n]) return stickerData[n];
  const b = await (await fetch(`assets/stickers/${n}.png`)).blob();
  return stickerData[n] = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
}
async function exportPNG() {
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const gr = x.createLinearGradient(0, 0, W * .2, H); gr.addColorStop(.08, partner?.paper || '#f4ecdc'); gr.addColorStop(.92, me.paper); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const [bx, by, bw, bh] = bbox();
  let inner = '';
  for (const id of order) { const s = strokes.get(id); inner += s.sticker ? `<image href="${await stickerURL(s.sticker)}" x="${s.x - 75}" y="${s.y - 75}" width="150" height="150" transform="rotate(${s.r} ${s.x} ${s.y})"/>` : `<path d="${dOf(s.pts)}" stroke="${s.c}" stroke-width="${s.w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; }
  const svgTxt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bx} ${by} ${bw} ${bh}" width="${W - 120}" height="${H * .62}">${inner}</svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgTxt); await img.decode();
  x.drawImage(img, 60, H * .17, W - 120, H * .62);
  x.fillStyle = '#2b2622'; x.font = '700 58px "Chalkboard SE", "Comic Sans MS", cursive';
  x.fillText(`drew this with ${partner?.name || 'a stranger'}`, 70, 140);
  if (me.kiez && me.kiez !== 'elsewhere') x.fillText(`in ${me.kiez} ✏️`, 70, 215);
  x.font = '700 64px "Chalkboard SE", cursive'; x.fillText('scribble.', 70, H - 130);
  x.font = '34px -apple-system, sans-serif'; x.fillStyle = '#6c6055'; x.fillText(`draw with someone · ${location.host}`, 70, H - 75);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
$('tlSave').onclick = async () => { const b = await exportPNG(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'scribble.png'; a.click(); };
$('tlShare').onclick = async () => {
  const b = await exportPNG(); const f = new File([b], 'scribble.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: `drew this with a stranger ✏️ ${location.origin}` }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  $('tlSave').click();
};

/* ================= start ================= */
if (me.name) $('joinNext').textContent = `Hi ${me.name}, let's go →`;
show('sJoin');
