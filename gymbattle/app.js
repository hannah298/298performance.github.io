import db, { isDemo } from './db.js';

const TYPES = ['Kraft', 'Cardio', 'Yoga', 'Spinning', 'Kurs', 'Schwimmen', 'Laufen'];
const COLORS = ['#c6f25a', '#7cc4ff', '#ff9f7c', '#d9a6ff', '#ffd36b', '#6be0c6'];
const QUICK = ['Du schaffst das 💪', 'Wer kommt heute mit?', 'Stark! 🔥', 'Keine Ausreden heute', 'Ich hol dich ein 👀'];
const REACTS = ['💪', '🔥', '👏'];
const WEEK = 6048e5;
const CHALS = [
  { ic: '🔥', t: '3 Workouts', s: 'diese Woche', f: w => w.length >= 3 },
  { ic: '👑', t: '5 Workouts', s: 'diese Woche', f: w => w.length >= 5 },
  { ic: '⏱️', t: '150 Minuten', s: 'Trainingszeit', f: w => w.reduce((a, x) => a + x.min, 0) >= 150 },
  { ic: '🎨', t: '3 Sportarten', s: 'verschiedene', f: w => new Set(w.map(x => x.type)).size >= 3 },
  { ic: '🥵', t: '2× hart', s: 'hohe Intensität', f: w => w.filter(x => x.int >= 1.6).length >= 2 },
  { ic: '🏆', t: 'Neuer Rekord', s: '„PR“ in der Notiz', f: w => w.some(x => /\bpr\b|rekord/i.test(x.note || '')) }
];

const LK = 'gb2' + (isDemo ? db.uid : '');
const L = JSON.parse(localStorage.getItem(LK) || '{}');
const saveL = () => localStorage.setItem(LK, JSON.stringify(L));
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._); t._ = setTimeout(() => t.classList.remove('on'), 2800); };
const weekStart = () => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.getTime(); };
const pts = w => Math.round(10 + w.min / 3 * w.int);
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} min` : m < 1440 ? `vor ${Math.round(m / 60)} h` : `vor ${Math.round(m / 1440)} T`; };
const dur = t => { const s = Math.max(0, Math.floor((Date.now() - t) / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };

let D = { members: {}, status: {}, workouts: {}, feed: {} };
let view = 'home', seenFeed = +localStorage.getItem('gb2-seen') || Date.now(), booted = false;
const P = p => `crews/${L.crew}/${p}`;
const me = () => db.uid;
const mem = u => D.members[u] || { name: '?', color: '#555' };
const av = (u, sm) => { const m = mem(u), s = D.status[u] || {}; return `<div class="av ${sm ? 'sm' : ''}" style="background:${m.color}">${esc(m.name[0]?.toUpperCase())}${sm ? '' : `<i class="${s.session ? 'gym' : s.online ? 'on' : ''}"></i>`}</div>`; };
const wl = u => Object.entries(D.workouts).map(([k, w]) => ({ k, ...w })).filter(w => w.uid === u);
const week = ws => ws.filter(w => w.d >= weekStart()).sort((a, b) => a.d - b.d);
const firstDone = (ws, c) => { const t = week(ws); for (let i = 1; i <= t.length; i++) if (c.f(t.slice(0, i))) return t[i - 1].d; return null; };
const winner = c => { let best = null; for (const u in D.members) { const t = firstDone(wl(u), c); if (t != null && (!best || t < best.t)) best = { u, t }; } return best; };
const score = u => week(wl(u)).reduce((a, w) => a + pts(w), 0) + CHALS.filter(c => winner(c)?.u === u).length * 25;

// ---------- Navigation ----------
function go(v) {
  view = v;
  document.querySelectorAll('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('nav').hidden = v === 'start';
  if (v === 'feed') { seenFeed = Date.now(); localStorage.setItem('gb2-seen', seenFeed); }
  render(); scrollTo(0, 0);
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(b.dataset.v));

// ---------- Rendering ----------
function render() {
  if (view === 'start' || !L.crew) return;
  const my = D.status[me()] || {};
  const feedArr = Object.entries(D.feed).map(([k, f]) => ({ k, ...f })).sort((a, b) => b.d - a.d);
  $('n-dot').hidden = view === 'feed' || !feedArr.some(f => f.d > seenFeed && f.uid !== me());

  if (view === 'home') {
    $('h-date').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    $('h-hi').textContent = 'Hallo ' + (L.name || '');
    const s = my.session;
    $('h-session').className = 'card session' + (s ? ' active' : '');
    $('h-session').innerHTML = s
      ? `<div class="state"><span class="pill live">● Live</span>${esc(s.type)} · deine Crew sieht dich</div>
         <div class="timer" data-start="${s.start}">${dur(s.start)}</div>
         <button class="btn primary" id="h-stop">Workout beenden</button>`
      : `<div class="state">Bereit fürs Training?</div>
         <div class="timer">0:00</div>
         <button class="btn primary" id="h-start">Workout starten</button>`;
    (s ? $('h-stop') : $('h-start')).onclick = s ? stopSession : startSession;

    const others = Object.keys(D.members).filter(u => u !== me());
    others.sort((a, b) => (+!!D.status[b]?.session - +!!D.status[a]?.session) || (+!!D.status[b]?.online - +!!D.status[a]?.online) || ((D.status[b]?.seen || 0) - (D.status[a]?.seen || 0)));
    $('h-live').innerHTML = others.map(u => {
      const st = D.status[u] || {};
      const txt = st.session ? `Im Gym · ${esc(st.session.type)}` : st.online ? 'Online' : st.seen ? 'Zuletzt aktiv ' + ago(st.seen) : 'Noch nicht aktiv';
      const pill = st.session ? `<span class="pill live" data-start="${st.session.start}">${dur(st.session.start).replace(/:\d\d$/, '')} min</span>` : '';
      return `<div class="item">${av(u)}<div class="grow"><div class="t">${esc(mem(u).name)}</div><div class="s">${txt}</div></div>${pill}</div>`;
    }).join('') || `<div class="empty">Noch niemand da. Lade deine Freundin über das Profil ein.</div>`;

    const days = 7 - (new Date().getDay() + 6) % 7;
    $('h-days').textContent = `noch ${days} ${days > 1 ? 'Tage' : 'Tag'}`;
    const rank = Object.keys(D.members).map(u => ({ u, p: score(u) })).sort((a, b) => b.p - a.p);
    const max = Math.max(1, ...rank.map(r => r.p));
    $('h-rank').innerHTML = rank.map((r, i) => `<div class="item"><span class="rank">${i + 1}</span>${av(r.u, 1)}<div class="grow"><div class="t">${esc(mem(r.u).name)}${r.u === me() ? ' <span class="muted">(du)</span>' : ''}</div><div class="barw"><b style="width:${r.p / max * 100}%"></b></div></div><span class="v">${r.p}</span></div>`).join('');
  }

  if (view === 'feed') {
    $('f-quick').innerHTML = QUICK.map(q => `<button class="chip">${q}</button>`).join('');
    $('f-quick').querySelectorAll('.chip').forEach(c => c.onclick = () => { $('f-msg').value = c.textContent; $('f-msg').focus(); });
    $('f-list').innerHTML = feedArr.slice(0, 60).map(f => {
      const n = esc(mem(f.uid).name);
      const head = f.kind === 'start' ? `<b>${n}</b> hat ein Workout gestartet` : f.kind === 'workout' ? `<b>${n}</b> hat trainiert` : f.kind === 'join' ? `<b>${n}</b> ist der Crew beigetreten` : `<b>${n}</b>`;
      const w = f.w ? `<div class="wk">${esc(f.w.type)} · ${f.w.min} min · <b>+${pts(f.w)} Punkte</b>${f.w.note ? `<br><span class="muted">${esc(f.w.note)}</span>` : ''}</div>` : '';
      const r = f.r || {};
      const reacts = f.kind === 'join' ? '' : `<div class="reacts">${REACTS.map(e => { const c = Object.values(r).filter(x => x === e).length; return `<button data-k="${f.k}" data-e="${e}" class="${r[me()] === e ? 'mine' : ''}">${e}${c ? ' ' + c : ''}</button>`; }).join('')}</div>`;
      return `<div class="card post">${av(f.uid, 1)}<div class="body"><div class="meta">${head} · ${ago(f.d)}</div>${f.text ? `<p class="txt">${esc(f.text)}</p>` : ''}${w}${reacts}</div></div>`;
    }).join('') || `<div class="empty">Noch keine Aktivität.</div>`;
    $('f-list').querySelectorAll('.reacts button').forEach(b => b.onclick = () => {
      const cur = D.feed[b.dataset.k]?.r?.[me()];
      db.set(P(`feed/${b.dataset.k}/r/${me()}`), cur === b.dataset.e ? null : b.dataset.e);
    });
  }

  if (view === 'chal') {
    const mine = wl(me());
    $('c-list').innerHTML = CHALS.map(c => {
      const win = winner(c), done = firstDone(mine, c) != null;
      const st = win ? `<span class="pill ${win.u === me() ? 'acc' : ''}">${win.u === me() ? '+25 für dich' : esc(mem(win.u).name) + ' +25'}</span>` : `<span class="pill">offen</span>`;
      return `<div class="card ch ${done ? 'done' : ''}"><div class="ic">${c.ic}</div><div class="grow" style="flex:1"><div class="t"><b>${c.t}</b></div><div class="s muted">${c.s}${done ? ' · geschafft ✓' : ''}</div></div>${st}</div>`;
    }).join('');
  }

  if (view === 'me') {
    $('p-code').textContent = L.crew;
    const all = wl(me());
    $('p-stats').innerHTML = `<div><b>${all.length}</b><span>Workouts</span></div><div><b>${Math.round(all.reduce((a, w) => a + w.min, 0) / 60)}</b><span>Stunden</span></div><div><b>${streak(all)}</b><span>Wochen-Streak</span></div>`;
    $('p-hist').innerHTML = all.sort((a, b) => b.d - a.d).slice(0, 30).map(w => `<div class="item"><div class="grow"><div class="t">${esc(w.type)} · ${w.min} min</div><div class="s">${new Date(w.d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}${w.note ? ' · ' + esc(w.note) : ''}</div></div><span class="v">+${pts(w)}</span><button class="pill" data-del="${w.k}">✕</button></div>`).join('') || `<div class="empty">Noch keine Workouts.</div>`;
    $('p-hist').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (confirm('Workout löschen?')) { db.remove(P('workouts/' + b.dataset.del)); db.remove(P('feed/' + b.dataset.del)); } });
  }
}
function streak(ws) { let wk = weekStart(), n = 0; const c = t => ws.filter(w => w.d >= t && w.d < t + WEEK).length; if (c(wk) < 2) wk -= WEEK; while (c(wk) >= 2) { n++; wk -= WEEK; } return n; }

// Live-Timer ohne komplettes Neurendern
setInterval(() => document.querySelectorAll('[data-start]').forEach(e => { const t = dur(+e.dataset.start); e.textContent = e.classList.contains('pill') ? t.replace(/:\d\d$/, '') + ' min' : t; }), 1000);
setInterval(render, 30000);

// ---------- Workout-Sheet ----------
let sheetType = 'Kraft';
function sheet({ title, extra, min, type, ok }) {
  sheetType = type || sheetType;
  $('s-title').textContent = title; $('s-extra').hidden = !extra; $('s-min').value = min || 45; $('s-note').value = '';
  $('s-ok').textContent = extra ? 'Speichern' : 'Los geht’s';
  const draw = () => { $('s-types').innerHTML = TYPES.map(t => `<button class="chip ${t === sheetType ? 'on' : ''}">${t}</button>`).join(''); $('s-types').querySelectorAll('.chip').forEach(c => c.onclick = () => { sheetType = c.textContent; draw(); }); };
  draw(); $('sheet').hidden = false;
  $('s-cancel').onclick = () => $('sheet').hidden = true;
  $('s-ok').onclick = () => { $('sheet').hidden = true; ok(); };
}
function startSession() {
  sheet({ title: 'Workout starten', ok: () => {
    const start = Date.now();
    db.update(P('status/' + me()), { session: { type: sheetType, start } });
    db.set(P('feed/' + id()), { uid: me(), kind: 'start', d: start, w: null, text: '' });
    toast('Du bist live – deine Crew sieht dich');
  } });
}
function stopSession() {
  const s = D.status[me()]?.session; if (!s) return;
  sheet({ title: 'Workout beenden', extra: true, type: s.type, min: Math.max(1, Math.round((Date.now() - s.start) / 6e4)), ok: () => { logWorkout(); db.update(P('status/' + me()), { session: null }); } });
}
function logWorkout() {
  const min = Math.min(300, Math.max(1, +$('s-min').value || 0));
  const w = { uid: me(), type: sheetType, min, int: +$('s-int').value, note: $('s-note').value.trim(), d: Date.now() };
  const k = id(), before = score(me());
  db.set(P('workouts/' + k), w);
  db.set(P('feed/' + k), { uid: me(), kind: 'workout', d: w.d, w: { type: w.type, min: w.min, int: w.int, note: w.note } });
  setTimeout(() => toast(`+${score(me()) - before} Punkte`), 300);
}
$('p-add').onclick = () => sheet({ title: 'Workout nachtragen', extra: true, ok: logWorkout });
$('f-send').onclick = () => { const t = $('f-msg').value.trim(); if (!t) return; db.set(P('feed/' + id()), { uid: me(), kind: 'msg', text: t, d: Date.now() }); $('f-msg').value = ''; };
$('f-msg').onkeydown = e => e.key === 'Enter' && $('f-send').click();
$('p-invite').onclick = () => {
  const url = location.origin + location.pathname + '?crew=' + L.crew;
  const text = `Battle mich im Gym! Tritt meiner Crew bei (Code ${L.crew}):`;
  if (navigator.share) navigator.share({ title: 'GymBattle', text, url }).catch(() => {});
  else navigator.clipboard.writeText(text + ' ' + url).then(() => toast('Einladungslink kopiert'));
};
$('p-leave').onclick = () => { if (confirm('Crew wirklich verlassen? Deine Workouts bleiben in der Crew gespeichert.')) { db.update(P('status/' + me()), { online: false, session: null }); delete L.crew; saveL(); location.replace(location.pathname); } };

// ---------- Onboarding ----------
async function join(code) {
  const name = $('o-name').value.trim(); if (!name) return toast('Wie heißt du?');
  code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) return toast('Der Code hat 6 Zeichen');
  const members = await db.get(`crews/${code}/members`);
  if (!members && !$('o-new').dataset.creating) return toast('Crew nicht gefunden');
  L.name = name; L.crew = code; saveL();
  const color = COLORS[Object.keys(members || {}).length % COLORS.length];
  if (!members?.[me()]) {
    await db.set(`crews/${code}/members/${me()}`, { name, color, joined: Date.now() });
    await db.set(`crews/${code}/feed/${id()}`, { uid: me(), kind: 'join', d: Date.now() });
  } else await db.update(`crews/${code}/members/${me()}`, { name });
  history.replaceState(null, '', location.pathname);
  connect();
}
$('o-create').onclick = () => { const c = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join(''); $('o-new').dataset.creating = 1; join(c); };
$('o-codebtn').onclick = () => join($('o-codein').value);
$('o-joinbtn').onclick = () => join($('o-code').textContent);

// ---------- Live-Verbindung ----------
function connect() {
  db.presence(P('status/' + me()));
  db.listen(P('members'), v => { D.members = v || {}; if (!D.members[me()] && booted) { delete L.crew; saveL(); location.reload(); } render(); });
  db.listen(P('status'), v => {
    const prev = D.status; D.status = v || {};
    if (booted) for (const u in D.status) if (u !== me() && D.status[u]?.session && !prev[u]?.session) toast(`${mem(u).name} ist jetzt im Gym 🔥`);
    render();
  });
  db.listen(P('workouts'), v => { D.workouts = v || {}; render(); });
  db.listenLast(P('feed'), 100, v => {
    const prev = D.feed; D.feed = v || {};
    if (booted) for (const k in D.feed) { const f = D.feed[k]; if (!prev[k] && f.uid !== me() && f.kind === 'msg') toast(`${mem(f.uid).name}: ${f.text}`); }
    render();
  });
  setTimeout(() => booted = true, 1500);
  go('home');
}

if (isDemo) { $('demo').hidden = false; document.body.style.paddingTop = 'calc(30px + env(safe-area-inset-top))'; }
const inv = new URLSearchParams(location.search).get('crew');
if (L.name) $('o-name').value = L.name;
if (L.crew && (!inv || inv === L.crew)) connect();
else {
  if (inv) { $('o-join').hidden = false; $('o-new').hidden = true; $('o-code').textContent = inv.toUpperCase(); }
  go('start');
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && L.crew) db.update(P('status/' + me()), { online: true, seen: Date.now() }); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
