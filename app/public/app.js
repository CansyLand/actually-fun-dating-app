/* scribble · the whole app as a working prototype
   onboarding → home (Live · Sketchbook · Chats · Me) → doodle while matching → shared canvas → pen down */
'use strict';

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/* ---------------- content ---------------- */
const COLORS = ['#2b2622', '#e0525e', '#3a7bd5', '#f2b134', '#3f9e78'];
const PLUS = ['#b07cf0', '#ff8fb1', '#2ec4b6', '#ff7a1a'];
const ALLC = [...COLORS, ...PLUS];
const PAPERS = [['Cream', '#f4ecdc'], ['Blush', '#f5dcd6'], ['Peach', '#f6e0c8'], ['Butter', '#f3ebc4'], ['Mint', '#d9ebdf'], ['Sky', '#d8e6f0'], ['Lilac', '#e4ddf0'], ['Sage', '#e1e6d3']];
const KIEZE = [['Eimsbüttel', 30, 30], ['Winterhude', 62, 16], ['Schanze', 40, 45], ['St. Georg', 70, 50], ['Altona', 20, 58], ['St. Pauli', 40, 60], ['Ottensen', 10, 70], ['HafenCity', 60, 68], ['Wilhelmsburg', 58, 92], ['elsewhere', 88, 88]];
const TRACKS = [
  { id: 'kerala', t: 'Kerala', a: 'Bonobo', len: 241 }, { id: 'nightcall', t: 'Nightcall', a: 'Kavinsky', len: 258 },
  { id: 'femme', t: "La femme d'argent", a: 'Air', len: 428 }, { id: 'midnight', t: 'Midnight City', a: 'M83', len: 243 },
  { id: 'bloodflows', t: 'Bloodflows', a: 'SOHN', len: 282 }, { id: 'cola', t: 'Cola', a: 'CamelPhat & Elderbrook', len: 239 },
];
const PACKS = {
  basics: { name: 'Basics', free: true, s: ['star', 'red_heart', 'sparkles', 'hot_beverage', 'pencil', 'sun', 'lollipop', 'wrapped_gift'] },
  hamburg: { name: 'Hamburg', s: ['anchor', 'ship', 'sailboat', 'crab', 'fish', 'tropical_fish', 'water_wave', 'ferris_wheel'] },
  kiez: { name: 'Kiez night', s: ['mirror_ball', 'clinking_beer_mugs', 'crescent_moon', 'beach_with_umbrella'] },
  love: { name: 'Love', s: ['rose', 'kiss_mark', 'love_letter'] },
  bad: { name: 'Bad ideas', s: ['clown_face', 'pile_of_poo', 'duck'] },
};
const STICKERS = Object.values(PACKS).flatMap(p => p.s);
const TAGS = ['Illustration', 'Painting', 'Music', 'Photography', 'Tattoo', 'Design', 'Ceramics', 'Writing', 'Film', 'Dance', 'Fashion', 'Street art', 'Just vibes'];
const YEAR = new Date().getFullYear();

/* ---------------- helpers ---------------- */
function toast(t, ms = 2400) { const d = $('toast'); d.textContent = t; d.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => d.classList.remove('on'), ms); }
const TABS = ['sHome', 'sBook', 'sChats', 'sMe'];
let screen = '';
function show(id) {
  screen = id;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  const tab = TABS.includes(id);
  $('tabbar').classList.toggle('on', tab);
  document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
  if (tab) ({ sHome: renderHome, sBook: renderBook, sChats: renderChats, sMe: renderMe })[id]();
  if (id === 'sYear') setTimeout(() => window.initWheel(), 0);
  window.scrollTo(0, 0);
}
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : lo; };
const okColor = c => ALLC.includes(c) ? c : '#2b2622';
const okPaper = c => PAPERS.some(p => p[1] === c) ? c : '#f4ecdc';
const dOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
function cleanPts(pts, max) { return Array.isArray(pts) ? pts.slice(0, 2000).map(p => [num(p?.[0], -50, max + 50), num(p?.[1], -50, max * 2 + 50)]) : []; }
const cover = i => `/mockups/assets/covers/${TRACKS[i]?.id}.jpg`;
const ago = t => { if (!t) return ''; const m = (Date.now() - t) / 60000; return m < 1 ? 'just now' : m < 60 ? `${Math.round(m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'short' }); };
const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

function modal(title, body, buttons) {
  $('modalT').textContent = title; $('modalB').textContent = body;
  const box = $('modalBtns'); box.innerHTML = '';
  buttons.forEach(b => { const x = h('button', 'cta' + (b.ghost ? ' ghost' : ''), b.t); x.onclick = () => { $('modal').classList.remove('open'); b.fn && b.fn(); }; box.appendChild(x); });
  $('modal').classList.add('open');
}
let bannerFn = null;
function banner(person, text, btn, fn) {
  avatar($('bnAv'), person || {}); $('bnTxt').textContent = text; $('bnGo').textContent = btn; bannerFn = fn;
  $('banner').classList.add('on'); clearTimeout(banner.t); banner.t = setTimeout(() => $('banner').classList.remove('on'), 12000);
}
$('bnGo').onclick = () => { $('banner').classList.remove('on'); bannerFn && bannerFn(); };
$('bnX').onclick = () => $('banner').classList.remove('on');

/* hand-drawn "boil": swap between three rough filters */
const boil = ['', 'boil-b', 'boil-c']; let bi = 0;
setInterval(() => { document.body.classList.remove('boil-b', 'boil-c'); bi = (bi + 1) % 3; if (boil[bi]) document.body.classList.add(boil[bi]); }, 160);

/* two little pencils drawing towards each other, ending in a heart */
const PEN = tip => `<rect x="-26" y="-4" width="20" height="8" fill="#f2b134" stroke="#2b2622" stroke-width="1.2"/><rect x="-30" y="-4" width="4" height="8" fill="#e88a9a"/><path d="M-6 -4 L4 0 L-6 4 Z" fill="#e8c9a0" stroke="#2b2622" stroke-width="1.2"/><path d="M0 -1.5 L4 0 L0 1.5 Z" fill="${tip}"/>`;
function drawProg(svg, frac) {
  const W = 270, mid = W / 2, half = mid - 14, a = Math.min(frac / .8, 1), hk = Math.max(0, (frac - .8) / .2);
  const wave = (x0, dir, n) => { let d = `M${x0} 14`; for (let i = 1; i <= n; i++) d += ` L${x0 + dir * i * 3} ${14 + Math.sin(i * .7) * 4}`; return d; };
  const n = Math.floor(half / 3 * a), lx = 4 + n * 3, rx = W - 4 - n * 3;
  svg.innerHTML = `<path d="${wave(4, 1, n)}" stroke="#e0525e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="${wave(W - 4, -1, n)}" stroke="#3a7bd5" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M${mid} 24 C ${mid - 16} 12, ${mid - 12} 0, ${mid} 8 C ${mid + 12} 0, ${mid + 16} 12, ${mid} 24" fill="${hk > .9 ? '#e0525e' : 'none'}" stroke="#e0525e" stroke-width="2.5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - hk * 100}"/>
    ${hk < 1 ? `<g transform="translate(${lx} 14) rotate(-20)">${PEN('#e0525e')}</g><g transform="translate(${rx} 14) scale(-1 1) rotate(-20)">${PEN('#3a7bd5')}</g>` : ''}`;
}
document.querySelectorAll('.prog[data-f]').forEach(s => drawProg(s, Number(s.dataset.f)));
(function loopProg(ts) {
  if (screen === 'sMatch') { const k = ((ts / 1000) % 4) / 3.3; drawProg(document.querySelector('#sMatch .prog'), Math.min(1, k)); }
  requestAnimationFrame(loopProg);
})(0);

/* a drawing pad on any svg with a viewBox */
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
function renderStrokes(target, list, w) {
  target.innerHTML = '';
  (Array.isArray(list) ? list : []).slice(0, 80).forEach(s => {
    const pts = cleanPts(s?.pts, 1000); if (!pts.length) return;
    target.appendChild(el('path', { d: dOf(pts), stroke: okColor(s.c), 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  });
}
function avatar(box, person) {
  box.innerHTML = ''; box.style.background = okPaper(person.paper);
  const s = el('svg', { viewBox: '0 0 250 250' }); box.appendChild(s);
  if (person.portrait && person.portrait.length) renderStrokes(s, person.portrait, 6);
  else { const t = el('text', { x: 125, y: 165, 'text-anchor': 'middle', 'font-size': 120, fill: '#2b2622', 'font-family': 'Chalkboard SE, cursive' }); t.textContent = (person.name || '?')[0].toUpperCase(); s.appendChild(t); }
}
const okPhoto = p => typeof p === 'string' && p.startsWith('data:image/jpeg;base64,') ? p : '';

/* ================= profile ================= */
const params = new URLSearchParams(location.search);
let uid = localStorage.getItem('scribble.uid');
if (!/^[a-f0-9]{24}$/.test(uid || '')) { uid = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('scribble.uid', uid); }
let withId = (params.get('with') || '').replace(/[^a-f0-9]/g, '').slice(0, 32);
if (withId === uid) withId = '';
if (params.has('with')) history.replaceState(null, '', '/');
const DEF = { name: '', kiez: '', paper: '#f4ecdc', portrait: [], photo: '', year: 0, gender: '', seeking: '', anthem: -1, tags: [], invisible: false, done: false };
let me = { ...DEF, ...(JSON.parse(localStorage.getItem('scribble.me') || 'null') || {}) };
if (me.name && me.done === undefined) me.done = true;
const save = () => { try { localStorage.setItem('scribble.me', JSON.stringify(me)); } catch { toast('Your phone is out of space for the photo'); } };
let acct = { packs: [], sub: false, gifts: [] }, friends = [], onlineN = 0, kiezN = {};
const hasPack = p => PACKS[p]?.free || acct.sub || acct.packs.includes(p);

/* ================= onboarding ================= */
const ONB = ['sStart', 'sYear', 'sKiez', 'sPaper', 'sPortrait', 'sPhoto', 'sAnthem'];
let editing = false;
function nextFrom(id) {
  save(); sendJoin();
  if (editing) { stopEditing(); toast('Saved ✓'); show('sMe'); return; }
  show(ONB[ONB.indexOf(id) + 1]);
}
function edit(id) { editing = true; document.body.classList.add('editing'); show(id); }
function stopEditing() {
  editing = false; document.body.classList.remove('editing');
  $('kiezNext').textContent = me.kiez ? `${me.kiez} it is →` : 'Next →'; syncPaper(); $('anthemNext').textContent = "Show me who's out there →";
}
// leave an edit without saving
$('editX').onclick = () => { me = { ...DEF, ...JSON.parse(localStorage.getItem('scribble.me')) }; stopEditing(); clearInterval(pTimer); show('sMe'); };

// 1 · trace the line
(function () {
  const path = $('tracePath'), L = path.getTotalLength(), samples = [];
  for (let i = 0; i <= 50; i++) { const p = path.getPointAtLength(L * i / 50); samples.push([p.x, p.y, false]); }
  let done = false, t0 = performance.now();
  const finish = () => { if (done) return; done = true; $('startBtns').classList.add('on'); $('traceHint').textContent = 'nice line ✨'; path.setAttribute('stroke', '#e0525e'); path.removeAttribute('stroke-dasharray'); $('traceDot').style.display = 'none'; };
  (function dot(now) { if (done) return; const k = ((now - t0) / 2200) % 1; const p = path.getPointAtLength(L * k); $('traceDot').setAttribute('cx', p.x); $('traceDot').setAttribute('cy', p.y); requestAnimationFrame(dot); })(t0);
  makePad($('tracePad'), {
    width: 6, color: () => '#2b2622', target: $('traceInk'),
    onMove: (cur, pt) => { samples.forEach(s => { if (Math.hypot(s[0] - pt[0], s[1] - pt[1]) < 24) s[2] = true; }); if (samples.filter(s => s[2]).length > samples.length * .7) finish(); },
  });
  setTimeout(() => $('startBtns').classList.add('on'), 7000); // never block anyone
})();
$('startGo').onclick = () => nextFrom('sStart');

// 2 · born in + who
(function () {
  const w = $('wheel');
  for (let y = YEAR - 18; y >= 1960; y--) { const b = h('button', 'yr', String(y)); b.dataset.y = y; w.appendChild(b); }
  const pick = () => {
    const mid = w.scrollTop + w.clientHeight / 2; let best = null, bd = 1e9;
    w.querySelectorAll('.yr').forEach(b => { const d = Math.abs(b.offsetTop + b.offsetHeight / 2 - mid); if (d < bd) { bd = d; best = b; } });
    if (!best) return; w.querySelectorAll('.yr').forEach(b => b.classList.toggle('sel', b === best));
    me.year = Number(best.dataset.y); $('ageTxt').textContent = `You're ${YEAR - me.year}. People see your age, never the year.`; yearOk();
  };
  w.addEventListener('scroll', () => { clearTimeout(pick.t); pick.t = setTimeout(pick, 60); });
  w.onclick = e => { const b = e.target.closest('.yr'); if (b) w.scrollTo({ top: b.offsetTop - w.clientHeight / 2 + b.offsetHeight / 2, behavior: 'smooth' }); };
  window.initWheel = () => { const b = w.querySelector(`[data-y="${me.year || 1997}"]`); if (b) w.scrollTop = b.offsetTop - w.clientHeight / 2 + b.offsetHeight / 2; pick(); };
})();
function pillGroup(box, get, set, multi = 0) {
  const sync = () => box.querySelectorAll('.pill').forEach(b => b.classList.toggle('sel', multi ? get().includes(b.dataset.v) : get() === b.dataset.v));
  box.onclick = e => {
    const b = e.target.closest('.pill'); if (!b) return; const v = b.dataset.v;
    if (multi) { const cur = get(); if (cur.includes(v)) set(cur.filter(x => x !== v)); else if (cur.length < multi) set([...cur, v]); else toast(`Pick up to ${multi}`); }
    else set(v);
    sync();
  };
  sync(); return sync;
}
const yearOk = () => $('yearNext').classList.toggle('off', !(me.year && me.gender && me.seeking));
pillGroup($('genderPills'), () => me.gender, v => { me.gender = v; yearOk(); });
pillGroup($('seekPills'), () => me.seeking, v => { me.seeking = v; yearOk(); });
$('yearNext').onclick = () => nextFrom('sYear');

// 3 · kiez map
function renderKiez() {
  const map = $('kiezMap'); map.querySelectorAll('.pin').forEach(p => p.remove());
  KIEZE.forEach(([k, x, y]) => {
    const b = h('button', 'pin' + (me.kiez === k ? ' sel' : '')); b.style.left = x + '%'; b.style.top = y + '%';
    b.append(h('i'), h('span', '', k)); const n = kiezN[k] || 0; if (n) b.appendChild(h('em', '', n));
    b.onclick = () => { me.kiez = k; renderKiez(); $('kiezNext').classList.remove('off'); $('kiezNext').textContent = `${k} it is →`; };
    map.appendChild(b);
  });
  $('kiezNext').classList.toggle('off', !me.kiez);
}
renderKiez();
$('kiezNext').onclick = () => nextFrom('sKiez');

// 4 · paper
$('papers').innerHTML = PAPERS.map(([n, c]) => `<button class="paperbtn" style="background:${c}" data-c="${c}" data-n="${n}" aria-label="${n}"></button>`).join('');
function syncPaper() {
  const p = PAPERS.find(x => x[1] === me.paper) || PAPERS[0];
  document.querySelectorAll('.paperbtn').forEach(b => b.classList.toggle('sel', b.dataset.c === p[1]));
  $('paperPrev').style.background = p[1]; $('pName2').textContent = p[0]; $('paperNext').textContent = `${p[0]} it is →`; $('pframe').style.background = p[1];
}
$('papers').onclick = e => { const b = e.target.closest('.paperbtn'); if (!b) return; me.paper = b.dataset.c; syncPaper(); };
syncPaper();
$('paperNext').onclick = () => { resetPortrait(); nextFrom('sPaper'); };

// 5 · 15-second self-portrait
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
function resetPortrait() {
  clearInterval(pTimer); pTimer = null; pLeft = 15; pDone = false; portrait = [];
  $('ppad').innerHTML = ''; $('pnum').textContent = '15'; $('pNext').textContent = 'Start drawing to begin'; $('pNext').classList.add('off');
}
$('pNext').onclick = () => { me.portrait = portrait.slice(0, 80); nextFrom('sPortrait'); };
$('pSkip').onclick = () => { clearInterval(pTimer); if (portrait.length) me.portrait = portrait.slice(0, 80); nextFrom('sPortrait'); };

// 6 · one photo + name
function syncPhoto() {
  $('ph').style.backgroundImage = me.photo ? `url(${me.photo})` : ''; $('ph').classList.toggle('has', !!me.photo);
  const name = $('nameIn').value.trim();
  $('ageCap').textContent = me.year ? `, ${YEAR - me.year}` : '';
  $('nameHint').style.visibility = name ? 'hidden' : 'visible';
  const b = $('photoNext');
  b.classList.toggle('off', !name);
  b.textContent = !name ? 'Write your name on it' : editing ? 'Save' : me.photo ? 'Looks good →' : 'Next, without a photo →';
}
$('photoIn').onchange = async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try {
    const img = new Image(); img.src = URL.createObjectURL(f); await img.decode();
    const W = 360, H = 450, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), s = Math.max(W / img.width, H / img.height), w = img.width * s, hh = img.height * s;
    x.drawImage(img, (W - w) / 2, (H - hh) / 2, w, hh);
    let q = .75, d = cv.toDataURL('image/jpeg', q); while (d.length > 85000 && q > .3) { q -= .1; d = cv.toDataURL('image/jpeg', q); }
    me.photo = d; syncPhoto();
  } catch { toast("Couldn't read that photo. Try another one."); }
  e.target.value = '';
};
$('nameIn').addEventListener('input', syncPhoto);
$('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('nameIn').blur(); } });
$('photoNext').onclick = () => { me.name = $('nameIn').value.trim().slice(0, 14); nextFrom('sPhoto'); };
$('photoClear').onclick = () => { me.photo = ''; syncPhoto(); };

// 7 · anthem + what you make
function trackRow(i, sel, onClick) {
  const t = TRACKS[i], b = h('button', 'track' + (sel ? ' sel' : ''));
  const c = h('span', 'cov'); c.style.backgroundImage = `url(${cover(i)})`;
  const tx = h('span', 'tt'); tx.append(h('b', '', t.t), h('small', '', t.a));
  b.append(c, tx, h('span', 'chk', sel ? '✓' : '')); b.onclick = onClick; return b;
}
function renderAnthems() {
  const box = $('anthemList'); box.innerHTML = '';
  TRACKS.forEach((_, i) => box.appendChild(trackRow(i, me.anthem === i, () => { me.anthem = me.anthem === i ? -1 : i; renderAnthems(); })));
}
renderAnthems();
$('tagPills').innerHTML = TAGS.map(t => `<button class="pill sk" data-v="${t}">${t}</button>`).join('');
const syncTags = pillGroup($('tagPills'), () => me.tags, v => { me.tags = v; }, 3);
$('anthemNext').onclick = () => {
  if (editing) { nextFrom('sAnthem'); return; }
  me.done = true; save(); sendJoin();
  if (withId) startMatching({ with: withId });
  else { goHome(); toast(`Welcome, ${me.name} ✏️`); }
};

/* ================= connection ================= */
let ws = null, state = 'idle', kicked = false;
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => {
    $('conn').classList.remove('on');
    sendJoin();
    if (state === 'ended') againLost('The connection dropped, so this canvas is closed.');
    else if (state === 'waiting') look();
  };
  ws.onclose = e => {
    if (e.code === 4000) { // the same profile opened in another tab
      kicked = true; if (state === 'drawing') ended('gone');
      state = 'idle';
      modal('Open somewhere else', 'scribble is open in another tab or on another device with this profile.', [{ t: 'Use it here', fn: () => { kicked = false; connect(); goHome(); } }]);
      return;
    }
    $('conn').classList.add('on');
    if (state === 'drawing') ended('gone');
    setTimeout(connect, 1500);
  };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } handle(m); };
}
const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
function sendJoin() {
  if (!me.done && !editing) return;
  send({ t: 'join', uid, name: me.name, kiez: me.kiez, paper: me.paper, portrait: me.portrait, photo: me.photo, year: me.year, gender: me.gender, seeking: me.seeking,
    anthem: me.anthem >= 0 ? { i: me.anthem, title: TRACKS[me.anthem].t, artist: TRACKS[me.anthem].a } : null, tags: me.tags, invisible: me.invisible });
}

/* ================= matching ================= */
let doodle = [], hinting = true, lookWith = null;
makePad($('mpad'), {
  width: 4, color: () => '#2b2622',
  onStart: () => { if (hinting) { hinting = false; $('hintG').style.display = 'none'; } },
  onEnd: s => { doodle.push({ c: '#2b2622', pts: s.pts }); send({ t: 'doodle', doodle }); },
});
// spiral hint: a pencil draws a spiral until you touch the pad
(function () {
  const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * 6 * Math.PI, r = 4 + 50 * i / 120; pts.push([150 + r * Math.cos(t), 200 + r * Math.sin(t) * .9]); }
  $('hintLine').setAttribute('d', 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L'));
  const line = $('hintLine'), L = line.getTotalLength(); line.style.strokeDasharray = L;
  const t0 = performance.now();
  (function f(now) {
    if (hinting) {
      const t = ((now - t0) / 1000) % 3.6, k = Math.min(t / 2.6, 1);
      line.style.strokeDashoffset = L * (1 - k);
      const p = line.getPointAtLength(L * k); $('hintPen').setAttribute('transform', `translate(${p.x} ${p.y}) rotate(-35)`);
      $('hintG').style.opacity = t > 3 ? Math.max(0, 1 - (t - 3) / .6) : 1;
    }
    requestAnimationFrame(f);
  })(t0);
})();
function look() { state = 'waiting'; send({ t: 'look', doodle, with: lookWith }); }
function startMatching(opts = {}) {
  closeSheets(); $('ended').classList.remove('open'); $('tl').classList.remove('open'); $('banner').classList.remove('on');
  lookWith = opts.with || null; withId = '';
  doodle = []; $('mpad').querySelectorAll('path').forEach(p => { if (!p.closest('#hintG')) p.remove(); });
  hinting = true; $('hintG').style.display = '';
  const f = lookWith && friends.find(x => x.uid === lookWith);
  $('mTitle').textContent = f ? `Waiting for ${f.name}…` : lookWith ? 'Your friend is waiting. Doodle something!' : "Doodle what's on your mind";
  $('mSub').textContent = f ? `${f.name} gets a ping. Doodle something for them meanwhile.` : 'Whoever you match with sees it first. Then it\'s gone.';
  $('lookTxt').textContent = lookWith ? 'connecting you two…' : 'looking for a pencil…';
  $('inviteBtn').classList.toggle('hidden', !!lookWith);
  show('sMatch'); state = 'waiting';
  if (me.invisible) toast("You're invisible. Others can't find you, but you can find them.", 3200);
  look();
}
$('stopLook').onclick = () => goHome();
function goHome() {
  clearTimeout(againT); closeSheets();
  $('ended').classList.remove('open'); $('tl').classList.remove('open'); $('leave').classList.remove('open');
  if (state === 'waiting' || state === 'ended') send({ t: 'stop' });
  state = 'idle'; lookWith = null; show('sHome');
}
async function shareInvite() {
  const url = `${location.origin}/?with=${uid}`;
  const text = `${me.name} wants to draw with you ✏️ Open this and we land on one canvas:`;
  try { if (navigator.share) { await navigator.share({ title: 'Come draw with me', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copied. Send it to a friend!'); } catch { prompt('Send this link to a friend:', url); }
}
$('inviteBtn').onclick = shareInvite;
$('homeInvite').onclick = () => { startMatching(); shareInvite(); };
$('chatsInvite').onclick = shareInvite;
$('goMatch').onclick = () => startMatching();

/* ================= the shared canvas ================= */
const svg = $('canvas'), G = $('strokes');
let partner = null, color = COLORS[0], strokes = new Map(), order = [], mine = [], seq = 0, msgs = [], startedAt = 0, prompts = [], promptI = 0, isFriend = false;

function renderTools() {
  const open = acct.sub;
  $('tools').innerHTML = COLORS.map(c => `<button style="background:${c}" data-c="${c}" class="${c === color ? 'sel' : ''}"></button>`).join('')
    + PLUS.map(c => `<button style="background:${c}" data-c="${c}" class="${open ? '' : 'lock'}${c === color ? ' sel' : ''}"></button>`).join('');
}
renderTools();
$('tools').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('lock')) { openPay('me'); return; }
  color = b.dataset.c; renderTools();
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
    cur.path.remove(); const id = `${uid.slice(0, 6)}-${++seq}`; const s = addStroke(id, 'me', cur.c, cur.w, cur.pts); cur.path = s.el; cur.id = id;
    mine.push(id); pend = { id, pts: [] }; send({ t: 's', id, c: cur.c, w: cur.w, pt });
  },
  onMove: (cur, pt) => {
    strokes.get(cur.id).pts = cur.pts; pend.pts.push(pt); if (!flushT) flushT = setTimeout(flush, 40);
    const now = Date.now(); if (now - curT > 60) { curT = now; send({ t: 'cur', x: pt[0], y: pt[1] }); }
  },
  onEnd: cur => { flush(); send({ t: 'e', id: cur.id }); },
});
$('undo').onclick = () => { const id = mine.pop(); if (!id) return; removeItem(id); send({ t: 'undo', id }); };

let curHide = null;
function showCursor(x, y) {
  const r = svg.getScreenCTM(); if (!r) return;
  const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(r);
  const c = $('cursor'); c.style.display = 'block'; c.style.transform = `translate(${q.x}px, ${q.y}px)`;
  clearTimeout(curHide); curHide = setTimeout(() => c.style.display = 'none', 1500);
}

// sheets
function openSheet(id) { closeSheets(); $(id).classList.add('open'); $('scrim').classList.add('on'); }
function closeSheets() { document.querySelectorAll('.sheet').forEach(s => s.classList.remove('open')); $('reasons').classList.remove('open'); $('profMain').classList.remove('hidden'); $('scrim').classList.remove('on'); }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheets);
$('scrim').onclick = closeSheets;

// stickers, in packs
let packOpen = 'basics';
function renderStickers() {
  $('packTabs').innerHTML = '';
  Object.entries(PACKS).forEach(([k, p]) => {
    const b = h('button', k === packOpen ? 'on' : '', (hasPack(k) ? '' : '🔒 ') + p.name);
    b.onclick = () => { packOpen = k; renderStickers(); }; $('packTabs').appendChild(b);
  });
  const own = hasPack(packOpen), g = $('stgrid'); g.innerHTML = ''; g.classList.toggle('locked', !own);
  PACKS[packOpen].s.forEach(n => { const b = h('button'); b.dataset.n = n; const i = h('img'); i.src = `assets/stickers/${n}.png`; i.alt = n.replace(/_/g, ' '); b.appendChild(i); g.appendChild(b); });
  $('packBuy').classList.toggle('hidden', own);
  $('packBuy').textContent = `Unlock ${PACKS[packOpen].name} · 1,99 €`;
}
$('stkBtn').onclick = () => { renderStickers(); openSheet('stkSheet'); };
$('stgrid').onclick = e => {
  const b = e.target.closest('button'); if (!b || state !== 'drawing') return;
  if (!hasPack(packOpen)) { openPay('me', packOpen); return; }
  const n = b.dataset.n, id = `${uid.slice(0, 6)}-${++seq}`, x = 250 + Math.round(Math.random() * 500), y = 600 + Math.round(Math.random() * 700), r = Math.round(Math.random() * 40 - 20);
  addSticker(id, 'me', n, x, y, r); mine.push(id); send({ t: 'stk', id, n, x, y, r }); closeSheets();
};
$('packBuy').onclick = () => openPay('me', packOpen);

// paywall + gifts
let payPack = null, plan = 'year', giftPack = 'hamburg';
function openPay(mode, pack) {
  payPack = pack && !PACKS[pack]?.free ? pack : null;
  $('planPack').classList.toggle('hidden', !payPack);
  if (payPack) { $('planPackS').textContent = `Only the ${PACKS[payPack].name} stickers, yours forever`; setPlan('pack'); } else setPlan('year');
  $('payPreview').innerHTML = PLUS.map(c => `<i style="background:${c}"></i>`).join('') + (payPack ? PACKS[payPack].s : ['ship', 'mirror_ball', 'rose', 'duck']).slice(0, 4).map(n => `<img src="assets/stickers/${n}.png" alt="">`).join('');
  document.querySelector('[data-pay="gift"]').classList.toggle('hidden', !(state === 'drawing' && partner));
  setPayMode(mode);
  openSheet('paySheet');
}
function setPlan(p) { plan = p; document.querySelectorAll('.plan').forEach(b => b.classList.toggle('sel', b.dataset.plan === p)); $('payBuy').textContent = acct.sub && p !== 'pack' ? "You're already on scribble+ 💜" : 'Continue'; $('payBuy').classList.toggle('off', acct.sub && p !== 'pack'); }
document.querySelectorAll('.plan').forEach(b => b.onclick = () => setPlan(b.dataset.plan));
function setPayMode(m) {
  document.querySelectorAll('[data-pay]').forEach(b => b.classList.toggle('on', b.dataset.pay === m));
  $('payMe').classList.toggle('hidden', m !== 'me'); $('payGift').classList.toggle('hidden', m !== 'gift');
  if (m === 'gift') renderGift();
}
document.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => setPayMode(b.dataset.pay));
$('payBuy').onclick = () => {
  const what = plan === 'pack' ? `${PACKS[payPack].name} sticker pack · 1,99 €` : plan === 'year' ? 'scribble+ yearly · 39,99 €' : 'scribble+ monthly · 6,99 €';
  modal('Confirm purchase', `${what}\n\nThis is the test version: nothing is charged. In the App Store version, Apple handles the payment.`, [
    { t: 'Cancel', ghost: true },
    { t: 'Buy', fn: () => { send(plan === 'pack' ? { t: 'unlock', pack: payPack } : { t: 'unlock', what: 'sub' }); closeSheets(); toast(plan === 'pack' ? `${PACKS[payPack].name} unlocked 🎉` : 'Welcome to scribble+ 💜 All colors and stickers are yours.', 3000); } },
  ]);
};
function renderGift() {
  $('giftTo').textContent = `For ${partner?.name}. They get it right away, and it stays theirs.`;
  const g = $('giftGrid'); g.innerHTML = '';
  Object.entries(PACKS).filter(([, p]) => !p.free).forEach(([k, p]) => {
    const b = h('button', 'gpack' + (k === giftPack ? ' sel' : ''));
    const row = h('span', 'gimgs'); p.s.slice(0, 3).forEach(n => { const i = h('img'); i.src = `assets/stickers/${n}.png`; i.alt = ''; row.appendChild(i); });
    b.append(row, h('b', '', p.name), h('small', '', '1,99 €'));
    b.onclick = () => { giftPack = k; renderGift(); }; g.appendChild(b);
  });
  $('giftBuy').textContent = `Gift ${PACKS[giftPack].name} · 1,99 €`;
}
$('giftBuy').onclick = () => {
  modal('Confirm gift', `${PACKS[giftPack].name} sticker pack for ${partner?.name} · 1,99 €\n\nThis is the test version: nothing is charged.`, [
    { t: 'Cancel', ghost: true },
    { t: 'Send gift 🎁', fn: () => { send({ t: 'gift', pack: giftPack, note: $('giftNote').value.trim() }); $('giftNote').value = ''; closeSheets(); } },
  ]);
};
$('aGift').onclick = () => openPay('gift');
$('mePlan').onclick = () => openPay('me');

// prompts
function setPrompt(i) { promptI = i; $('promptN').textContent = `PROMPT ${i % prompts.length + 1} / ${prompts.length}`; $('promptTxt').textContent = prompts[i % prompts.length]; }
$('prompt').onclick = () => { setPrompt((promptI + 1) % prompts.length); send({ t: 'prompt', i: promptI }); };

// music: you both see the same track (playback comes with the Spotify connection)
let music = { i: 0, play: true, at: 0, pos: 0, dj: '' };
function setTrack(i, by, play = true, quiet) {
  const changed = i !== music.i;
  music = { i: num(i, 0, TRACKS.length - 1), play, at: Date.now(), pos: changed ? 0 : music.pos, dj: by };
  const t = TRACKS[music.i];
  $('cd').style.backgroundImage = `url(${cover(music.i)})`; $('cd').classList.toggle('spin', play);
  $('bigcd').style.backgroundImage = `url(${cover(music.i)})`; $('bigcd').classList.toggle('spin', play);
  $('cdLabel').textContent = `${t.t} · ${t.a}`;
  $('nowT').textContent = t.t; $('nowA').textContent = t.a; $('nowDj').textContent = by;
  $('mPlay').textContent = play ? '⏸' : '▶';
  renderTrackList();
  if (!quiet && changed && by.startsWith(partner?.name || '\u0000')) toast(`${partner.name} put on ${t.t} 🎶`);
}
function renderTrackList() { const b = $('trackList'); b.innerHTML = ''; TRACKS.forEach((_, i) => b.appendChild(trackRow(i, i === music.i, () => pickTrack(i)))); }
function pickTrack(i, play = true) { setTrack(i, `picked by you`, play); send({ t: 'track', i, play }); }
$('cd').onclick = () => openSheet('musicSheet');
$('mNext').onclick = () => pickTrack((music.i + 1) % TRACKS.length);
$('mPrev').onclick = () => pickTrack((music.i + TRACKS.length - 1) % TRACKS.length);
$('mPlay').onclick = () => { const pos = trackPos(); music.pos = pos; pickTrack(music.i, !music.play); music.pos = pos; };
const trackPos = () => music.play ? (music.pos + (Date.now() - music.at) / 1000) % TRACKS[music.i].len : music.pos;
setInterval(() => {
  if (state !== 'drawing') return;
  $('mBar').style.width = (trackPos() / TRACKS[music.i].len * 100).toFixed(1) + '%';
  if (music.play && trackPos() < 1 && Date.now() - music.at > 2000) { music.pos = 0; music.at = Date.now(); }
}, 500);

// chat on the canvas
function addMsg(who, text) {
  msgs.push([who, text]);
  const b = h('div', 'bubble' + (who === 'me' ? ' mine' : ''), text); $('chatList').appendChild(b);
  $('chatList').scrollTop = 1e6;
  if (!$('chat').classList.contains('open')) {
    $('lastRow').classList.remove('hidden');
    $('lastBubble').className = 'bubble pop' + (who === 'me' ? ' mine' : ''); $('lastTxt').textContent = text;
    $('lastAv').style.visibility = who === 'me' ? 'hidden' : 'visible';
    $('more').textContent = msgs.length > 1 ? `+${msgs.length - 1}` : '';
  }
}
$('lastBubble').onclick = () => { $('chat').classList.add('open'); $('lastRow').classList.add('hidden'); $('chatList').scrollTop = 1e6; };
$('chatClose').onclick = () => { $('chat').classList.remove('open'); $('lastRow').classList.remove('hidden'); if (!msgs.length) chatHint(); };
$('chatForm').onsubmit = e => { e.preventDefault(); const v = $('chatIn').value.trim(); if (!v) return; $('chatIn').value = ''; addMsg('me', v); send({ t: 'chat', text: v }); };
let typT = 0; $('chatIn').addEventListener('input', () => { const n = Date.now(); if (n - typT > 1500) { typT = n; send({ t: 'typing' }); } });
$('chat').addEventListener('pointerdown', e => { if (e.target === $('chat')) $('chatClose').click(); });
function chatHint() { if (!msgs.length) { $('lastRow').classList.remove('hidden'); $('lastBubble').className = 'bubble mine'; $('lastTxt').textContent = 'say hi 👋'; $('lastAv').style.visibility = 'hidden'; $('more').textContent = ''; } }

// timer + the photo that clears up while you draw
const REVEAL_MS = 4 * 60000;
const reveal = () => isFriend ? 1 : Math.min(1, (Date.now() - startedAt) / REVEAL_MS);
setInterval(() => {
  if (state !== 'drawing') return;
  const s = Math.floor((Date.now() - startedAt) / 1000); $('timer').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  if ($('profSheet').classList.contains('open')) syncReveal();
}, 1000);
function syncReveal() {
  const k = reveal();
  if (!partner.photo) { $('profImg').style.backgroundImage = ''; $('profImg').classList.add('none'); $('profReveal').textContent = 'No photo yet'; return; }
  $('profImg').classList.remove('none'); $('profImg').style.backgroundImage = `url(${partner.photo})`;
  $('profImg').style.filter = `blur(${((1 - k) * 14).toFixed(1)}px)`;
  $('profReveal').textContent = k >= 1 ? (isFriend ? 'You two are friends' : 'Fully drawn in ✨') : `${Math.round(k * 100)}% · clears up as you draw`;
}

// partner profile, leave, block, report
$('whoBtn').onclick = () => {
  if (!partner) return;
  $('profName').textContent = partner.name + (partner.age ? `, ${partner.age}` : '');
  avatar($('profAv'), partner); syncReveal();
  $('profTags').innerHTML = ''; [partner.kiez && '📍 ' + partner.kiez, ...partner.tags].filter(Boolean).forEach(t => $('profTags').appendChild(h('span', 'pill sk sel2', t)));
  const a = $('profAnthem'); a.innerHTML = '';
  if (partner.anthem && partner.anthem.i >= 0 && partner.anthem.i < TRACKS.length) { const r = trackRow(partner.anthem.i, false, () => { pickTrack(partner.anthem.i); closeSheets(); toast(`Playing ${partner.name}'s anthem 🎶`); }); r.querySelector('.chk').textContent = '▶'; a.append(h('div', 'lbl', 'Their anthem'), r); }
  openSheet('profSheet');
};
$('xBtn').onclick = () => $('leave').classList.toggle('open');
$('lvNo').onclick = () => $('leave').classList.remove('open');
$('lvYes').onclick = $('aLeave').onclick = () => { closeSheets(); $('leave').classList.remove('open'); send({ t: 'leave' }); ended('me'); };
$('aSave').onclick = () => { saveToSketchbook(); closeSheets(); toast('Saved to your sketchbook 📌'); };
$('aBlock').onclick = () => modal(`Block ${partner?.name}?`, "You leave this canvas and you'll never be matched again.", [
  { t: 'Cancel', ghost: true },
  { t: 'Block', fn: () => { send({ t: 'block' }); saveToSketchbook(); state = 'idle'; toast(`${partner?.name || 'They'} is blocked.`); goHome(); } },
]);
$('aReport').onclick = () => { $('profMain').classList.add('hidden'); $('reasons').classList.add('open'); };
$('rBack').onclick = () => { $('profMain').classList.remove('hidden'); $('reasons').classList.remove('open'); };
$('reasons').addEventListener('change', () => $('rSend').classList.toggle('off', !document.querySelector('#reasons input[name=rs]:checked')));
$('rSend').onclick = () => {
  const r = document.querySelector('#reasons input[name=rs]:checked'); if (!r) return;
  send({ t: 'report', reason: r.value, alsoBlock: $('alsoBlock').checked }); r.checked = false; $('rSend').classList.add('off');
  state = 'idle'; toast('Thanks. A person reads every report.', 3000); goHome();
};

// pen down
let againT = null;
function ended(by) {
  if (state !== 'drawing') return;
  state = 'ended'; $('cursor').style.display = 'none'; $('chat').classList.remove('open'); $('leave').classList.remove('open'); closeSheets();
  const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
  $('endTitle').textContent = by === 'me' ? 'Pen down ✏️' : by === 'gone' ? `${partner?.name || 'They'} got disconnected` : `${partner?.name || 'They'} put the pen down`;
  $('endSub').textContent = `You drew together for ${mins} min. The canvas is in your sketchbook.`;
  $('againQ').textContent = isFriend ? `Draw with ${partner?.name} again sometime?` : `Draw with ${partner?.name || 'them'} again?`;
  clearTimeout(againT);
  $('again').textContent = 'Draw again 💘'; $('again').classList.remove('off', 'hidden');
  $('letbe').textContent = 'Let it be'; $('letbe').classList.add('ghost');
  $('newOne').classList.add('hidden'); $('newLink').classList.remove('hidden');
  $('againNote').textContent = isFriend ? 'You can always find each other in Chats.' : "They only find out if you both say yes. Then you're in each other's Chats.";
  $('ended').classList.add('open');
  saveToSketchbook();
  if (by === 'gone') againLost(`${partner?.name || 'They'} got disconnected.`);
}
$('again').onclick = () => {
  send({ t: 'again' });
  $('again').classList.add('off'); $('again').innerHTML = '<span class="dots">Waiting</span>';
  $('againNote').textContent = `Asked ${partner?.name || 'them'}. Fingers crossed 🤞`;
  $('letbe').textContent = 'Stop waiting';
  clearTimeout(againT);
  againT = setTimeout(() => againLost(`${partner?.name || 'They'} didn't answer this time.`), 45000);
};
$('letbe').onclick = () => { send({ t: 'letbe' }); goHome(); };
$('newOne').onclick = $('newLink').onclick = () => { send({ t: 'letbe' }); startMatching(); };
function againLost(why) {
  clearTimeout(againT);
  if (!$('ended').classList.contains('open')) return;
  $('again').classList.add('hidden');
  $('againQ').textContent = why; $('againNote').textContent = '';
  $('newOne').classList.remove('hidden'); $('newLink').classList.add('hidden');
  $('letbe').textContent = 'Back home'; $('letbe').classList.add('ghost');
}

// sketchbook, on this phone
const book = () => { try { return JSON.parse(localStorage.getItem('scribble.book') || '[]'); } catch { return []; } };
function saveToSketchbook() {
  if (!order.length || !partner) return;
  try {
    const b = book().filter(e => e.at !== startedAt);
    b.unshift({ with: partner.name, uid: partner.uid, papers: [partner.paper, me.paper], at: startedAt, mins: Math.max(1, Math.round((Date.now() - startedAt) / 60000)),
      items: order.map(id => { const s = strokes.get(id); return s.sticker ? { n: s.sticker, x: s.x, y: s.y, r: s.r } : { c: s.c, w: s.w, pts: s.pts, who: s.who }; }) });
    localStorage.setItem('scribble.book', JSON.stringify(b.slice(0, 30)));
  } catch { toast('Sketchbook is full on this phone'); }
}

function startCanvas(m) {
  const p = m.partner || {};
  partner = { uid: String(p.uid || ''), name: String(p.name || 'pencil').slice(0, 20), kiez: String(p.kiez || '').slice(0, 24), paper: okPaper(p.paper), portrait: p.portrait, photo: okPhoto(p.photo),
    age: num(p.age, 0, 99) || null, tags: Array.isArray(p.tags) ? p.tags.slice(0, 6).map(t => String(t).slice(0, 24)) : [], anthem: p.anthem };
  isFriend = !!m.friends;
  G.innerHTML = ''; strokes.clear(); order = []; mine = []; msgs = []; $('chatList').innerHTML = '';
  $('lastRow').classList.add('hidden'); $('ended').classList.remove('open'); $('tl').classList.remove('open'); closeSheets();
  $('paper').style.setProperty('--paper-them', partner.paper); $('paper').style.setProperty('--paper-me', me.paper);
  $('pName').textContent = partner.name + (partner.age ? `, ${partner.age}` : ''); $('pKiez').textContent = partner.kiez ? '📍 ' + partner.kiez : ''; $('curName').textContent = partner.name;
  avatar($('pAv'), partner); avatar($('lastAv'), partner);
  prompts = Array.isArray(m.prompts) && m.prompts.length ? m.prompts.map(x => String(x).slice(0, 80)) : ['Draw anything']; setPrompt(num(m.prompt, 0, 99));
  const tr = m.track || {}; music.i = -1; setTrack(num(tr.i, 0, TRACKS.length - 1), tr.djUid === uid ? 'your anthem' : tr.dj ? `${String(tr.dj).slice(0, 20)}'s anthem` : 'DJ shuffle', true, true);
  startedAt = Date.now(); state = 'drawing'; color = COLORS[0]; renderTools();
  const sp = $('surprise'); sp.style.transition = 'none'; sp.style.opacity = 1; renderStrokes(sp, m.surprise, 4);
  sp.setAttribute('transform', 'translate(140 420) scale(2.4)');
  if (sp.children.length) toast(`${partner.name} doodled this while waiting`, 3000);
  setTimeout(() => { sp.style.transition = 'opacity 1.6s'; sp.style.opacity = 0; }, 3200);
  setTimeout(() => { sp.innerHTML = ''; }, 5200);
  show('sDraw'); chatHint();
  if (m.again) toast(`💘 You both said yes! ${partner.name} is in your Chats now.`, 3500);
  if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
}

/* ================= messages from the server ================= */
function handle(m) {
  switch (m.t) {
    case 'hi': kiezN = m.kiez && typeof m.kiez === 'object' ? m.kiez : {}; renderKiez(); break;
    case 'me': acct = { packs: Array.isArray(m.packs) ? m.packs : [], sub: !!m.sub, gifts: Array.isArray(m.gifts) ? m.gifts : [] }; onlineN = num(m.online, 0, 9999); renderTools(); if (screen === 'sHome' || screen === 'sMe') show(screen); break;
    case 'waiting': case 'online': {
      onlineN = num(m.n, 0, 9999);
      const others = onlineN - (me.invisible ? 0 : 1);
      $('online').textContent = others > 0 ? `${others} other pencil${others > 1 ? 's are' : ' is'} online right now` : lookWith ? '' : "You're the only pencil here right now. Invite someone!";
      if (screen === 'sHome') renderHome();
      break;
    }
    case 'friends': {
      friends = Array.isArray(m.list) ? m.list : [];
      const unread = friends.reduce((a, f) => a + num(f.unread, 0, 999), 0);
      $('chatBadge').textContent = unread; $('chatBadge').classList.toggle('hidden', !unread);
      if (screen === 'sHome') renderLiveFriends(); if (screen === 'sChats') renderChats(); if (screen === 'sThread') syncThreadHead();
      break;
    }
    case 'matched': startCanvas(m); break;
    case 's': { if (state !== 'drawing' || strokes.has(m.id)) break; addStroke(String(m.id).slice(0, 40), 'them', okColor(m.c), num(m.w, 2, 30), cleanPts([m.pt], 1000)); break; }
    case 'p': { const s = strokes.get(m.id); if (!s || s.sticker) break; s.pts.push(...cleanPts(m.pts, 1000)); s.el.setAttribute('d', dOf(s.pts)); const l = s.pts[s.pts.length - 1]; if (l) showCursor(l[0], l[1]); break; }
    case 'cur': showCursor(num(m.x, 0, 1000), num(m.y, 0, 1800)); break;
    case 'undo': { const s = strokes.get(m.id); if (s && s.who === 'them') removeItem(m.id); break; }
    case 'stk': { if (state === 'drawing' && STICKERS.includes(m.n)) addSticker(String(m.id).slice(0, 40), 'them', m.n, num(m.x, 0, 1000), num(m.y, 0, 1800), num(m.r, -45, 45)); break; }
    case 'prompt': setPrompt(num(m.i, 0, 99)); break;
    case 'track': if (state === 'drawing') setTrack(num(m.i, 0, TRACKS.length - 1), `picked by ${partner.name}`, m.play !== false); break;
    case 'chat': addMsg('them', String(m.text || '').slice(0, 300)); $('typing').textContent = ''; break;
    case 'typing': $('typing').textContent = `${partner?.name} is typing…`; clearTimeout(handle.ty); handle.ty = setTimeout(() => $('typing').textContent = '', 2500); break;
    case 'ended': ended(m.reason === 'gone' ? 'gone' : 'them'); break;
    case 'again-asked': if (state === 'ended' && !$('again').classList.contains('off')) $('againNote').textContent = `${partner?.name} wants to draw again! 💘`; break;
    case 'again-no': if (state === 'ended') againLost(`${partner?.name || 'They'} let it be. No worries.`); break;
    case 'gift': {
      const p = PACKS[m.pack]; if (!p) break;
      if (!acct.packs.includes(m.pack)) acct.packs.push(m.pack);
      const note = String(m.note || '').slice(0, 80);
      modal('🎁 A gift!', `${String(m.from || 'Someone').slice(0, 20)} gave you the ${p.name} sticker pack.${note ? `\n\n“${note}”` : ''}`, [{ t: 'Open stickers', fn: () => { packOpen = m.pack; renderStickers(); if (state === 'drawing') openSheet('stkSheet'); } }]);
      break;
    }
    case 'gift-sent': toast(`🎁 Sent! ${partner?.name} has the ${PACKS[m.pack]?.name} pack now.`, 3000); break;
    case 'draw-req': {
      const f = m.from || {}; if (state === 'drawing' || state === 'ended') break;
      if (state === 'waiting' && lookWith === f.uid) break;
      banner(f, `${String(f.name || 'A friend').slice(0, 20)} wants to draw with you ✏️`, 'Draw', () => startMatching({ with: String(f.uid) }));
      break;
    }
    case 'thread': if (screen === 'sThread' && m.with === threadWith) renderThread(Array.isArray(m.msgs) ? m.msgs : []); break;
    case 'dm': {
      if (screen === 'sThread' && m.with === threadWith) { appendMsg(m.msg); if (m.msg.from === 'them') send({ t: 'thread', with: threadWith }); }
      else if (m.msg?.from === 'them' && state !== 'drawing') { const f = friends.find(x => x.uid === m.with) || { name: m.name }; banner(f, `${String(m.name || f.name).slice(0, 20)}: ${m.msg.text ? String(m.msg.text).slice(0, 60) : '✏️ sent you a doodle'}`, 'Open', () => openThread(m.with)); }
      break;
    }
  }
}

/* ================= timelapse + export ================= */
const tl = { run: null };
function qr(svgEl, seed) {
  let x = seed || 7; const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647; let s = '';
  for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) { if ((i < 8 && j < 8) || (i < 8 && j > 12) || (i > 12 && j < 8)) continue; if (rnd() > .5) s += `<rect x="${j}" y="${i}" width="1" height="1" fill="#2b2622"/>`; }
  const f = (ox, oy) => s += `<rect x="${ox}" y="${oy}" width="7" height="7" fill="#2b2622"/><rect x="${ox + 1}" y="${oy + 1}" width="5" height="5" fill="#fffdf6"/><rect x="${ox + 2}" y="${oy + 2}" width="3" height="3" fill="#2b2622"/>`;
  f(0, 0); f(14, 0); f(0, 14); svgEl.setAttribute('viewBox', '0 0 21 21'); svgEl.innerHTML = s;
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
  const [x, y, w, hh] = bbox(); $('tlsvg').setAttribute('viewBox', `${x} ${y} ${w} ${hh}`);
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

/* ================= home: Live ================= */
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
const DAYPART = hr => hr < 5 ? 'late night' : hr < 11 ? 'morning' : hr < 17 ? 'afternoon' : hr < 22 ? 'evening' : 'night';
function renderHome() {
  const d = new Date();
  $('hello').textContent = `hey ${me.name} ✏️`;
  $('helloSub').textContent = `📍 ${me.kiez} · ${d.toLocaleDateString('en', { weekday: 'long' })} ${DAYPART(d.getHours())}`;
  avatar($('homeAv'), me); avatar($('radarMe'), me);
  const others = Math.max(0, onlineN - (me.invisible ? 0 : 1));
  $('homeCount').textContent = me.invisible ? "You're invisible right now 👻"
    : others === 0 ? "It's quiet. Pencil yourself in and wait, or invite a friend."
    : others === 1 ? '1 other pencil is online right now' : `${others} other pencils are online right now`;
  const radar = $('radar'); radar.querySelectorAll('.pdot').forEach(x => x.remove());
  const cols = ['#ff8fb1', '#2ec4b6', '#f2b134', '#b07cf0', '#3a7bd5', '#e0525e', '#3f9e78', '#f6e0c8'];
  for (let i = 0; i < Math.min(others, 8); i++) {
    const a = i * 2.4 + .6, rr = 30 + (i % 3) * 9, dot = h('i', 'pdot');
    dot.style.left = 50 + Math.cos(a) * rr + '%'; dot.style.top = 50 + Math.sin(a) * rr + '%';
    dot.style.background = cols[i]; dot.style.animationDelay = (i * .3) + 's'; radar.appendChild(dot);
  }
  renderLiveFriends(); renderGifts();
}
function renderLiveFriends() {
  const box = $('liveFriends'); box.innerHTML = '';
  friends.filter(f => f.online).slice(0, 3).forEach(f => {
    const r = h('div', 'livef'), av = h('span', 'av'); avatar(av, f);
    const t = h('span', 'tt'); t.append(h('b', '', f.name), h('small', '', f.drawing ? 'drawing with someone' : 'online now'));
    const go = h('button', 'mini-cta', f.drawing ? 'Chat' : 'Draw ✏️');
    go.onclick = () => f.drawing ? openThread(f.uid) : startMatching({ with: f.uid });
    r.append(av, t, go); box.appendChild(r);
  });
}
function renderGifts() {
  const box = $('giftCards'); box.innerHTML = '';
  const seen = Number(localStorage.getItem('scribble.giftSeen') || 0);
  acct.gifts.filter(g => g.at > seen && PACKS[g.pack]).slice(-1).forEach(g => {
    const c = h('div', 'giftcard'), i = h('img'); i.src = `assets/stickers/${PACKS[g.pack].s[0]}.png`; i.alt = '';
    const t = h('span', 'tt'); t.append(h('b', '', `${String(g.from).slice(0, 20)} gave you the ${PACKS[g.pack].name} pack 🎁`), h('small', '', g.note ? `“${String(g.note).slice(0, 80)}”` : 'Use it on your next canvas'));
    const x = h('button', 'close', '✕'); x.onclick = () => { localStorage.setItem('scribble.giftSeen', g.at); renderGifts(); };
    c.append(i, t, x); box.appendChild(c);
  });
}

/* ================= Sketchbook ================= */
function pageSVG(entry) {
  const s = el('svg', { preserveAspectRatio: 'xMidYMid meet' });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  (entry.items || []).forEach(it => {
    if (it.n) {
      if (!STICKERS.includes(it.n)) return; const x = num(it.x, 0, 1000), y = num(it.y, 0, 1800);
      s.appendChild(el('image', { href: `assets/stickers/${it.n}.png`, width: 150, height: 150, x: x - 75, y: y - 75, transform: `rotate(${num(it.r, -45, 45)} ${x} ${y})` }));
      x0 = Math.min(x0, x - 75); y0 = Math.min(y0, y - 75); x1 = Math.max(x1, x + 75); y1 = Math.max(y1, y + 75); return;
    }
    const pts = cleanPts(it.pts, 1000); if (!pts.length) return;
    s.appendChild(el('path', { d: dOf(pts), stroke: okColor(it.c), 'stroke-width': num(it.w, 2, 30), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  });
  const pad = 60; s.setAttribute('viewBox', x0 > x1 ? '0 0 1000 1800' : `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`);
  return s;
}
const paperBG = e => { const [a, b] = e.papers || []; return `linear-gradient(170deg, ${okPaper(a)} 8%, ${okPaper(b)} 92%)`; };
function renderBook() {
  const b = book(), g = $('bookGrid'); g.innerHTML = '';
  $('bookSub').textContent = b.length ? `${b.length} canvas${b.length > 1 ? 'es' : ''}, saved on this phone.` : '';
  if (!b.length) { const e = h('div', 'empty'); e.append(h('b', 'hand', 'Nothing here yet'), h('div', 'sub', 'Every canvas you finish lands here, like pages in a sketchbook.')); const c = h('button', 'cta', 'Draw your first one ✏️'); c.style.marginTop = '14px'; c.onclick = () => startMatching(); e.appendChild(c); g.appendChild(e); return; }
  b.forEach(e => {
    const btn = h('button', 'page'), pg = h('div', 'pg'); pg.style.background = paperBG(e); pg.appendChild(pageSVG(e));
    btn.append(pg, h('b', '', `with ${String(e.with || 'someone').slice(0, 20)}`), h('small', '', `${ago(e.at)}${e.mins ? ` · ${e.mins} min` : ''}`));
    btn.onclick = () => { const v = $('bvPage'); v.innerHTML = ''; v.style.background = paperBG(e); v.appendChild(pageSVG(e)); $('bvWho').textContent = `with ${String(e.with || 'someone').slice(0, 20)} · ${ago(e.at)}`; $('bookView').classList.add('open'); };
    g.appendChild(btn);
  });
}
$('bvClose').onclick = () => $('bookView').classList.remove('open');

/* ================= Chats ================= */
function renderChats() {
  const box = $('chatList2'); box.innerHTML = '';
  if (!friends.length) {
    const e = h('div', 'empty'); e.append(h('b', 'hand', 'No chats yet'), h('div', 'sub', 'When you and someone both tap "Draw again 💘" after a canvas, you land in each other\'s Chats.'));
    box.appendChild(e); return;
  }
  friends.forEach(f => {
    const r = h('button', 'chatrow'), av = h('span', 'av big'); avatar(av, f);
    if (f.online) av.appendChild(h('i', 'odot'));
    const t = h('span', 'tt');
    t.append(h('b', '', f.name), h('small', f.unread ? 'unr' : '', f.last ? `${f.last.from === 'me' ? 'You: ' : ''}${f.last.text}` : 'You both said draw again 💘 Say hi!'));
    const side = h('span', 'side2'); side.append(h('small', '', f.drawing ? '✏️ drawing' : ago(f.last?.at || f.since)));
    if (f.unread) side.appendChild(h('i', 'badge', f.unread));
    r.append(av, t, side); r.onclick = () => openThread(f.uid); box.appendChild(r);
  });
}
let threadWith = null;
function openThread(fuid) {
  threadWith = fuid; $('thread').innerHTML = ''; $('dpad').classList.remove('open'); $('banner').classList.remove('on');
  show('sThread'); syncThreadHead(); send({ t: 'thread', with: fuid });
}
function syncThreadHead() {
  const f = friends.find(x => x.uid === threadWith); if (!f) return;
  avatar($('thAv'), f); $('thName').textContent = f.name + (f.age ? `, ${f.age}` : '');
  $('thStatus').textContent = f.drawing ? 'drawing right now' : f.online ? 'online' : f.seen ? `last seen ${ago(f.seen)}` : '';
  $('thLiveT').textContent = f.online && !f.drawing ? `Draw with ${f.name} now` : f.drawing ? `${f.name} is on a canvas` : `${f.name} is offline`;
  $('thLive').classList.toggle('off', !f.online || f.drawing);
  $('thLive').querySelector('small').textContent = f.online && !f.drawing ? 'they get a ping and you land on one canvas' : 'send a doodle instead ✏️';
}
$('thLive').onclick = () => { const f = friends.find(x => x.uid === threadWith); if (f && f.online && !f.drawing) startMatching({ with: f.uid }); };
$('thBack').onclick = () => { threadWith = null; show('sChats'); };
function renderThread(list) {
  $('thread').innerHTML = '';
  if (!list.length) $('thread').appendChild(h('div', 'sub center', 'Say hi, or send a doodle ✏️'));
  list.forEach(appendMsg);
}
function appendMsg(m) {
  if (!m) return; const box = $('thread'); const hint = box.querySelector('.sub.center'); if (hint) hint.remove();
  const b = h('div', 'bubble' + (m.from === 'me' ? ' mine' : ''));
  if (m.doodle) { b.classList.add('doodle'); const s = el('svg', { viewBox: '0 0 300 200' }); renderStrokes(s, m.doodle, 4); b.appendChild(s); }
  else b.textContent = String(m.text || '');
  const w = h('div', 'msg' + (m.from === 'me' ? ' mine' : '')); w.append(b, h('small', '', clock(m.at)));
  box.appendChild(w); box.scrollTop = 1e6;
}
$('compose').onsubmit = e => { e.preventDefault(); const v = $('dmIn').value.trim(); if (!v || !threadWith) return; $('dmIn').value = ''; send({ t: 'dm', to: threadWith, text: v }); };
let dDoodle = [];
makePad($('dsvg'), { width: 4, color: () => '#2b2622', onEnd: s => dDoodle.push({ c: '#2b2622', pts: s.pts }) });
const clearD = () => { dDoodle = []; $('dsvg').innerHTML = ''; };
$('doodleBtn').onclick = () => { clearD(); $('dpad').classList.toggle('open'); };
$('dClear').onclick = clearD;
$('dCancel').onclick = () => { clearD(); $('dpad').classList.remove('open'); };
$('dSend').onclick = () => { if (!dDoodle.length) { toast('Draw something first'); return; } send({ t: 'dm', to: threadWith, doodle: dDoodle.slice(0, 60) }); clearD(); $('dpad').classList.remove('open'); };

/* ================= Me ================= */
function renderMe() {
  avatar($('meAv'), me); $('meName').textContent = me.name + (me.year ? `, ${YEAR - me.year}` : ''); $('meKiez').textContent = '📍 ' + me.kiez;
  const ph = $('mePhoto'); ph.style.backgroundImage = me.photo ? `url(${me.photo})` : ''; ph.textContent = me.photo ? '' : 'no photo yet · tap to add'; ph.onclick = () => edit('sPhoto');
  const b = book(); $('stCanv').textContent = b.length; $('stPeople').textContent = new Set(b.map(e => e.uid || e.with)).size; $('stFriends').textContent = friends.length;
  const a = $('meAnthem'); a.innerHTML = '';
  if (me.anthem >= 0) a.appendChild(trackRow(me.anthem, false, () => edit('sAnthem'))); else { const x = h('button', 'rowlink', 'Pick an anthem'); x.appendChild(h('span', '', '›')); x.onclick = () => edit('sAnthem'); a.appendChild(x); }
  $('meTags').innerHTML = ''; (me.tags.length ? me.tags : ['nothing picked yet']).forEach(t => $('meTags').appendChild(h('span', 'pill sk sel2', t)));
  $('invisibleSw').classList.toggle('on', me.invisible);
  $('planTxt').textContent = acct.sub ? 'scribble+ 💜' : acct.packs.length ? `Free + ${acct.packs.length} pack${acct.packs.length > 1 ? 's' : ''}` : 'Free';
  syncMeSeek();
}
const syncMeSeek = pillGroup($('meSeek'), () => me.seeking, v => { me.seeking = v; save(); sendJoin(); toast('Saved ✓'); });
$('invisibleSw').onclick = () => { me.invisible = !me.invisible; save(); sendJoin(); renderMe(); toast(me.invisible ? "You're invisible 👻" : "You're visible again"); };
$('editName').onclick = () => { $('nameIn').value = me.name; edit('sPhoto'); syncPhoto(); };
$('editKiez').onclick = () => { renderKiez(); edit('sKiez'); $('kiezNext').textContent = 'Save'; };
$('editPaper').onclick = () => { syncPaper(); edit('sPaper'); $('paperNext').textContent = 'Save'; };
$('redraw').onclick = () => { resetPortrait(); edit('sPortrait'); };
$('editAnthem').onclick = () => { renderAnthems(); syncTags(); edit('sAnthem'); $('anthemNext').textContent = 'Save'; };
$('rules').onclick = () => modal('Community rules', '✏️ Draw like someone you like is watching. They are.\n🙅 No nudity, no hate, no pressure.\n🔞 18+ only.\n🚫 Block or report anyone from their name at the top of the canvas. A person reads every report.', [{ t: 'Got it' }]);
$('resetMe').onclick = () => modal('Delete your profile?', 'Your profile, chats and sketchbook are deleted from this phone and from the server. This cannot be undone.', [
  { t: 'Cancel', ghost: true },
  { t: 'Delete', fn: () => { send({ t: 'forget' }); setTimeout(() => { localStorage.clear(); location.href = '/'; }, 300); } },
]);

/* ================= start ================= */
connect();
syncPhoto();
if (!me.done) show('sStart');
else if (withId) startMatching({ with: withId });
else goHome();
