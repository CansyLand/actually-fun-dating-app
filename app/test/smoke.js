// Two fake phones: they get matched, see each other's strokes and chat, then one leaves.
// Usage: start the server, then `npm test` (or URL=ws://host/ws npm test)
const WebSocket = require('ws');
const URL = process.env.URL || `ws://127.0.0.1:${process.env.PORT || 3000}/ws`;
const crypto = require('crypto');
const newUid = () => crypto.randomBytes(12).toString('hex');
const fail = m => { console.error('FAIL:', m); process.exit(1); };
setTimeout(() => fail('timeout'), 10000);

function phone(name) {
  const ws = new WebSocket(URL), inbox = [];
  const waiters = [];
  ws.on('message', d => { const m = JSON.parse(d); inbox.push(m); [...waiters].forEach(w => w()); });
  const next = t => new Promise(r => { const chk = () => { const i = inbox.findIndex(m => m.t === t); if (i >= 0) { waiters.splice(waiters.indexOf(chk), 1); r(inbox.splice(i, 1)[0]); } }; waiters.push(chk); chk(); });
  const send = m => ws.send(JSON.stringify(m));
  return { ws, next, send, open: new Promise(r => ws.on('open', r)), name, uid: newUid() };
}

(async () => {
  // never match fake phones with real people: refuse if anyone is online
  const health = URL.replace(/^ws/, 'http').replace(/\/ws$/, '/health');
  const online = await fetch(health).then(r => r.json()).then(j => j.online).catch(() => 0);
  if (online > 0 && !process.env.FORCE) { console.log(`skipped: ${online} real people are online at ${health} (FORCE=1 to run anyway)`); process.exit(0); }
  const a = phone('Ana'), b = phone('Ben');
  await Promise.all([a.open, b.open]);
  await a.next('hi'); await b.next('hi');
  a.send({ t: 'join', uid: a.uid, name: 'Ana', paper: '#d9ebdf', kiez: 'Altona', portrait: [] });
  b.send({ t: 'join', uid: b.uid, name: 'Ben', paper: '#f5dcd6', kiez: 'Schanze', portrait: [] });
  a.send({ t: 'look', doodle: [{ c: '#2b2622', pts: [[10, 10], [50, 50]] }] });
  await a.next('waiting');
  b.send({ t: 'look', doodle: [] });
  const [ma, mb] = await Promise.all([a.next('matched'), b.next('matched')]);
  if (ma.partner.name !== 'Ben' || mb.partner.name !== 'Ana') fail('wrong partner');
  if (mb.surprise.length !== 1) fail('surprise doodle missing');
  if (ma.prompt !== mb.prompt) fail('prompts differ');
  console.log('ok  matched, both see the same prompt and the surprise doodle');

  a.send({ t: 's', id: 'x-1', c: '#e0525e', w: 9, pt: [100, 100] });
  a.send({ t: 'p', id: 'x-1', pts: [[110, 110], [120, 130]] });
  const s = await b.next('s'), p = await b.next('p');
  if (s.id !== 'x-1' || p.pts.length !== 2) fail('stroke not relayed');
  console.log('ok  strokes arrive live');

  b.send({ t: 'chat', text: '  hi ana <b>!</b>  ' });
  const c = await a.next('chat'); if (c.text !== 'hi ana <b>!</b>') fail('chat: ' + c.text);
  console.log('ok  chat arrives (trimmed; the client shows it as plain text)');

  a.send({ t: 'leave' });
  const e = await b.next('ended'); if (e.reason !== 'pen') fail('leave not sent');
  console.log('ok  pen down reaches the partner');

  a.send({ t: 'again' }); b.send({ t: 'again' });
  await Promise.all([a.next('matched'), b.next('matched')]);
  console.log('ok  both said "draw again" → new canvas');
  for (let fa = await a.next('friends'); !fa.list.some(f => f.uid === b.uid); fa = await a.next('friends'));
  console.log('ok  they are in each other\'s Chats');

  b.send({ t: 'gift', pack: 'hamburg', note: 'for you' });
  const gi = await a.next('gift'); if (gi.pack !== 'hamburg' || gi.from !== 'Ben') fail('gift');
  console.log('ok  a gifted sticker pack arrives');

  // one says "let it be": the other one hears it right away instead of waiting forever
  a.send({ t: 'leave' }); await b.next('ended');
  b.send({ t: 'again' }); await b.next('again-wait');
  a.send({ t: 'letbe' });
  await b.next('again-no');
  console.log('ok  "let it be" tells the other phone, no endless waiting');
  // asking after the other already moved on gets an answer at once
  b.send({ t: 'again' }); await b.next('again-no');
  console.log('ok  "draw again" after the other left answers immediately');
  // friends can message each other, also off the canvas
  a.send({ t: 'dm', to: b.uid, text: 'hey ben' });
  await a.next('dm'); // the sender's own copy
  const dm = await b.next('dm'); if (dm.msg.text !== 'hey ben' || dm.msg.from !== 'them') fail('dm');
  b.send({ t: 'dm', to: a.uid, doodle: [{ c: '#2b2622', pts: [[1, 1], [9, 9]] }] }); const dd = await a.next('dm'); if (!dd.msg.doodle) fail('doodle dm');
  b.send({ t: 'thread', with: a.uid }); const th = await b.next('thread'); if (th.msgs.length !== 2) fail('thread');
  console.log('ok  chats with text and doodles are kept');
  // stop looking: you are out of the queue
  b.send({ t: 'look', doodle: [] }); await b.next('waiting'); b.send({ t: 'stop' });
  // a dropped connection ends the session for the other phone
  const cl = phone('Cleo'); await cl.open; await cl.next('hi');
  cl.send({ t: 'join', uid: cl.uid, name: 'Cleo' });
  a.send({ t: 'look', doodle: [] }); await a.next('waiting');
  cl.send({ t: 'look', doodle: [] }); await Promise.all([a.next('matched'), cl.next('matched')]);
  cl.ws.close(); const g = await a.next('ended'); if (g.reason !== 'gone') fail('disconnect not noticed');
  console.log('ok  a dropped connection ends the session');
  a.ws.close();
  b.ws.close(); process.exit(0);
})().catch(e => fail(e.message));
