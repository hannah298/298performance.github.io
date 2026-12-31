import db, { isDemo, enablePush, pushSupported, call, stravaClientId } from './db.js';
import { EXERCISES, CATS, byId, figure, avatar, actor, DANCES, GEAR } from './exercises.js';

// Aktivitäten mit Punkte-Faktor: Ausdauer/Cardio ist anstrengender und zählt mehr
const ACT_GROUPS = {
  'Gym': { 'Kraft': 1, 'Push Day': 1, 'Pull Day': 1, 'Leg Day': 1, 'Abs Day': 1, 'Cardio': 1.5, 'HIIT': 1.5, 'Crossfit': 1.35, 'Functional Training': 1.25, 'Kettlebell': 1.25, 'Calisthenics': 1.15, 'Bodyweight': 1.15, 'Bauch-Beine-Po': 1.15, 'Stepper': 1.5, 'Crosstrainer': 1.5, 'Laufband': 1.5, 'Rudergerät': 1.5, 'Treppensteigen': 1.5 },
  'Ausdauer': { 'Laufen': 1.5, 'Radfahren': 1.5, 'Spinning': 1.5, 'Schwimmen': 1.7, 'Rudern': 1.5, 'Seilspringen': 1.5, 'Walking': 0.9, 'Nordic Walking': 1, 'Inlineskaten': 1.15, 'Trampolin': 1.25 },
  'Kurse & Tanz': { 'Kurs': 1.1, 'Tanzen': 1.2, 'Zumba': 1.2, 'Aerobic': 1.2, 'Jumping Fitness': 1.3, 'Barre': 1, 'Aqua-Fitness': 1, 'Pole Dance': 1.15 },
  'Kampfsport': { 'Boxen': 1.35, 'Kickboxen': 1.35, 'Kampfsport': 1.3 },
  'Ballsport': { 'Fußball': 1.25, 'Basketball': 1.25, 'Handball': 1.25, 'Hockey': 1.25, 'Volleyball': 1.15, 'Beachvolleyball': 1.2, 'Tennis': 1.2, 'Badminton': 1.2, 'Squash': 1.3, 'Tischtennis': 1, 'Padel': 1.2, 'Golf': 0.8 },
  'Outdoor': { 'Wandern': 1, 'Klettern': 1.15, 'Bouldern': 1.15, 'Skifahren': 1.15, 'Snowboarden': 1.15, 'Langlauf': 1.5, 'Eislaufen': 1.1, 'Surfen': 1.15, 'Stand-Up-Paddling': 1, 'Kajak': 1.1, 'Reiten': 0.9 },
  'Ruhig': { 'Yoga': 0.8, 'Pilates': 0.9, 'Dehnen': 0.7, 'Mobility': 0.7, 'Physio': 0.7, 'Spaziergang': 0.7 }
};
const ACTS = Object.assign({}, ...Object.values(ACT_GROUPS));
const TYPES = Object.keys(ACTS);
const factor = t => ACTS[t] ?? 1;
// Pastell-Palette: jede Person bekommt eine eigene Farbe (nach Beitrittsreihenfolge)
const COLORS = ['#a78bfa', '#f9a8d4', '#93c5fd', '#fdba74', '#86efac', '#fde68a', '#67e8f9', '#fca5a5', '#d8b4fe', '#bef264', '#a5b4fc', '#5eead4'];
const QUICK = ['Du schaffst das', 'Wer kommt heute mit?', 'Stark!', 'Keine Ausreden heute', 'Ich hol dich ein'];
const IC = {
  flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.5 2 1.5 3 2.5 3C11 9 11 6 12 3z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  crown: '<path d="M4 8l4 4 4-7 4 7 4-4-2 11H6z"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>',
  moon: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M8 3l4 6 4-6M12 12v6M10 14l2-2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-4 3.5-6 7-6s6 2 7 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .8 3.4 2.7 4 6"/>',
  mountain: '<path d="M3 20l6-11 4 6 3-4 5 9z"/>',
  dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  sparkle: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
};
const ic = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24">${IC[n]}</svg>`;
const REACTS = ['bolt', 'flame', 'heart'];
const isStrength = t => t === 'Kraft' || t === 'Push Day' || t === 'Pull Day' || t === 'Leg Day' || t === 'Abs Day';
const WEEK = 6048e5, DAY = 864e5, FEED_TTL = 7 * 864e5, MAX_SESSION = 4 * 36e5, MAX_LONG = 16 * 36e5, REST_PER_WEEK = 2;
// Challenge-Pool: jede Woche werden 6 davon ausgelost (für alle in der Gruppe gleich)
const mins = w => w.reduce((a, x) => a + x.min, 0);
const hourOf = x => new Date(x.d - x.min * 6e4).getHours();
const dayKeys = w => new Set(w.map(x => new Date(x.d).toDateString()));
const isCardio = x => ['Cardio', 'Laufen', 'Radfahren', 'Spinning', 'Schwimmen', 'Rudern', 'HIIT', 'Seilspringen', 'Stepper', 'Crosstrainer', 'Boxen', 'Crossfit'].includes(x.type);
const CHAL_POOL = [
  { id: 'w3', ic: 'flame', t: '3 Workouts', s: 'diese Woche', f: w => w.length >= 3 },
  { id: 'w5', ic: 'crown', t: '5 Workouts', s: 'diese Woche', f: w => w.length >= 5 },
  { id: 'm150', ic: 'clock', t: '150 Minuten', s: 'Trainingszeit', f: w => mins(w) >= 150 },
  { id: 'm300', ic: 'clock', t: '300 Minuten', s: 'Trainingszeit – für Profis', f: w => mins(w) >= 300 },
  { id: 'var3', ic: 'layers', t: '3 Sportarten', s: 'verschiedene', f: w => new Set(w.map(x => x.type)).size >= 3 },
  { id: 'hard2', ic: 'bolt', t: '2× hart', s: 'hohe Intensität', f: w => w.filter(x => x.int >= 1.6).length >= 2 },
  { id: 'pr', ic: 'trophy', t: 'Neuer Rekord', s: 'in einer Kraftübung', f: (w, lifts) => lifts.some(l => l.pr) },
  { id: 'lift5', ic: 'dumbbell', t: '5 Sätze eintragen', s: 'im Kraft-Bereich', f: (w, lifts) => lifts.length >= 5 },
  { id: 'lift3x', ic: 'dumbbell', t: '3 Übungen', s: 'verschiedene Kraftübungen', f: (w, lifts) => new Set(lifts.map(l => l.ex)).size >= 3 },
  { id: 'cardio2', ic: 'heart', t: '2× Cardio', s: 'Laufen, Rad, HIIT & Co.', f: w => w.filter(isCardio).length >= 2 },
  { id: 'cardio90', ic: 'heart', t: '90 Minuten Cardio', s: 'zusammengerechnet', f: w => mins(w.filter(isCardio)) >= 90 },
  { id: 'kraft3', ic: 'dumbbell', t: '3× Kraft', s: 'Krafttraining diese Woche', f: w => w.filter(x => isStrength(x.type)).length >= 3 },
  { id: 'long', ic: 'mountain', t: 'Langer Atem', s: 'ein Workout über 75 Minuten', f: w => w.some(x => x.min >= 75) },
  { id: 'early', ic: 'sun', t: 'Frühsport', s: 'ein Workout vor 8 Uhr', f: w => w.some(x => hourOf(x) < 8) },
  { id: 'late', ic: 'moon', t: 'Nachtschicht', s: 'ein Workout nach 20 Uhr', f: w => w.some(x => hourOf(x) >= 20) },
  { id: 'wknd', ic: 'star', t: 'Wochenend-Warrior', s: 'Samstag und Sonntag trainieren', f: w => { const d = new Set(w.map(x => new Date(x.d).getDay())); return d.has(6) && d.has(0); } },
  { id: 'days4', ic: 'target', t: '4 Tage aktiv', s: 'an 4 verschiedenen Tagen', f: w => dayKeys(w).size >= 4 },
  { id: 'row3', ic: 'flame', t: '3 Tage am Stück', s: 'ohne Pause trainieren', f: w => { const ds = [...new Set(w.map(x => Math.floor((x.d - new Date(x.d).getTimezoneOffset() * 6e4) / DAY)))].sort((a, b) => a - b); return ds.some((d, i) => ds[i + 2] === d + 2); } },
  { id: 'mon', ic: 'check', t: 'Starker Start', s: 'am Montag trainieren', f: w => w.some(x => new Date(x.d).getDay() === 1) },
  { id: 'calm', ic: 'sparkle', t: 'Achtsam', s: 'Yoga, Pilates oder Dehnen', f: w => w.some(x => ['Yoga', 'Pilates', 'Dehnen'].includes(x.type)) },
  { id: 'new', ic: 'medal', t: 'Mal was Neues', s: 'eine Sportart, die du diesen Monat noch nicht hattest', f: (w, l, u) => w.some(x => !wl(u).some(y => y.type === x.type && y.d < x.d && x.d - y.d < 30 * DAY)) },
  { id: 'team', ic: 'users', t: 'Gym-Date', s: 'zusammen trainieren – alle, die dabei waren, bekommen +25', shared: true, f: (w, l, u) => w.some(x => list(D.dates).some(dt => dayKey(dt.when) === dayKey(x.d) && dateDone(dt) && dateCrew(dt).includes(u))) },
  { id: 'w4', ic: 'flame', t: '4 Workouts', s: 'diese Woche', f: w => w.length >= 4 },
  { id: 'm200', ic: 'clock', t: '200 Minuten', s: 'Trainingszeit', f: w => mins(w) >= 200 },
  { id: 'days5', ic: 'target', t: '5 Tage aktiv', s: 'an 5 verschiedenen Tagen', f: w => dayKeys(w).size >= 5 },
  { id: 'hard3', ic: 'bolt', t: '3× hart', s: 'hohe Intensität', f: w => w.filter(x => x.int >= 1.6).length >= 3 },
  { id: 'double', ic: 'layers', t: 'Doppelschicht', s: '2 Workouts an einem Tag', f: w => { const c = {}; return w.some(x => (c[dayKey(x.d)] = (c[dayKey(x.d)] || 0) + 1) >= 2); } },
  { id: 'quick', ic: 'bolt', t: 'Quickies', s: '2 kurze Workouts bis 30 Minuten', f: w => w.filter(x => x.min <= 30).length >= 2 },
  { id: 'lunch', ic: 'sun', t: 'Mittagspause', s: 'ein Workout zwischen 11 und 14 Uhr', f: w => w.some(x => { const h = hourOf(x); return h >= 11 && h < 14; }) },
  { id: 'sun', ic: 'star', t: 'Sonntagsform', s: 'am Sonntag trainieren', f: w => w.some(x => new Date(x.d).getDay() === 0) },
  { id: 'fri', ic: 'moon', t: 'Feierabend-Freitag', s: 'Freitag nach 16 Uhr trainieren', f: w => w.some(x => new Date(x.d).getDay() === 5 && hourOf(x) >= 16) },
  { id: 'swim', ic: 'heart', t: 'Ab ins Wasser', s: 'Schwimmen oder Aqua-Fitness', f: w => w.some(x => ['Schwimmen', 'Aqua-Fitness'].includes(x.type)) },
  { id: 'run2', ic: 'heart', t: 'Runner', s: '2× Laufen oder Laufband', f: w => w.filter(x => ['Laufen', 'Laufband'].includes(x.type)).length >= 2 },
  { id: 'bike', ic: 'heart', t: 'Auf dem Rad', s: 'Radfahren oder Spinning', f: w => w.some(x => ['Radfahren', 'Spinning'].includes(x.type)) },
  { id: 'cardio150', ic: 'heart', t: '150 Minuten Cardio', s: 'zusammengerechnet', f: w => mins(w.filter(isCardio)) >= 150 },
  { id: 'dancecls', ic: 'sparkle', t: 'Kursliebe', s: 'ein Kurs oder Tanz-Workout', f: w => w.some(x => Object.keys(ACT_GROUPS['Kurse & Tanz']).includes(x.type)) },
  { id: 'outdoor', ic: 'mountain', t: 'Raus an die Luft', s: 'eine Outdoor-Aktivität', f: w => w.some(x => Object.keys(ACT_GROUPS['Outdoor']).includes(x.type) || ['Laufen', 'Radfahren', 'Walking', 'Nordic Walking', 'Spaziergang'].includes(x.type)) },
  { id: 'ball', ic: 'users', t: 'Ballgefühl', s: 'eine Ballsportart', f: w => w.some(x => Object.keys(ACT_GROUPS['Ballsport']).includes(x.type)) },
  { id: 'fight', ic: 'bolt', t: 'Fighter', s: 'Boxen, Kickboxen oder Kampfsport', f: w => w.some(x => Object.keys(ACT_GROUPS['Kampfsport']).includes(x.type)) },
  { id: 'legday', ic: 'dumbbell', t: 'Leg Day', s: 'Leg Day eintragen oder einen Satz Beine & Po', f: (w, lifts) => w.some(x => x.type === 'Leg Day') || lifts.some(l => byId(l.ex)?.cat === 'Beine & Po') },
  { id: 'upper', ic: 'dumbbell', t: 'Oberkörper-Tag', s: 'Push/Pull Day oder einen Satz Oberkörper', f: (w, lifts) => w.some(x => x.type === 'Push Day' || x.type === 'Pull Day') || lifts.some(l => byId(l.ex)?.cat === 'Oberkörper') },
  { id: 'pr2', ic: 'trophy', t: 'Doppelrekord', s: '2 neue Rekorde', f: (w, lifts) => lifts.filter(l => l.pr).length >= 2 },
];
const CHALS_PER_WEEK = 6;
const chalsFor = (w0 = weekStart()) => {
  let h = 2166136261; for (const ch of (L.crew || '') + w0) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => (h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0, h / 4294967296);
  return CHAL_POOL.map(c => ({ c, r: rnd() })).sort((a, b) => a.r - b.r).slice(0, CHALS_PER_WEEK).map(x => x.c);
};

const LK = 'gb3' + (isDemo ? db.uid : '');
const L = JSON.parse(localStorage.getItem(LK) || '{}');
const saveL = () => localStorage.setItem(LK, JSON.stringify(L));
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._); t._ = setTimeout(() => t.classList.remove('on'), 2800); };
const weekStart = (d = Date.now()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.getTime(); };
const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
// Punkte wachsen gleichmäßig mit der Dauer (kein Sockel pro Workout mehr): 45 min Kraft normal ≈ 29 P
const pts = w => Math.max(1, Math.round(w.min / 2 * w.int * factor(w.type)));
const e1rm = l => l.kg * (1 + l.reps / 30);
const fmtKg = n => (Math.round(n * 2) / 2).toLocaleString('de-DE');
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} min` : m < 1440 ? `vor ${Math.round(m / 60)} h` : `vor ${Math.round(m / 1440)} T`; };
const dur = (t, end = Date.now()) => { const s = Math.max(0, Math.floor((end - t) / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
// Eine Session zählt nur bis 4 Stunden als „live“ – danach gilt sie als vergessen.
const elapsed = s => (s.paused || Date.now()) - s.start;
// Lange Outdoor-Aktivitäten (Wandern, Skifahren …) laufen ohne 4-Stunden-Grenze; 16 h nur als Sicherheitsnetz.
const LONG_ACTS = new Set(['Wandern', 'Spaziergang', 'Skifahren', 'Snowboarden', 'Langlauf', 'Golf', 'Kajak', 'Stand-Up-Paddling', 'Reiten']);
const maxFor = s => LONG_ACTS.has(s.type) ? MAX_LONG : MAX_SESSION;
const live = s => s && elapsed(s) < maxFor(s) && (!s.paused || Date.now() - s.paused < maxFor(s)) ? s : null;

let D = { members: {}, status: {}, workouts: {}, feed: {}, lifts: {}, dates: {}, duels: {}, girls: {}, rest: {}, strava: {}, admin: null, meta: {} };
let view = 'home', seenFeed = +localStorage.getItem('gb2-seen') || Date.now(), booted = false;
const P = p => `crews/${L.crew}/${p}`;
const me = () => L.pid;
let colorKey = '', colorMap = {};
const colorOf = u => {
  const ids = Object.keys(D.members).sort((a, b) => (D.members[a].joined || 0) - (D.members[b].joined || 0) || (a < b ? -1 : 1));
  const k = ids.join(','); if (k !== colorKey) { colorKey = k; colorMap = {}; ids.forEach((id, i) => { colorMap[id] = COLORS[i % COLORS.length]; }); }
  return colorMap[u];
};
const mem = u => D.members[u] ? { ...D.members[u], color: colorOf(u) } : { name: '?', color: '#555' };
const av = (u, sm) => { const m = mem(u), s = D.status[u] || {}; return `<div class="av ${sm ? 'sm' : ''}" style="background:${m.color}">${esc(m.name[0]?.toUpperCase())}${sm ? '' : `<i class="${live(s.session) ? 'gym' : s.online ? 'on' : ''}"></i>`}</div>`; };
const list = (o, u) => Object.entries(o).map(([k, x]) => ({ k, ...x })).filter(x => !u || x.uid === u);
const wl = u => list(D.workouts, u);
const ll = u => list(D.lifts, u);
const week = (ws, w0 = weekStart()) => ws.filter(w => w.d >= w0 && w.d < w0 + WEEK).sort((a, b) => a.d - b.d);
const firstDone = (u, c, w0) => { const t = week(wl(u), w0), lifts = week(ll(u), w0); const ev = [...t.map(x => x.d), ...lifts.map(x => x.d)].sort((a, b) => a - b);
  for (const d of ev) if (c.f(t.filter(x => x.d <= d), lifts.filter(x => x.d <= d), u)) return d; return null; };
const winner = (c, w0) => { let best = null; for (const u in D.members) { const t = firstDone(u, c, w0); if (t != null && (!best || t < best.t)) best = { u, t }; } return best; };
// Zusammen trainiert: Gym-Date mit mind. 2 Zusagen, die an dem Tag beide ein Workout eingetragen haben -> Bonus für jede davon
const DATE_BONUS = 15;
// Zählt als „dabei“: zugesagt ODER ein Workout in der Nähe der Date-Zeit (±4 h). „Trainiert“: Workout am selben Tag bzw. ±12 h oder gerade live im Gym.
const near = (t, x, h) => Math.abs(t - x) <= h * 36e5;
const trainedOn = (u, t) => wl(u).some(w => dayKey(w.d) === dayKey(t) || near(w.d, t, 12)) || (!!live(D.status[u]?.session) && near(Date.now(), t, 12));
// Nur wer selbst zugesagt hat ("Bin dabei" / "Ich war dabei") und an dem Tag trainiert hat, zählt – keine automatische Zuordnung mehr
const dateCrew = x => Object.keys(D.members).filter(u => x.going?.[u] === true && trainedOn(u, x.when));
const dateDone = x => dateCrew(x).length >= 2;
const dateBonusList = (u, w0 = weekStart()) => { const seen = new Set(); return list(D.dates).filter(x => weekStart(x.when) === w0 && dateDone(x) && dateCrew(x).includes(u) && !seen.has(dayKey(x.when)) && seen.add(dayKey(x.when))); };
const dateBonus = (u, w0 = weekStart()) => dateBonusList(u, w0).length * DATE_BONUS;
// Punkte-Übersicht: woher kommen die Punkte?
function pointsLog(u, i) {
  const out = [], wks = seasonWeeks(i).filter(w0 => w0 <= weekStart()), INT = { 1: 'locker', 1.3: 'normal', 1.6: 'hart' };
  for (const w0 of wks) {
    week(wl(u), w0).forEach(w => out.push({ d: w.d, ic: 'flame', t: w.type, s: `${w.min} min · ${INT[w.int] || 'normal'}${factor(w.type) !== 1 ? ` · ×${String(factor(w.type)).replace('.', ',')}` : ''}${w.note ? ' · ' + w.note : ''}`, p: pts(w) }));
    chalsFor(w0).forEach(c => { if (gotChal(c, w0, u)) out.push({ d: c.shared ? firstDone(u, c, w0) : winner(c, w0).t, ic: c.ic, t: `Challenge: ${c.t}`, s: c.shared ? 'gemeinsam geschafft' : 'zuerst geschafft', p: 25, bonus: 1 }); });
    dateBonusList(u, w0).forEach(x => out.push({ d: x.when, ic: 'users', t: 'Gym-Date', s: 'zusammen mit ' + dateCrew(x).filter(v => v !== u).map(v => mem(v).name).join(', '), p: DATE_BONUS, bonus: 1 }));
  }
  const lp = i === seasonIdx() ? livePts(u) : 0; if (lp) out.push({ d: Date.now(), ic: 'bolt', t: 'Läuft gerade', s: `${D.status[u].session.type} · live, endgültig beim Beenden`, p: lp, live: 1 });
  return out.sort((a, b) => b.d - a.d);
}
function pointsSheet(u, i = seasonIdx()) {
  const log = pointsLog(u, i), total = log.reduce((a, x) => a + x.p, 0), bonus = log.filter(x => x.bonus).reduce((a, x) => a + x.p, 0);
  const days = []; log.forEach(x => { const k = dayKey(x.d); let g = days.find(d => d.k === k); if (!g) days.push(g = { k, d: x.d, items: [] }); g.items.push(x); });
  const dl = d => dayKey(d) === dayKey(Date.now()) ? 'Heute' : dayKey(d) === dayKey(Date.now() - DAY) ? 'Gestern' : new Date(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  openSheet(`<div class="ptsh"><div class="item" style="padding:0 0 6px">${av(u)}<div class="grow"><h3 style="margin:0">${esc(mem(u).name)}</h3><div class="s muted">Saison ${i + 1}${u === me() ? ' · deine Punkte' : ''}</div></div><div class="ptot"><b>${total}</b><span>Punkte</span></div></div>
    <div class="psplit"><div><b>${total - bonus}</b><span>aus Workouts</span></div><div><b>${bonus}</b><span>Bonus</span></div><div><b>${log.filter(x => !x.bonus && !x.live).length}</b><span>Workouts</span></div></div>
    ${days.map(g => `<div class="pday"><div class="pdh"><span>${dl(g.d)}</span><b>+${g.items.reduce((a, x) => a + x.p, 0)}</b></div>${g.items.map(x => `<div class="pit ${x.bonus ? 'bonus' : ''} ${x.live ? 'live' : ''}">${ic(x.ic)}<div class="grow"><div class="t">${esc(x.t)}</div><div class="s">${esc(x.s)}</div></div><span>+${x.p}</span></div>`).join('')}</div>`).join('') || '<div class="empty">In dieser Saison noch keine Punkte.</div>'}
    <button class="btn" data-close>Schließen</button></div>`);
}
const gotChal = (c, w0, u) => c.shared ? firstDone(u, c, w0) != null : winner(c, w0)?.u === u;
const score = (u, w0) => dateBonus(u, w0) + week(wl(u), w0).reduce((a, w) => a + pts(w), 0) + chalsFor(w0).filter(c => gotChal(c, w0, u)).length * 25;
// ---------- Saisons: 6 Wochen, danach geht es bei 0 los ----------
const SEASON_WEEKS = 6;
const REWARDS = ['Die anderen spendieren dir einen Kaffee', 'Ein Protein-Shake geht auf die anderen', 'Du darfst ein Workout für alle aussuchen',
  'Letzter Platz macht 50 Burpees – mit Beweisvideo', 'Alle schicken dir ihren besten Gym-Song', 'Ein Snack deiner Wahl geht auf die anderen',
  'Die anderen schreiben dir eine Lobeshymne in den Feed', 'Du bestimmst das Motto für die nächste Saison', 'Letzter Platz macht 3 Minuten Plank für dich',
  'Ein Smoothie geht auf die anderen'];
const seasonAnchor = () => weekStart(D.meta.created || Math.min(Date.now(), ...Object.values(D.members).map(m => m.joined || Date.now())));
const seasonIdx = (t = Date.now()) => Math.max(0, Math.floor((weekStart(t) - seasonAnchor() + 12 * 36e5) / (SEASON_WEEKS * WEEK)));
const seasonWeeks = i => Array.from({ length: SEASON_WEEKS }, (_, k) => weekStart(seasonAnchor() + (i * SEASON_WEEKS + k) * WEEK + 3 * DAY));
const seasonEnd = i => weekStart(seasonAnchor() + ((i + 1) * SEASON_WEEKS) * WEEK + 3 * DAY);
const seasonScore = (u, i) => seasonWeeks(i).filter(w0 => w0 <= weekStart()).reduce((a, w0) => a + score(u, w0), 0);
// Live-Punkte: laufendes Workout zählt schon mit (Intensität „Normal“ angenommen, endgültig beim Beenden)
const livePts = u => { const s = live(D.status[u]?.session); const min = s ? Math.floor(elapsed(s) / 6e4) : 0; return min >= 1 ? pts({ type: s.type, min, int: 1.3 }) : 0; };
const isGirl = u => !!D.girls[u];
const seasonRank = (i, only) => Object.keys(D.members).filter(u => !only || only(u)).map(u => ({ u, lp: i === seasonIdx() ? livePts(u) : 0 })).map(r => ({ ...r, p: seasonScore(r.u, i) + r.lp })).sort((a, b) => b.p - a.p || (D.members[a.u].joined || 0) - (D.members[b.u].joined || 0));
const seasonWinner = (i, only) => { const r = seasonRank(i, only); return r[0]?.p > 0 && r[0].p > (r[1]?.p ?? -1) ? r[0].u : null; };
const reward = i => { let h = 7; for (const ch of (L.crew || '') + i) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return REWARDS[h % REWARDS.length]; };
const crown = u => { const i = seasonIdx(); return i > 0 && seasonWinner(i - 1) === u ? ` <span class="crownmark" title="Sieg in der letzten Saison">${ic('crown')}</span>` : ''; };
// ---------- Figuren gestalten & Medaille ----------
const girlsChamp = u => { const i = seasonIdx(); return i > 0 && isGirl(u) && seasonWinner(i - 1, isGirl) === u; };
const champion = u => { const i = seasonIdx(); return i > 0 && seasonWinner(i - 1) === u; };
const gearOf = (u, medal = champion(u)) => ({ ...(mem(u).gear || {}), medal: !!medal });
const GEAR_REQ = {
  cap: { t: 'frei' }, band: { t: 'frei' },
  chain: { t: '5 Abzeichen', ok: u => Object.keys(owned(u)).length >= 5 },
  wings: { t: '12 Abzeichen', ok: u => Object.keys(owned(u)).length >= 12 },
  shades: { t: '3 Abzeichen', ok: u => Object.keys(owned(u)).length >= 3 },
  cape: { t: '8 Abzeichen', ok: u => Object.keys(owned(u)).length >= 8 },
  crown: { t: 'eine Woche gewinnen', ok: u => !!owned(u).win1 || pastWeeks(52).some(w0 => weekWinner(w0) === u) }
};
const gearOk = (u, item) => !GEAR_REQ[item]?.ok || GEAR_REQ[item].ok(u);
function gearSheet() {
  const cur = { head: null, face: null, neck: null, back: null, ...(mem(me()).gear || {}) };
  const row = (slot, label) => `<label>${label}</label><div class="seg multi" data-slot="${slot}"><button data-item="" class="${!cur[slot] ? 'on' : ''}">Nichts</button>${Object.entries(GEAR[slot]).map(([k, t]) => {
    const ok = gearOk(me(), k); return `<button data-item="${k}" class="${cur[slot] === k ? 'on' : ''} ${ok ? '' : 'locked'}" ${ok ? '' : `data-why="${GEAR_REQ[k].t}"`}>${ok ? '' : ic('lock')}${t}</button>`; }).join('')}</div>`;
  openSheet(`<h3>Figur gestalten</h3><div class="gearprev"><svg class="av3d" id="s-prev"></svg></div>
    ${row('head', 'Kopf')}${row('face', 'Gesicht')}${row('neck', 'Hals')}${row('back', 'Rücken')}
    <p class="muted" style="font-size:12px;margin:10px 0">Wer die Saison gewinnt, trägt automatisch die goldene Medaille – bis zur nächsten Siegerehrung.</p>
    <div class="row"><button class="btn" data-close>Abbrechen</button><button class="btn primary" id="s-ok">Speichern</button></div>`, c => {
    let stop = null; const draw = () => { stop?.(); stop = avatar(c.querySelector('#s-prev'), mem(me()).color, 1, false, { ...cur, medal: champion(me()) }); };
    draw(); sheetStop = () => stop?.();
    c.querySelectorAll('[data-slot] button').forEach(b => b.onclick = () => {
      if (b.dataset.why) return toast(`Freischalten: ${b.dataset.why}`);
      const slot = b.parentElement.dataset.slot; cur[slot] = b.dataset.item || null;
      b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw();
    });
    c.querySelector('#s-ok').onclick = async () => { await db.set(P(`members/${me()}/gear`), { head: cur.head, face: cur.face, neck: cur.neck, back: cur.back }); closeSheet(); toast('Deine Figur ist gespeichert'); };
  });
}

// ---------- Duelle 1 gegen 1 ----------
const DUEL_M = {
  min: { t: 'Minuten', f: (ws, u) => ws.reduce((a, w) => a + w.min, 0) + (live(D.status[u]?.session) ? Math.floor(elapsed(D.status[u].session) / 6e4) : 0) },
  pts: { t: 'Punkte', f: (ws, u) => ws.reduce((a, w) => a + pts(w), 0) + livePts(u) },
  n: { t: 'Workouts', f: ws => ws.length }
};
const STAKES = ['Wer verliert, zahlt einen Kaffee', '20 Burpees mit Beweisvideo', 'Wer gewinnt, wählt den nächsten Gym-Song', 'Ein Protein-Riegel', 'Ehre und Ruhm'];
const duelVal = (x, u) => (DUEL_M[x.metric] || DUEL_M.min).f(wl(u).filter(w => w.d >= new Date(x.start).setHours(0, 0, 0, 0) && w.d < x.end), u);
const duelState = x => !x.acc ? (x.end > Date.now() ? 'pending' : 'expired') : Date.now() < x.end ? 'active' : 'done';
const duelWinner = x => { const a = duelVal(x, x.from), b = duelVal(x, x.to); return a === b ? null : a > b ? x.from : x.to; };
function renderDuels() {
  const ds = list(D.duels).filter(x => D.members[x.from] && D.members[x.to] && (duelState(x) === 'pending' || duelState(x) === 'active' || (duelState(x) === 'done' && Date.now() - x.end < 3 * DAY))).sort((a, b) => a.end - b.end);
  $('h-duels').innerHTML = ds.map(x => {
    const st = duelState(x), a = duelVal(x, x.from), b = duelVal(x, x.to), m = Math.max(1, a, b), unit = (DUEL_M[x.metric] || DUEL_M.min).t;
    const left = Math.max(0, Math.ceil((x.end - Date.now()) / DAY)), win = st === 'done' ? duelWinner(x) : null;
    const side = (u, v) => `<div class="dside ${win === u ? 'win' : ''}">${av(u, 1)}<div class="grow"><div class="t">${esc(mem(u).name)}${u === me() ? ' <span class="muted">(du)</span>' : ''}${win === u ? ` <span class="crownmark">${ic('crown')}</span>` : ''}</div><div class="barw"><b style="width:${v / m * 100}%"></b></div></div><span class="v">${v}</span></div>`;
    const status = st === 'pending' ? (x.to === me() ? `<div class="row"><button class="btn" data-dno="${x.k}">Ablehnen</button><button class="btn primary" data-dyes="${x.k}">Annehmen</button></div>` : `<p class="muted dnote">Wartet auf ${esc(mem(x.to).name)} …${x.from === me() ? ` <button class="link" data-dno="${x.k}">Zurückziehen</button>` : ''}</p>`)
      : st === 'active' ? `<p class="muted dnote">noch ${left} ${left === 1 ? 'Tag' : 'Tage'}</p>` : `<p class="dnote"><b>${win ? esc(mem(win).name) + ' gewinnt!' : 'Unentschieden!'}</b></p>`;
    return `<div class="card duel ${st}"><div class="dhead"><span class="pill">${ic('bolt')} Duell · ${unit}</span>${x.stake ? `<span class="stake">Einsatz: ${esc(x.stake)}</span>` : ''}</div>${side(x.from, a)}${side(x.to, b)}${status}</div>`;
  }).join('') || `<div class="empty" style="padding:6px 0 4px">Kein Duell am Laufen. Fordere jemanden heraus!</div>`;
  $('h-duels').querySelectorAll('[data-dyes]').forEach(b => b.onclick = async () => { const x = D.duels[b.dataset.dyes]; await db.set(P(`duels/${b.dataset.dyes}/acc`), true); db.set(P('feed/' + id()), { uid: me(), kind: 'msg', text: `Duell gegen ${mem(x.from).name} angenommen – ${(DUEL_M[x.metric] || DUEL_M.min).t}${x.stake ? ', Einsatz: ' + x.stake : ''}. Viel Erfolg euch beiden!`, d: Date.now() }); toast('Duell angenommen'); });
  $('h-duels').querySelectorAll('[data-dno]').forEach(b => b.onclick = () => db.set(P(`duels/${b.dataset.dno}`), null));
}
function duelSheet() {
  const others = Object.keys(D.members).filter(u => u !== me());
  if (!others.length) return toast('Lade erst jemanden in die Gruppe ein');
  openSheet(`<h3>Zum Duell herausfordern</h3>
    <label>Gegen wen?</label><div class="chips" id="s-opp">${others.map((u, i) => `<button type="button" class="chip ${i ? '' : 'on'}" data-u="${u}">${esc(mem(u).name)}</button>`).join('')}</div>
    <label>Wer hat mehr …</label><div class="seg multi" id="s-met">${Object.entries(DUEL_M).map(([k, m], i) => `<button data-m="${k}" class="${i ? '' : 'on'}">${m.t}</button>`).join('')}</div>
    <label>Wie lange?</label><div class="seg multi" id="s-len"><button data-l="week" class="on">Bis Sonntag</button><button data-l="3">3 Tage</button><button data-l="7">7 Tage</button></div>
    <label>Einsatz (optional)</label><input id="s-stake" maxlength="80" placeholder="z. B. Wer verliert, zahlt einen Kaffee">
    <div class="chips" id="s-sugg">${STAKES.map(t => `<button type="button" class="chip">${t}</button>`).join('')}</div>
    <div class="row"><button class="btn" data-close>Abbrechen</button><button class="btn primary" id="s-ok">Herausfordern</button></div>`, c => {
    const pick = sel => c.querySelectorAll(sel + ' button').forEach(b => b.onclick = () => c.querySelectorAll(sel + ' button').forEach(x => x.classList.toggle('on', x === b)));
    pick('#s-opp'); pick('#s-met'); pick('#s-len');
    c.querySelectorAll('#s-sugg .chip').forEach(b => b.onclick = () => { c.querySelector('#s-stake').value = b.textContent; });
    c.querySelector('#s-ok').onclick = async () => {
      const to = c.querySelector('#s-opp .on').dataset.u, metric = c.querySelector('#s-met .on').dataset.m, l = c.querySelector('#s-len .on').dataset.l;
      const start = Date.now(), end = l === 'week' ? weekStart() + WEEK : start + +l * DAY, stake = c.querySelector('#s-stake').value.trim(), k = id();
      try {
        await db.set(P('duels/' + k), { from: me(), to, metric, start, end, stake, created: start });
        db.set(P('feed/' + k), { uid: me(), kind: 'duel', to, text: `${(DUEL_M[metric]).t}${stake ? ' · Einsatz: ' + stake : ''}`, d: start });
        closeSheet(); toast(`${mem(to).name} ist herausgefordert`);
      } catch (e) { toast('Konnte nicht gespeichert werden (' + (e.code || e.message) + ') – sind die neuen Regeln in Firebase eingetragen?'); }
    };
  });
}

// ---------- Ruhmeshalle ----------
function seasonStats(i) {
  const a = seasonWeeks(i)[0], b = seasonEnd(i), ws = list(D.workouts).filter(w => D.members[w.uid] && w.d >= a && w.d < b);
  const by = f => { const m = {}; ws.forEach(w => m[w.uid] = (m[w.uid] || 0) + f(w)); return Object.entries(m).sort((x, y) => y[1] - x[1])[0]; };
  const types = {}; ws.forEach(w => types[w.type] = (types[w.type] || 0) + 1);
  const longest = ws.slice().sort((x, y) => y.min - x.min)[0];
  let bestWeek = null; seasonWeeks(i).filter(w0 => w0 <= weekStart()).forEach(w0 => Object.keys(D.members).forEach(u => { const p = score(u, w0); if (!bestWeek || p > bestWeek.p) bestWeek = { u, p }; }));
  const prs = list(D.lifts).filter(l => l.pr && l.d >= a && l.d < b && D.members[l.uid]).length;
  const together = list(D.dates).filter(x => x.when >= a && x.when < b && dateDone(x)).length;
  return { n: ws.length, h: Math.round(ws.reduce((s, w) => s + w.min, 0) / 6) / 10, top: Object.entries(types).sort((x, y) => y[1] - x[1])[0]?.[0], longest, most: by(() => 1), mins: by(w => w.min), bestWeek, prs, together };
}
function openHall() {
  const si = seasonIdx(), fmt = d => new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
  const seasons = Array.from({ length: si + 1 }, (_, k) => si - k);
  const tile = (label, val, sub) => `<div class="htile"><span>${label}</span><b>${val}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
  const nm = u => u ? esc(mem(u).name) : '–';
  const exhibits = seasons.map(i => {
    const rows = seasonRank(i), cur = i === si, win = cur ? null : seasonWinner(i), st = seasonStats(i), top = rows.slice(0, 3);
    return `<section class="exhibit" data-i="${i}">
      <div class="ex-head"><span class="ex-tag">${cur ? 'Aktuelle Saison' : 'Saison ' + (i + 1)}</span>
        <h4>${cur ? `Saison ${i + 1} läuft` : win ? `${nm(win)}` : 'Unentschieden'}</h4>
        <p>${fmt(seasonWeeks(i)[0])} – ${fmt(seasonEnd(i) - DAY)}${cur ? ` · noch ${Math.max(1, Math.ceil((seasonEnd(i) - Date.now()) / DAY))} Tage` : win ? ' · Saisonsieg' : ''}</p></div>
      <div class="spot"><div class="podium big hallpod">${[1, 0, 2].map(k => top[k] ? `<div class="pd p${k + 1}"><svg class="av3d" data-u="${top[k].u}" data-place="${k + 1}" data-medal="${top[k].u === win ? 1 : ''}"></svg><div class="pn">${nm(top[k].u)}</div><div class="pp">${top[k].p} P</div></div>` : '<div class="pd"></div>').join('')}</div><div class="plinth"></div></div>
      <div class="plaque">${ic('trophy')}<div><span>${cur ? 'Preis dieser Saison' : 'Preis'}</span><b>${esc(reward(i))}</b></div></div>
      ${isGirl(me()) ? (() => { const g = seasonRank(i, isGirl), gw = cur ? null : seasonWinner(i, isGirl), gt = g.slice(0, 3); return `<div class="girlshall"><p class="gh-tag">Girls-Wertung · privat</p><h5>${cur ? 'Wer führt?' : gw ? nm(gw) : 'Unentschieden'}</h5>
        <div class="podium big hallpod">${[1, 0, 2].map(k => gt[k] ? `<div class="pd p${k + 1}"><svg class="av3d" data-u="${gt[k].u}" data-place="${k + 1}" data-medal="${gt[k].u === gw ? 'rose' : ''}"></svg><div class="pn">${nm(gt[k].u)}</div><div class="pp">${gt[k].p} P</div></div>` : '<div class="pd"></div>').join('')}</div>
        <div class="plaque rose">${ic('crown')}<div><span>Girls-Preis</span><b>${esc(reward('g' + i))}</b></div></div></div>`; })() : ''}
      <div class="hgrid">
        ${tile('Workouts', st.n)}${tile('Stunden', String(st.h).replace('.', ','))}
        ${tile('Top-Sport', esc(st.top || '–'))}${tile('Fleißigste', nm(st.most?.[0]), st.most ? st.most[1] + (st.most[1] === 1 ? ' Workout' : ' Workouts') : '')}
        ${tile('Längstes Workout', st.longest ? st.longest.min + ' min' : '–', st.longest ? nm(st.longest.uid) + ' · ' + esc(st.longest.type) : '')}${tile('Beste Woche', st.bestWeek?.p ? st.bestWeek.p + ' P' : '–', st.bestWeek?.p ? nm(st.bestWeek.u) : '')}
        ${tile('Meiste Minuten', st.mins ? st.mins[1] + ' min' : '–', st.mins ? nm(st.mins[0]) : '')}${tile('Rekorde', st.prs)}
        ${tile('Zusammen trainiert', st.together + '×')}${tile('Teilnehmende', rows.length)}
      </div>
      <div class="hrank">${rows.map((r, k) => `<div class="item"><span class="rank">${k + 1}</span>${av(r.u, 1)}<div class="grow"><div class="t">${nm(r.u)}</div></div><span class="v">${r.p}</span></div>`).join('')}</div>
    </section>`;
  }).join('');
  openSheet(`<div class="hall"><header class="hall-top"><div><p class="eyebrow">Ruhmeshalle</p><h3>${esc(D.meta.name || L.group || '')}</h3></div><button class="hx" data-close aria-label="Schließen">×</button></header>
    <div class="hall-track" id="hall-track">${exhibits}</div>
    <div class="hall-nav"><button id="hall-prev" aria-label="Zurück">‹</button><div class="hall-dots">${seasons.map((i, k) => `<i data-k="${k}" class="${k ? '' : 'on'}"></i>`).join('')}</div><button id="hall-next" aria-label="Weiter">›</button></div></div>`, c => {
    const stops = []; c.querySelectorAll('.hallpod svg.av3d').forEach(sv => stops.push(avatar(sv, mem(sv.dataset.u).color, +sv.dataset.place, false, gearOf(sv.dataset.u, sv.dataset.medal === 'rose' ? 'rose' : !!sv.dataset.medal))));
    sheetStop = () => stops.forEach(f => f());
    const tr = c.querySelector('#hall-track'), dots = [...c.querySelectorAll('.hall-dots i')], cur = () => Math.round(tr.scrollLeft / tr.clientWidth);
    const go = k => tr.scrollTo({ left: Math.max(0, Math.min(dots.length - 1, k)) * tr.clientWidth, behavior: 'smooth' });
    c.querySelector('#hall-prev').onclick = () => go(cur() - 1); c.querySelector('#hall-next').onclick = () => go(cur() + 1);
    dots.forEach(d => d.onclick = () => go(+d.dataset.k));
    tr.onscroll = () => { const k = cur(); dots.forEach((d, j) => d.classList.toggle('on', j === k)); };
  });
}

// ---------- Jahresrückblick (wie eine Story, spielt nach Neujahr automatisch) ----------
const MOVE_OF = t => ({ 'Kraft': 'squat', 'Push Day': 'bench', 'Pull Day': 'row', 'Leg Day': 'squat', 'Abs Day': 'crunch', 'Kettlebell': 'goblet', 'Calisthenics': 'pullup', 'Bodyweight': 'pushup', 'Bauch-Beine-Po': 'hipthrust', 'HIIT': 'climber', 'Crossfit': 'climber', 'Functional Training': 'lunge',
  'Seilspringen': 'jack', 'Jumping Fitness': 'jack', 'Aerobic': 'jack', 'Zumba': 'dance', 'Tanzen': 'dance', 'Pole Dance': 'dance', 'Barre': 'calf', 'Kurs': 'jack',
  'Boxen': 'punch', 'Kickboxen': 'punch', 'Kampfsport': 'punch', 'Yoga': 'tree', 'Pilates': 'plank', 'Dehnen': 'tree', 'Mobility': 'tree', 'Physio': 'bridge',
  'Schwimmen': 'swim', 'Aqua-Fitness': 'swim', 'Rudern': 'row', 'Rudergerät': 'row', 'Kajak': 'swim', 'Stand-Up-Paddling': 'swim' }[t] || 'run');
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
function yearStats(u, Y) {
  const a = new Date(Y, 0, 1).getTime(), b = new Date(Y + 1, 0, 1).getTime(), inY = t => t >= a && t < b;
  const ws = wl(u).filter(w => inY(w.d)).sort((x, y) => x.d - y.d), cnt = f => { const m = {}; ws.forEach(w => { const k = f(w); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  const days = [...new Set(ws.map(w => dayKey(w.d)))].map(k => new Date(k + 'T12:00').getTime()).sort((x, y) => x - y);
  let run = 0, best = 0; days.forEach((d, i) => { run = i && Math.round((d - days[i - 1]) / DAY) === 1 ? run + 1 : 1; best = Math.max(best, run); });
  const hours = ws.map(w => new Date(w.d - w.min * 6e4).getHours()), early = hours.filter(h => h < 9).length, night = hours.filter(h => h >= 19).length;
  const lifts = list(D.lifts, u).filter(l => inY(l.d)), bestLift = {}; lifts.forEach(l => { const x = byId(l.ex); if (!x || x.time) return; if (!bestLift[l.ex] || l.kg > bestLift[l.ex].kg) bestLift[l.ex] = l; });
  const weeks = []; for (let w0 = weekStart(a + 3 * DAY); w0 < b; w0 += WEEK) weeks.push(w0);
  const yp = v => weeks.reduce((s, w0) => s + score(v, w0), 0), rank = Object.keys(D.members).map(v => ({ v, p: yp(v) })).sort((x, y) => y.p - x.p);
  const seasonsWon = Array.from({ length: seasonIdx() }, (_, i) => i).filter(i => seasonWinner(i) === u && new Date(seasonEnd(i) - DAY).getFullYear() === Y).length;
  const weeksWon = weeks.filter(w0 => w0 + WEEK <= Date.now() && weekWinner(w0) === u).length;
  return { Y, ws, n: ws.length, min: ws.reduce((x, w) => x + w.min, 0), types: cnt(w => w.type), month: cnt(w => new Date(w.d).getMonth())[0], wday: cnt(w => new Date(w.d).getDay())[0],
    longest: ws.slice().sort((x, y) => y.min - x.min)[0], streak: best, early, night, prs: lifts.filter(l => l.pr).length,
    lifts: Object.values(bestLift).sort((x, y) => y.kg - x.kg).slice(0, 3), points: rank.find(r => r.v === u)?.p || 0, rank: rank.findIndex(r => r.v === u) + 1, crew: rank.length,
    together: list(D.dates).filter(x => inY(x.when) && dateDone(x) && dateCrew(x).includes(u)).length,
    badges: Object.entries(owned(u)).filter(([, t]) => inY(t)).map(([k]) => badgeById(k)).filter(Boolean), seasonsWon, weeksWon };
}
const vibe = st => {
  const share = (x) => st.n ? x / st.n : 0, cardio = st.ws.filter(isCardio).length;
  if (st.streak >= 14) return ['Unaufhaltsam', `${st.streak} Tage am Stück – dich hält nichts auf.`];
  if (share(st.early) > 0.4) return ['Early Bird', 'Während andere schlafen, bist du schon fertig.'];
  if (share(st.night) > 0.4) return ['Night Owl', 'Wenn es dunkel wird, wirst du stark.'];
  if (st.types.length >= 6) return ['Allround-Talent', `${st.types.length} Sportarten – du kannst einfach alles.`];
  if (isStrength(st.types[0]?.[0])) return ['Kraftpaket', 'Gewichte haben vor dir Respekt.'];
  if (share(cardio) > 0.5) return ['Ausdauer-Maschine', 'Dein Puls kennt keinen Feierabend.'];
  return ['Durchstarter-Energie', 'Das war erst der Anfang.'];
};
function showWrapped(Y) {
  const u = me(), st = yearStats(u, Y), m = mem(u), gear = gearOf(u), fmt = n => n.toLocaleString('de-DE');
  if (!st.n) return toast(`Für ${Y} gibt es noch keine Workouts`);
  const top = st.types.slice(0, 5), topMax = top[0]?.[1] || 1, [vt, vs] = vibe(st), cur = Y === new Date().getFullYear();
  const slides = [
    { bg: 'w1', fig: 'wave', html: `<p class="wk-eyebrow">${esc(D.meta.name || L.group || '')}</p><h1 class="wk-big">Dein<br>${Y}${cur ? '<br><span class="wk-sm">bis jetzt</span>' : ''}</h1><p class="wk-sub">Hey ${esc(m.name)}! Lass uns zurückschauen.</p>` },
    { bg: 'w2', fig: 'run', html: `<p class="wk-eyebrow">Du hast trainiert</p><h1 class="wk-num"><span data-count="${st.n}">0</span>×</h1><p class="wk-sub">Das sind <b><span data-count="${Math.round(st.min / 60)}">0</span> Stunden</b> – oder ${fmt(st.min)} Minuten Schweiß.</p>` },
    { bg: 'w3', fig: MOVE_OF(top[0][0]), html: `<p class="wk-eyebrow">Deine Nummer 1</p><h1 class="wk-big">${esc(top[0][0])}</h1><div class="wk-bars">${top.map(([t, c], i) => `<div class="wk-bar" style="--d:${i * 0.15}s"><span>${i + 1}. ${esc(t)}</span><b style="--w:${c / topMax * 100}%"></b><em>${c}×</em></div>`).join('')}</div>` },
    { bg: 'w4', fig: st.early >= st.night ? 'cheer' : 'dance', html: `<p class="wk-eyebrow">Dein Rhythmus</p><h1 class="wk-mid">${MONTHS[st.month[0]]}</h1><p class="wk-sub">war dein stärkster Monat mit <b>${st.month[1]} Workouts</b>.</p><div class="wk-chips"><span>Lieblingstag<b>${WDAYS[st.wday[0]]}</b></span><span>Vor 9 Uhr<b>${st.early}×</b></span><span>Nach 19 Uhr<b>${st.night}×</b></span></div>` },
    { bg: 'w5', fig: MOVE_OF(st.longest.type), html: `<p class="wk-eyebrow">Ausdauer pur</p><h1 class="wk-num"><span data-count="${st.longest.min}">0</span><small> min</small></h1><p class="wk-sub">Dein längstes Workout: <b>${esc(st.longest.type)}</b> am ${new Date(st.longest.d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}.</p><div class="wk-chips"><span>Längste Serie<b>${st.streak} ${st.streak === 1 ? 'Tag' : 'Tage'}</b></span></div>` },
    ...(st.lifts.length ? [{ bg: 'w6', fig: st.lifts[0].ex, html: `<p class="wk-eyebrow">Deine Rekorde</p><h1 class="wk-num"><span data-count="${st.prs}">0</span><small> neue PRs</small></h1><div class="wk-list">${st.lifts.map((l, i) => `<div style="--d:${i * 0.2}s"><span>${esc(byId(l.ex).name)}</span><b>${fmtKg(l.kg)} kg × ${l.reps}</b></div>`).join('')}</div>` }] : []),
    { bg: 'w7', fig: st.rank === 1 ? 'cheer' : 'wave', html: `<p class="wk-eyebrow">In deiner Crew</p><h1 class="wk-num">#${st.rank}<small> von ${st.crew}</small></h1><p class="wk-sub"><b><span data-count="${st.points}">0</span> Punkte</b> im ganzen Jahr.</p><div class="wk-chips"><span>Wochensiege<b>${st.weeksWon}</b></span><span>Saisonsiege<b>${st.seasonsWon}</b></span><span>Zusammen trainiert<b>${st.together}×</b></span></div>` },
    ...(st.badges.length ? [{ bg: 'w8', fig: 'cheer', html: `<p class="wk-eyebrow">Freigeschaltet</p><h1 class="wk-num"><span data-count="${st.badges.length}">0</span><small> Abzeichen</small></h1><div class="wk-badges">${st.badges.slice(0, 9).map((b, i) => `<div style="--d:${i * 0.1}s">${badgeIcon(b, 1)}<span>${b.t}</span></div>`).join('')}</div>` }] : []),
    { bg: 'w9', fig: m.dance === 'twerk' ? 'twerk' : 'dance', html: `<p class="wk-eyebrow">Dein Gym-Typ ${Y}</p><h1 class="wk-big">${vt}</h1><p class="wk-sub">${vs}</p><div class="wk-sum"><div><b>${st.n}</b><span>Workouts</span></div><div><b>${Math.round(st.min / 60)}</b><span>Stunden</span></div><div><b>${esc(top[0][0])}</b><span>Top-Sport</span></div><div><b>${st.streak}</b><span>Tage Serie</span></div></div><button class="btn primary wk-done" data-close>Auf ein starkes ${cur ? Y + 1 : Y + 1}!</button>` }
  ];
  openSheet(`<div class="wrap"><div class="wk-prog">${slides.map(() => '<i><b></b></i>').join('')}</div><button class="hx wk-x" data-close aria-label="Schließen">×</button>
    <div class="wk-stage" id="wk-stage"></div></div>`, c => {
    const stage = c.querySelector('#wk-stage'), bars = [...c.querySelectorAll('.wk-prog b')], DUR = 6500;
    let k = 0, el = 0, last = 0, paused = false, stopFig = null, raf = 0, alive = true;
    const show = i => {
      k = Math.max(0, Math.min(slides.length - 1, i)); const sl = slides[k];
      stopFig?.(); stage.className = 'wk-stage ' + sl.bg;
      stage.innerHTML = `<div class="wk-slide">${sl.html}</div><svg class="wk-fig"></svg>`;
      stopFig = actor(stage.querySelector('.wk-fig'), m.color, sl.fig, gear, { yaw: 0.5 });
      stage.querySelectorAll('[data-count]').forEach(e => { const to = +e.dataset.count, s0 = performance.now(); const f = n => { const p = Math.min(1, (n - s0) / 1400); e.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('de-DE'); if (p < 1 && alive) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      stage.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
      bars.forEach((b, j) => b.style.width = j < k ? '100%' : '0%'); el = 0;
    };
    const tick = n => { if (!alive) return; if (!paused) el += n - (last || n); last = n; const p = Math.min(1, el / DUR); bars[k].style.width = p * 100 + '%'; if (p >= 1 && k < slides.length - 1) show(k + 1); raf = requestAnimationFrame(tick); };
    let downAt = 0;
    stage.onpointerdown = e => { if (e.target.closest('button')) return; downAt = performance.now(); paused = true; };
    stage.onpointerup = e => { if (e.target.closest('button')) return; paused = false; if (performance.now() - downAt < 250) { const r = stage.getBoundingClientRect(); show(e.clientX - r.left < r.width * 0.3 ? k - 1 : k + 1); } };
    stage.onpointercancel = () => { paused = false; };
    show(0); raf = requestAnimationFrame(tick);
    sheetStop = () => { alive = false; cancelAnimationFrame(raf); stopFig?.(); };
  });
}
function maybeWrapped() {
  const now = new Date(); if (now.getMonth() !== 0) return false;
  const Y = now.getFullYear() - 1;
  if (L.wrapSeen === Y || !wl(me()).some(w => new Date(w.d).getFullYear() === Y) || !$('sheet').hidden) return false;
  L.wrapSeen = Y; saveL(); showWrapped(Y); return true;
}

let lastOrder = null;
function overtakes(rank) {
  const order = rank.map(r => r.u), pos = u => order.indexOf(u);
  if (lastOrder && lastOrder.join() !== order.join()) {
    const was = u => lastOrder.indexOf(u), mine = pos(me());
    for (const u of order) if (u !== me() && was(u) >= 0 && was(me()) >= 0) {
      if (was(u) < was(me()) && pos(u) > mine) { toast(`Du hast ${mem(u).name} überholt!`); confetti(); }
      else if (was(u) > was(me()) && pos(u) < mine) toast(`${mem(u).name} hat dich überholt!`);
    }
  }
  lastOrder = order;
}
let podiumKey = '', podiumStops = [];
function renderPodium(el, rows, girls = false) {
  const gear = u => girls ? gearOf(u, girlsChamp(u) ? 'rose' : false) : gearOf(u);
  // Gleichstand: gleiche Punkte teilen sich einen Podestplatz (max. 3 Figuren pro Platz)
  const groups = []; rows.forEach(r => { const g = groups[groups.length - 1]; if (g && g[0].p === r.p) g.push(r); else groups.push([r]); });
  const places = groups.slice(0, 3).map(g => g.slice(0, 3)), top = places.flat();
  const placeOf = u => places.findIndex(g => g.some(r => r.u === u)) + 1;
  const dancing = u => live(D.status[u]?.session) && !D.status[u].session.paused ? (DANCES[mem(u).dance] ? mem(u).dance : 'dance') : false, key = (girls ? 'g' : '') + places.map(g => g.map(r => r.u + mem(r.u).color + dancing(r.u) + JSON.stringify(gear(r.u))).join(',')).join('|');
  if (key !== podiumKey || !el.querySelector('svg')) {
    podiumStops.forEach(f => f()); podiumStops = []; podiumKey = key;
    el.style.gridTemplateColumns = [1, 0, 2].map(i => ((places[i]?.length || 1) * (i === 0 ? 1.12 : 1)).toFixed(2) + 'fr').join(' ');
    el.innerHTML = [1, 0, 2].map(i => places[i] ? `<div class="pd p${i + 1} ${places[i].length > 1 ? 'tie' : ''}"><div class="pgrp">${places[i].map(r => `<div class="pm${dancing(r.u) ? ' live' : ''}" data-pts="${r.u}">${dancing(r.u) ? '<span class="spark s1"></span><span class="spark s2"></span><span class="spark s3"></span>' : ''}<svg class="av3d" data-u="${r.u}"></svg><div class="pn">${esc(mem(r.u).name)}</div><div class="pp" data-pp="${r.u}"></div>${dancing(r.u) ? '<div class="plive"><i></i>im Gym</div>' : ''}</div>`).join('')}</div></div>` : `<div class="pd"></div>`).join('');
    el.querySelectorAll('svg.av3d').forEach(sv => podiumStops.push(avatar(sv, mem(sv.dataset.u).color, placeOf(sv.dataset.u), dancing(sv.dataset.u), gear(sv.dataset.u))));
  }
  top.forEach(r => { const x = el.querySelector(`[data-pp="${r.u}"]`); if (x) x.textContent = r.p + ' P'; });
}
const weekWinner = w0 => { const r = Object.keys(D.members).map(u => ({ u, p: score(u, w0) })).sort((a, b) => b.p - a.p); return r[0]?.p > 0 && r[0].p > (r[1]?.p ?? -1) ? r[0].u : null; };

// Streak in Tagen: jeder Tag braucht ein Workout oder einen Ruhetag (max. 2 Ruhetage pro Woche).
function streak(u) {
  const wd = new Set(wl(u).map(w => dayKey(w.d))), rest = D.rest[u] || {};
  let n = 0, d = new Date(); d.setHours(12, 0, 0, 0);
  const ok = (t, used) => wd.has(dayKey(t)) || (rest[dayKey(t)] && used < REST_PER_WEEK);
  const usedIn = {}; const wk = t => weekStart(t);
  if (!wd.has(dayKey(d)) && !rest[dayKey(d)]) d = new Date(d - DAY); // heute darf noch offen sein
  for (;;) {
    const k = dayKey(d), w = wk(d), used = usedIn[w] || 0;
    if (wd.has(k)) n++;
    else if (rest[k] && used < REST_PER_WEEK) { usedIn[w] = used + 1; n++; }
    else break;
    d = new Date(d - DAY);
  }
  return n;
}
const restLeft = u => REST_PER_WEEK - Object.keys(D.rest[u] || {}).filter(k => weekStart(new Date(k + 'T12:00')) === weekStart()).length;

// ---------- Navigation ----------
// ---------- Konfetti ----------
function confetti(n = 120) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
  const dpr = devicePixelRatio || 1, W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr, x = c.getContext('2d');
  const cols = ['#a78bfa', '#c084fc', '#f472b6', '#fbbf24', '#ffffff', '#8b5cf6'];
  const ps = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 18 * dpr, vy: (-Math.random() * 16 - 6) * dpr, r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3, w: (6 + Math.random() * 6) * dpr, h: (3 + Math.random() * 4) * dpr, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  (function f(t) {
    const el = t - t0; x.clearRect(0, 0, W, H);
    ps.forEach(p => { p.vy += .45 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.globalAlpha = Math.max(0, 1 - el / 2600); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); });
    if (el < 2600) requestAnimationFrame(f); else c.remove();
  })(t0);
}
// ---------- Einführung (einmal pro Person) ----------
const TOUR_V = 1;
const TOUR = [
  { v: 'home', t: 'Willkommen bei GymBattle', x: 'Hier trainiert ihr zusammen, seht euch live und battlet euch um Punkte. Ich zeig dir kurz, wo was ist.' },
  { v: 'home', sel: '#h-session', t: 'Workout starten', x: 'Tipp auf „Workout starten“, wenn du loslegst. Die anderen sehen dich dann live im Gym, und deine Punkte wachsen mit jeder Minute. Pausieren geht auch.' },
  { v: 'home', sel: '#h-podium', t: 'Podest & Ranking', x: 'Die Besten der Saison stehen hier als 3D-Figuren. Tipp auf einen Namen, um genau zu sehen, wofür es Punkte gab.' },
  { v: 'home', sel: '#h-newdate', t: 'Gym-Dates', x: 'Verabredet euch zum Training. Wer zusagt und an dem Tag trainiert, bekommt +15 Bonuspunkte.' },
  { v: 'home', sel: '#h-newduel', t: '1-gegen-1-Duelle', x: 'Fordere jemanden heraus: Wer schafft mehr Minuten, Punkte oder Workouts? Gern mit Einsatz.' },
  { v: 'feed', sel: 'nav button[data-v=feed]', t: 'Aktivität', x: 'Hier siehst du, was die anderen machen. Du kannst reagieren, kommentieren und anfeuern.' },
  { v: 'lift', sel: 'nav button[data-v=lift]', t: 'Kraft', x: 'Übungen mit 3D-Figur und Technik-Tipps. Trag Gewicht und Wiederholungen ein und jag deine Rekorde.' },
  { v: 'chal', sel: 'nav button[data-v=chal]', t: 'Challenges', x: 'Jede Woche 6 neue Challenges. Wer zuerst fertig ist, bekommt +25 Punkte.' },
  { v: 'me', sel: '#p-gear', t: 'Dein Profil', x: 'Gestalte deine Figur, sammle Abzeichen und trag vergessene Workouts nach.' },
  { v: 'home', t: 'Los geht’s!', x: 'Kleiner Tipp: Fenster schließt du, indem du sie nach unten wischst. Viel Spaß beim Battlen!' }
];
function tourDone() { return (mem(me()).tour || 0) >= TOUR_V || L.tour >= TOUR_V; }
function startTour() {
  let i = 0; const ov = document.createElement('div'); ov.className = 'tour'; document.body.appendChild(ov);
  const finish = () => { ov.remove(); document.querySelectorAll('.tour-hl').forEach(e => e.classList.remove('tour-hl')); L.tour = TOUR_V; saveL(); db.set(P(`members/${me()}/tour`), TOUR_V).catch(() => {}); go('home'); };
  const show = () => {
    const st = TOUR[i]; if (view !== st.v) go(st.v);
    document.querySelectorAll('.tour-hl').forEach(e => e.classList.remove('tour-hl'));
    setTimeout(() => {
      const el = st.sel && document.querySelector(st.sel);
      let pos = 'mid'; ov.classList.toggle('dim', !(el && el.offsetParent !== null));
      if (el && el.offsetParent !== null) {
        const inNav = !!el.closest('nav');
        if (!inNav) { el.style.scrollMarginTop = '70px'; el.scrollIntoView({ block: 'start', behavior: 'instant' }); }
        el.classList.add('tour-hl'); pos = inNav ? 'top' : 'bottom';
      }
      ov.innerHTML = `<div class="tour-card ${pos}"><div class="tour-step">${i + 1} / ${TOUR.length}</div><h3>${st.t}</h3><p>${st.x}</p>
        <div class="row">${i ? '<button class="btn" data-tb>Zurück</button>' : '<button class="btn ghost" data-tskip>Überspringen</button>'}<button class="btn primary" data-tn>${i === TOUR.length - 1 ? 'Fertig' : 'Weiter'}</button></div></div>`;
      ov.querySelector('[data-tn]').onclick = () => { if (++i >= TOUR.length) finish(); else show(); };
      ov.querySelector('[data-tb]')?.addEventListener('click', () => { i--; show(); });
      ov.querySelector('[data-tskip]')?.addEventListener('click', finish);
    }, 120);
  };
  show();
}
function maybeTour() { if (tourDone() || !$('sheet').hidden) return false; startTour(); return true; }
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
let stopFigs = [];
function render() {
  try { renderInner(); sessionStorage.removeItem('gb-fix'); }
  catch (e) {
    console.error(e);
    // Meist: Handy hat alte und neue Dateien gemischt geladen -> einmal frisch laden
    if (!sessionStorage.getItem('gb-fix')) { sessionStorage.setItem('gb-fix', '1'); caches?.keys().then(k => Promise.all(k.map(x => caches.delete(x)))).finally(() => location.reload()); }
    else toast('Fehler beim Anzeigen: ' + e.message);
  }
}
// Erst rechnen, wenn alle Daten einmal angekommen sind – sonst stimmen Saison und Punkte kurz nicht
const NEED = ['members', 'status', 'workouts', 'lifts', 'dates', 'rest', 'girls', 'duels', 'meta', 'admin', 'feed'];
const loaded = new Set(); let loadTimeout = false;
const ready = () => loadTimeout || NEED.every(k => loaded.has(k));
function renderInner() {
  if (view === 'start' || !L.crew) return;
  document.body.classList.toggle('loading', !ready());
  if (!ready()) return;
  const my = D.status[me()] || {};
  const feedArr = list(D.feed).filter(f => D.members[f.uid] && Date.now() - f.d < FEED_TTL).sort((a, b) => b.d - a.d);
  $('n-dot').hidden = view === 'feed' || !feedArr.some(f => f.d > seenFeed && f.uid !== me());

  if (view === 'home') {
    $('h-date').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    $('h-hi').textContent = 'Hallo ' + (L.name || '');
    const s = live(my.session), today = dayKey(Date.now());
    const restToday = D.rest[me()]?.[today], trainedToday = wl(me()).some(w => dayKey(w.d) === today);
    { const n = new Date(), Y = n.getFullYear() - 1, on = n.getMonth() === 0 && n.getDate() <= 7 && wl(me()).some(w => new Date(w.d).getFullYear() === Y);
      const wb = $('h-wrap'); if (wb) wb.hidden = !on;
      if (on && wb) { $('h-wrap').innerHTML = `<div class="wb-t"><span>Jahresrückblick</span><b>Dein ${Y}</b><small>Workouts, Rekorde, dein Gym-Typ – als kleiner Film</small></div><span class="wb-go">${ic('play')}</span>`; $('h-wrap').onclick = () => showWrapped(Y); } }
    $('h-session').className = 'card session' + (s ? ' active' : '');
    $('h-session').innerHTML = s
      ? `<div class="state">${s.paused ? '<span class="pill">Pause</span>' : '<span class="pill live">● Live</span>'}${esc(s.type)} · ${s.paused ? 'pausiert' : 'deine Gruppe sieht dich'}</div>
         <div class="timer ${s.paused ? 'paused' : ''}" ${s.paused ? '' : `data-start="${s.start}"`}>${dur(s.start, s.paused || Date.now())}</div>
         <div class="row2"><button class="btn" id="h-pause">${s.paused ? 'Weiter' : 'Pause'}</button><button class="btn primary" id="h-stop">Beenden</button></div>`
      : `<div class="state">${restToday ? 'Heute ist Ruhetag – deine Streak bleibt' : `Streak: ${streak(me())} ${streak(me()) === 1 ? 'Tag' : 'Tage'}`}</div>
         <div class="timer">0:00</div>
         <button class="btn primary" id="h-start">Workout starten</button>
         <button class="restbtn" id="h-late">Vergessenes Workout nachtragen</button>
         ${!restToday && !trainedToday ? `<button class="restbtn" id="h-rest">Ruhetag nehmen · noch ${Math.max(0, restLeft(me()))} diese Woche</button>` : ''}`;
    if (s) { $('h-stop').onclick = stopSession; $('h-pause').onclick = togglePause; } else { $('h-start').onclick = startSession; $('h-late').onclick = () => $('p-add').click(); $('h-rest') && ($('h-rest').onclick = takeRest); }

    const others = Object.keys(D.members).filter(u => u !== me());
    const rankOf = u => { const st = D.status[u] || {}; return live(st.session) ? 2 : st.online ? 1 : 0; };
    others.sort((a, b) => rankOf(b) - rankOf(a) || (D.status[b]?.seen || 0) - (D.status[a]?.seen || 0));
    $('h-live').innerHTML = others.map(u => {
      const st = D.status[u] || {}, ss = live(st.session);
      const txt = ss ? `Im Gym · ${esc(ss.type)}${ss.paused ? ' · Pause' : ''}` : D.rest[u]?.[today] ? 'Ruhetag' : st.online ? 'Online' : st.seen ? 'Zuletzt aktiv ' + ago(st.seen) : 'Noch nicht aktiv';
      const pill = ss ? `<span class="pill ${ss.paused ? '' : 'live'}" ${ss.paused ? '' : `data-start="${ss.start}"`}>${dur(ss.start, ss.paused || Date.now()).replace(/:\d\d$/, '')} min</span>` : `<span class="pill">${ic('flame')}${streak(u)}</span>`;
      return `<div class="item tap" data-pts="${u}">${av(u)}<div class="grow"><div class="t">${esc(mem(u).name)}</div><div class="s">${txt}</div></div>${pill}</div>`;
    }).join('') || `<div class="empty">Noch niemand da. Lade deine Freunde über das Profil ein.</div>`;

    const dates = list(D.dates).filter(x => x.when > Date.now() - DATE_HOME).sort((a, b) => a.when - b.when);
    $('h-dates').innerHTML = dates.map(dateCard).join('') || `<div class="empty" style="padding:6px 0 4px">Noch kein Gym-Date geplant.</div>`;
    $('h-dates').querySelectorAll('[data-date]').forEach(b => b.onclick = () => toggleDate(b.dataset.date));
    $('h-dates').querySelectorAll('[data-dedit]').forEach(b => b.onclick = () => dateSheet(b.dataset.dedit));

    renderDuels();
    const si = seasonIdx(), left = Math.max(1, Math.ceil((seasonEnd(si) - Date.now()) / DAY));
    $('h-season').textContent = si + 1;
    $('h-days').textContent = `noch ${left} ${left > 1 ? 'Tage' : 'Tag'}`;
    const girls = isGirl(me()) && L.rankMode === 'girls';
    $('h-mode').hidden = !isGirl(me());
    $('h-mode').querySelectorAll('button').forEach(b => { b.classList.toggle('on', (b.dataset.m === 'girls') === girls); b.onclick = () => { L.rankMode = b.dataset.m; saveL(); lastOrder = null; render(); }; });
    $('h-reward').innerHTML = `${ic('trophy')}<div><div class="s">${girls ? 'Preis für die Girls-Siegerin' : 'Preis für den Saisonsieg'}</div><div class="t">${esc(reward(girls ? 'g' + si : si))}</div></div>`;
    const rank = seasonRank(si, girls ? isGirl : null), max = Math.max(1, ...rank.map(r => r.p));
    renderPodium($('h-podium'), rank, girls);
    if (!girls) overtakes(rank);
    const dense = p => new Set(rank.filter(x => x.p > p).map(x => x.p)).size + 1;
    $('h-rank').innerHTML = rank.map((r, i) => `<div class="item tap" data-pts="${r.u}"><span class="rank">${dense(r.p)}</span>${av(r.u, 1)}<div class="grow"><div class="t">${esc(mem(r.u).name)}${crown(r.u)}${r.u === me() ? ' <span class="muted">(du)</span>' : ''}</div><div class="barw"><b style="width:${r.p / max * 100}%"></b></div></div><div class="vv"><span class="v">${r.p}</span><span class="s">${r.lp ? `<b class="lp">+${r.lp} live</b> · ` : ''}+${score(r.u) + r.lp} diese Woche</span></div></div>`).join('');
    document.querySelectorAll('#h-podium [data-pts], #h-rank [data-pts], #h-live [data-pts]').forEach(e => {
      if (!e._pd) { e._pd = 1; e.addEventListener('pointerdown', ev => { e._x = ev.clientX; e._y = ev.clientY; }, true); }
      e.onclick = ev => { if (Math.hypot(ev.clientX - (e._x ?? ev.clientX), ev.clientY - (e._y ?? ev.clientY)) > 10) return; pointsSheet(e.dataset.pts); };
    });
  }

  if (view === 'feed') {
    $('f-quick').innerHTML = QUICK.map(q => `<button class="chip">${q}</button>`).join('');
    $('f-quick').querySelectorAll('.chip').forEach(c => c.onclick = () => { $('f-msg').value = c.textContent; $('f-msg').focus(); });
    $('f-list').innerHTML = (feedArr.slice(0, 60).map(f => {
      const n = `<b>${esc(mem(f.uid).name)}</b>`;
      const head = { start: `${n} hat ein Workout gestartet`, workout: `${n} hat trainiert`, join: `${n} ist der Gruppe beigetreten`, pr: `${n} hat einen neuen Rekord`, duel: `${n} fordert ${esc(mem(f.to).name)} zum Duell heraus`, date: f.when < f.d ? `${n} hat ein gemeinsames Training nachgetragen` : `${n} schlägt ein Gym-Date vor`, rest: `${n} macht heute Ruhetag`, badge: `${n} hat ein Abzeichen freigeschaltet` }[f.kind] || n;
      let box = '';
      if (f.w) box = `<div class="wk">${f.w.src === 'strava' ? '<span class="pill" style="background:#fc520022;color:#fc7a3c">Strava</span> ' : ''}${esc(f.w.type)} · ${f.w.min} min · <b>+${pts(f.w)} Punkte</b>${f.w.at ? `<br><span class="muted">nachgetragen für ${new Date(f.w.at).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</span>` : ''}${f.w.note ? `<br><span class="muted">${esc(f.w.note)}</span>` : ''}</div>`;
      if (f.kind === 'badge' && badgeById(f.b)) box = `<div class="wk badgebox">${badgeIcon(badgeById(f.b), 1)}<div><b>${badgeById(f.b).t}</b><br><span class="muted">${badgeById(f.b).s}</span></div></div>`;
      if (f.kind === 'pr') box = `<div class="wk">${esc(byId(f.ex)?.name)} · <b>${fmtKg(f.kg)} kg × ${f.reps}</b></div>`;
      if (f.kind === 'date') box = `<div class="wk">${new Date(f.when).toLocaleString('de-DE', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} · ${esc(f.place || 'Gym')}</div>`;
      const r = f.r || {};
      const reacts = f.kind === 'join' ? '' : `<div class="reacts">${REACTS.map(e => { const c = Object.values(r).filter(x => x === e).length; return `<button data-k="${f.k}" data-e="${e}" class="${r[me()] === e ? 'mine' : ''}">${ic(e)}${c ? ' ' + c : ''}</button>`; }).join('')}</div>`;
      const cs = comments(f), shown = cs.slice(-2);
      const cbtn = f.kind === 'join' ? '' : `<button class="cbtn" data-c="${f.k}">${ic('chat')}${cs.length ? ' ' + cs.length : ''}</button>`;
      const clist = shown.length ? `<div class="cmts" data-c="${f.k}">${cs.length > 2 ? `<div class="more">Alle ${cs.length} Kommentare ansehen</div>` : ''}${shown.map(cmtHTML).join('')}</div>` : '';
      return `<div class="card post">${av(f.uid, 1)}<div class="body"><div class="meta">${head} · ${ago(f.d)}</div>${f.text ? `<p class="txt">${esc(f.text)}</p>` : ''}${box}<div class="actions">${reacts}${cbtn}</div>${clist}</div></div>`;
    }).join('') || `<div class="empty">Noch keine Aktivität.</div>`) + '<p class="muted" style="text-align:center;font-size:12px;margin:14px 0">Beiträge verschwinden nach 7 Tagen.</p>';
    $('f-list').querySelectorAll('[data-c]').forEach(b => b.onclick = () => commentSheet(b.dataset.c));
    $('f-list').querySelectorAll('.reacts button').forEach(b => b.onclick = () => {
      const cur = D.feed[b.dataset.k]?.r?.[me()];
      db.set(P(`feed/${b.dataset.k}/r/${me()}`), cur === b.dataset.e ? null : b.dataset.e);
    });
  }

  if (view === 'lift') {
    stopFigs.forEach(f => f()); stopFigs = [];
    const card = x => { const b = best(me(), x.id); return `<button class="ex" data-ex="${x.id}"><svg class="fg"></svg><div class="t">${x.name}</div><div class="s">${x.muscle}</div><div class="pr">${b ? (x.time ? b.reps + ' s' : fmtKg(b.kg) + ' kg × ' + b.reps) : ''}</div></button>`; };
    $('k-list').innerHTML = CATS.map(c => `<h2>${c}</h2><div class="grid">${EXERCISES.filter(x => x.cat === c).map(card).join('')}</div>`).join('');
    $('k-list').querySelectorAll('.ex').forEach(b => { stopFigs.push(figure(b.querySelector('svg'), byId(b.dataset.ex))); b.onclick = () => liftSheet(b.dataset.ex); });
  }

  if (view === 'chal') {
    const left = 7 - (new Date().getDay() + 6) % 7;
    $('c-list').innerHTML = `<p class="muted" style="margin:0 0 12px;font-size:13px">Jede Woche ${CHALS_PER_WEEK} neue Challenges aus ${CHAL_POOL.length} · neue Auswahl in ${left} ${left > 1 ? 'Tagen' : 'Tag'}. Wer zuerst fertig ist, bekommt 25 Bonuspunkte.</p>` + chalsFor().map(c => {
      const win = winner(c), done = firstDone(me(), c) != null;
      const all = c.shared ? Object.keys(D.members).filter(u => firstDone(u, c) != null) : [];
      const st = c.shared ? (all.length ? `<span class="pill ${done ? 'acc' : ''}">${done ? '+25 für dich' : all.map(u => esc(mem(u).name)).join(', ') + ' +25'}</span>` : `<span class="pill">alle +25</span>`) : win ? `<span class="pill ${win.u === me() ? 'acc' : ''}">${win.u === me() ? '+25 für dich' : esc(mem(win.u).name) + ' +25'}</span>` : `<span class="pill">offen</span>`;
      return `<div class="card ch ${done ? 'done' : ''}"><div class="ic">${ic(c.ic)}</div><div class="grow" style="flex:1"><div class="t"><b>${c.t}</b></div><div class="s muted">${c.s}${done ? ' · geschafft' : ''}</div></div>${st}</div>`;
    }).join('');
  }

  if (view === 'me') {
    $('p-cer').hidden = (mem(me()).name || '').trim().toLowerCase() !== 'hannah';
    $('p-code').textContent = D.meta.name || L.group || L.crew;
    const all = wl(me());
    $('p-stats').innerHTML = `<div><b>${all.length}</b><span>Workouts</span></div><div><b>${Math.round(all.reduce((a, w) => a + w.min, 0) / 60)}</b><span>Stunden</span></div><div><b>${streak(me())}</b><span>Tage-Streak</span></div>`;
    const isAdmin = D.admin === me();
    $('p-account').innerHTML = `<div class="item" style="padding:0">${av(me(), 1)}<div class="grow"><div class="t">${esc(L.name)}</div><div class="s">angemeldet in ${esc(D.meta.name || L.group || '')}</div></div><button class="pill" id="p-pin">PIN ändern</button></div>`;
    $('p-pin').onclick = changePinSheet;
    const myDance = DANCES[mem(me()).dance] ? mem(me()).dance : 'dance';
    $('p-account').insertAdjacentHTML('beforeend', `<div class="dancepick"><span class="s">Deine Podest-Figur</span><button class="pill" id="p-gear">Figur gestalten</button></div><div class="dancepick"><span class="s">Deine Figur im Gym</span><div class="seg">${Object.entries(DANCES).map(([k, t]) => `<button class="${k === myDance ? 'on' : ''}" data-dance="${k}">${t}</button>`).join('')}</div></div>`);
    $('p-gear').onclick = gearSheet;
    $('p-account').querySelectorAll('[data-dance]').forEach(b => b.onclick = () => db.set(P(`members/${me()}/dance`), b.dataset.dance).then(() => toast(`Deine Figur ${b.dataset.dance === 'twerk' ? 'twerkt' : 'tanzt'} jetzt, wenn du trainierst`)));
    const mlist = Object.keys(D.members).sort((a, b) => (D.members[a].joined || 0) - (D.members[b].joined || 0));
    $('p-members').innerHTML = mlist.map(u => `<div class="item">${av(u, 1)}<div class="grow"><div class="t">${esc(mem(u).name)}${u === me() ? ' <span class="muted">(du)</span>' : ''}</div><div class="s">${u === D.admin ? 'Admin · ' : ''}dabei seit ${new Date(D.members[u].joined || Date.now()).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}</div></div>${isAdmin ? `<button class="pill ${isGirl(u) ? 'btnon' : ''}" data-girl="${u}">Girls</button> ` : ''}${isAdmin && u !== me() ? `<button class="pill" data-reset="${u}">PIN</button> <button class="pill danger" data-kick="${u}">Entfernen</button>` : ''}</div>`).join('') + (isAdmin ? '<p class="muted" style="font-size:12px;margin:8px 0 0">„Girls“ schaltet die private Girls-Wertung frei. Nur wer markiert ist, sieht sie.</p>' : '');
    $('p-members').querySelectorAll('[data-girl]').forEach(b => b.onclick = () => db.set(P('girls/' + b.dataset.girl), isGirl(b.dataset.girl) ? null : true).then(() => toast(isGirl(b.dataset.girl) ? `${mem(b.dataset.girl).name} ist in der Girls-Wertung` : `${mem(b.dataset.girl).name} ist nicht mehr in der Girls-Wertung`)));
    $('p-members').querySelectorAll('[data-kick]').forEach(b => b.onclick = () => kick(b.dataset.kick));
    $('p-members').querySelectorAll('[data-reset]').forEach(b => b.onclick = () => resetPin(b.dataset.reset));
    const have = owned(me());
    $('p-badges').innerHTML = BADGES.map(b => { const on = !!have[b.id], [c, t] = b.p(me()); return `<button class="badge ${on ? 'on' : ''}" data-b="${b.id}">${badgeIcon(b, on)}<div class="t">${b.t}</div><div class="s">${on ? new Date(have[b.id]).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) : t > 1 ? Math.min(c, t) + ' / ' + t : 'gesperrt'}</div></button>`; }).join('');
    $('p-bcount').textContent = `${Object.keys(have).filter(badgeById).length} / ${BADGES.length}`;
    $('p-badges').querySelectorAll('[data-b]').forEach(x => x.onclick = () => toast(badgeById(x.dataset.b).s));
    const oldDates = list(D.dates).filter(x => x.when <= Date.now() - DATE_HOME && x.when > Date.now() - 14 * DAY).sort((a, b) => b.when - a.when);
    $('p-dates-h').hidden = $('p-dates').hidden = !oldDates.length;
    $('p-dates').innerHTML = oldDates.map(dateCard).join('');
    $('p-dates').querySelectorAll('[data-date]').forEach(b => b.onclick = () => toggleDate(b.dataset.date));
    $('p-dates').querySelectorAll('[data-dedit]').forEach(b => b.onclick = () => dateSheet(b.dataset.dedit));
    $('p-hist').innerHTML = all.sort((a, b) => b.d - a.d).slice(0, 30).map(w => `<button class="item hist" data-edit="${w.k}"><div class="grow"><div class="t">${esc(w.type)} · ${w.min} min</div><div class="s">${new Date(w.d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}${w.note ? ' · ' + esc(w.note) : ''}</div></div><span class="v">+${pts(w)}</span><svg class="ico chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`).join('') || `<div class="empty">Noch keine Workouts.</div>`;
    $('p-hist').querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { const w = D.workouts[b.dataset.edit]; if (w) workoutSheet({ title: 'Workout bearbeiten', edit: { k: b.dataset.edit, ...w } }); });
    $('p-push').textContent = L.push ? 'Aktiv' : 'Aktivieren';
    $('p-push').classList.toggle('btnon', !!L.push);
    const sv = D.strava[me()];
    $('p-strava').textContent = sv ? 'Sync' : 'Verbinden';
    $('p-strava').classList.toggle('btnon', !!sv);
    $('p-stravatxt').textContent = sv ? `Verbunden${sv.athlete ? ' als ' + sv.athlete : ''} · zuletzt ${ago(sv.last || sv.at)}` : 'Garmin → Strava → GymBattle, ganz automatisch';
    if (!pushSupported) $('p-pushtxt').textContent = isDemo ? 'Erst nach der Firebase-Einrichtung verfügbar' : 'Auf dem iPhone: App erst zum Home-Bildschirm hinzufügen';
  }
}

setInterval(() => document.querySelectorAll('[data-start]').forEach(e => { const t = dur(+e.dataset.start); e.textContent = e.classList.contains('pill') ? t.replace(/:\d\d$/, '') + ' min' : t; }), 1000);
setInterval(() => { checkForgotten(); if (view !== 'lift') render(); }, 30000);
setInterval(() => { if (view === 'home' && $('sheet').hidden && Object.keys(D.members).some(u => live(D.status[u]?.session))) render(); }, 10000);

// ---------- Sheet ----------
let sheetStop = null;
function openSheet(html, bind) {
  $('sheet-card').style.transform = ''; $('sheet-card').innerHTML = html; $('sheet').hidden = false; $('sheet-card').scrollTop = 0;
  $('sheet-card').querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
  bind?.($('sheet-card'));
}
function closeSheet() { $("sheet").hidden = true; sheetStop?.(); sheetStop = null; setTimeout(render, 0); }
$('sheet').onclick = e => e.target === $('sheet') && closeSheet();
// Nach unten wischen zum Schließen (nicht bei Vollbild-Ansichten wie Ruhmeshalle/Jahresrückblick)
(() => {
  const card = $('sheet-card'); let y0 = null, dy = 0, t0 = 0;
  const full = () => card.querySelector('.hall, .wrap');
  card.addEventListener('touchstart', e => {
    if (full() || card.scrollTop > 0 || e.touches.length > 1 || e.target.closest('input, textarea, select, svg.fg, svg.av3d, .chips')) { y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); card.style.transition = 'none';
  }, { passive: true });
  card.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = e.touches[0].clientY - y0;
    if (dy < 0 || card.scrollTop > 0) { dy = 0; card.style.transform = ''; return; }
    if (e.cancelable) e.preventDefault();
    card.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  const end = () => {
    if (y0 == null) return; y0 = null;
    const fast = dy > 40 && dy / Math.max(1, Date.now() - t0) > 0.6;
    card.style.transition = 'transform .22s ease';
    if (dy > 110 || fast) { card.style.transform = 'translateY(100%)'; setTimeout(() => { closeSheet(); card.style.transition = card.style.transform = ''; }, 200); }
    else { card.style.transform = ''; setTimeout(() => { card.style.transition = ''; }, 230); }
  };
  card.addEventListener('touchend', end); card.addEventListener('touchcancel', end);
})();
const chip = (t, sel) => `<button type="button" class="chip ${t === sel ? 'on' : ''}" data-t="${t}">${t}${factor(t) > 1 ? '<i class="plus"></i>' : ''}</button>`;
const recentTypes = () => [...new Set(wl(me()).sort((a, b) => b.d - a.d).map(w => w.type))].filter(t => ACTS[t] != null).slice(0, 6);
const typeChips = sel => { const rec = recentTypes();
  return `<input id="s-search" class="tsearch" placeholder="Aktivität suchen …" autocomplete="off"><div id="s-types" class="tgroups">
    ${rec.length ? `<div class="tg"><div class="tgh">Zuletzt</div><div class="chips">${rec.map(t => chip(t, sel)).join('')}</div></div>` : ''}
    ${Object.entries(ACT_GROUPS).map(([g, o]) => `<div class="tg"><div class="tgh">${g}</div><div class="chips">${Object.keys(o).map(t => chip(t, sel)).join('')}</div></div>`).join('')}
  </div><div class="factor" id="s-factor"></div>`; };
const bindChips = c => { const hint = () => { const h = c.querySelector('#s-factor'); if (h) { const f = factor(chosen(c)); h.textContent = f > 1 ? `${chosen(c)} zählt ×${String(f).replace('.', ',')} Punkte` : f < 1 ? `${chosen(c)} zählt ×${String(f).replace('.', ',')} Punkte` : ''; } }; c.querySelectorAll('#s-types .chip').forEach(b => b.onclick = () => { c.querySelectorAll('#s-types .chip').forEach(x => x.classList.toggle('on', x.dataset.t === b.dataset.t)); hint(); }); hint();
  const q = c.querySelector('#s-search'); if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); c.querySelectorAll('#s-types .tg').forEach(g => { let any = 0; g.querySelectorAll('.chip').forEach(x => { const m = !v || x.dataset.t.toLowerCase().includes(v); x.hidden = !m; any |= m; }); g.hidden = !any || (v && g.querySelector('.tgh').textContent === 'Zuletzt'); }); }; };
const chosen = c => c.querySelector('#s-types .chip.on')?.dataset.t || 'Kraft';

// Workout-Dialog: neu, nachtragen (mit Datum) oder bearbeiten (edit = vorhandenes Workout mit .k)
const localDT = t => { const d = new Date(t); return `${dayKey(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function workoutSheet({ title, type = L.lastType || 'Kraft', min = 45, onSave, edit, when = Date.now(), showDate }) {
  const w0 = edit || { type, min, int: 1.3, note: '', d: when };
  const opt = (v, l) => `<option value="${v}" ${w0.int === v ? 'selected' : ''}>${l}</option>`;
  openSheet(`<h3>${title}</h3><label>Art</label>${typeChips(w0.type)}
    <div class="row"><div><label>Minuten</label><input id="s-min" type="number" inputmode="numeric" value="${w0.min}"></div>
    <div><label>Intensität</label><select id="s-int">${opt(1, 'Locker')}${opt(1.3, 'Normal')}${opt(1.6, 'Hart')}</select></div></div>
    ${showDate || edit ? `<label>Wann?</label><input id="s-when" type="datetime-local" value="${localDT(w0.d)}" max="${localDT(Date.now())}">` : ''}
    <label>Notiz</label><input id="s-note" placeholder="Wie lief's?" value="${esc(w0.note)}">
    <div class="row"><button class="btn" data-close>Abbrechen</button><button class="btn primary" id="s-ok">Speichern</button></div>
    ${edit ? '<button class="btn ghost danger" id="s-del">Workout löschen</button>' : ''}`, c => {
    bindChips(c);
    c.querySelector('#s-ok').onclick = () => {
      const whenEl = c.querySelector('#s-when');
      let d = whenEl ? new Date(whenEl.value).getTime() : Date.now();
      if (!d) return toast('Bitte Datum und Uhrzeit angeben');
      if (d > Date.now() + 6e4) return toast('Das liegt in der Zukunft');
      if (d < Date.now() - 60 * DAY) return toast('Höchstens 60 Tage zurück');
      const w = { uid: me(), type: chosen(c), min: Math.min(LONG_ACTS.has(chosen(c)) ? 960 : 300, Math.max(1, +c.querySelector('#s-min').value || 0)), int: +c.querySelector('#s-int').value, note: c.querySelector('#s-note').value.trim(), d };
      if (edit?.src) w.src = edit.src;
      closeSheet();
      if (edit) updateWorkout(edit.k, w); else logWorkout(w, onSave);
    };
    c.querySelector('#s-del')?.addEventListener('click', () => {
      if (!confirm('Workout wirklich löschen?')) return;
      db.remove(P('workouts/' + edit.k)); db.remove(P('feed/' + edit.k)); closeSheet(); toast('Workout gelöscht');
    });
  });
}
function startSession() {
  openSheet(`<h3>Workout starten</h3><label>Was trainierst du?</label>${typeChips(L.lastType || 'Kraft')}
    <div class="row"><button class="btn" data-close>Abbrechen</button><button class="btn primary" id="s-ok">Los geht's</button></div>`, c => {
    bindChips(c);
    c.querySelector('#s-ok').onclick = () => {
      const type = chosen(c), start = Date.now(); L.lastType = type; saveL(); closeSheet();
      db.update(P('status/' + me()), { session: { type, start } });
      db.set(P('feed/' + id()), { uid: me(), kind: 'start', d: start, text: '' });
      toast('Du bist live – deine Gruppe sieht dich');
    };
  });
}
const DATE_HOME = 4 * 36e5;
function dateCard(x) {
      const today = dayKey(Date.now());
      const past = x.when < Date.now() - 2 * 36e5, d = new Date(x.when), going = Object.keys(x.going || {}).filter(u => D.members[u] && x.going[u] === true), mine = going.includes(me());
      const day = dayKey(x.when) === dayKey(Date.now()) ? 'Heute' : dayKey(x.when) === dayKey(Date.now() - DAY) ? 'Gestern' : dayKey(x.when) === today ? 'Heute' : dayKey(x.when) === dayKey(Date.now() + DAY) ? 'Morgen' : d.toLocaleDateString('de-DE', { weekday: 'short' });
      return `<div class="card date${past ? ' past' : ''}"><div class="when"><span>${day}</span><b>${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</b></div>
        <div class="grow" style="flex:1;min-width:0"><div class="t">${esc(x.place || 'Gym')}${x.note ? ` · <span class="muted">${esc(x.note)}</span>` : ''}${x.uid === me() ? ` <button class="link dedit" data-dedit="${x.k}" aria-label="Bearbeiten">${ic('edit')}</button>` : ''}</div>
        <div class="avs">${[...new Set([...going, ...(dateDone(x) ? dateCrew(x) : [])])].map(u => av(u, 1)).join('')}</div>
        ${dateDone(x) ? `<div class="dbonus">${ic('users')} Zusammen trainiert · +${DATE_BONUS} Punkte für ${dateCrew(x).map(u => esc(mem(u).name)).join(' & ')}</div>` : x.when < Date.now() && mine && !trainedOn(me(), x.when) ? `<div class="dbonus off">Trag dein Workout von dem Tag ein, dann gibt es +${DATE_BONUS}</div>` : ''}</div>
        <button class="pill ${mine ? 'btnon' : ''}" data-date="${x.k}">${x.when < Date.now() ? (mine ? 'War dabei' : 'Ich war dabei') : (mine ? 'Dabei' : 'Bin dabei')}</button></div>`;
}
function togglePause() {
  const s = D.status[me()]?.session; if (!s) return;
  const now = Date.now();
  const next = s.paused ? { ...s, start: s.start + (now - s.paused), paused: null } : { ...s, paused: now };
  db.update(P('status/' + me()), { session: next }).catch(e => toast('Fehler: ' + e.message));
}
function stopSession() {
  const s = D.status[me()]?.session; if (!s) return;
  workoutSheet({ title: 'Workout beenden', type: s.type, min: Math.max(1, Math.round(elapsed(s) / 6e4)), onSave: () => db.update(P('status/' + me()), { session: null }) });
}
// Nach 4 Stunden automatisch abmelden und nachfragen, wie lange es wirklich war.
let askedForgot = false;
function checkForgotten() {
  const s = D.status[me()]?.session;
  if (!s || live(s) || askedForgot) return;
  askedForgot = true;
  db.update(P('status/' + me()), { session: null });
  workoutSheet({ title: 'Workout vergessen zu beenden?', type: s.type, min: 60, onSave: () => {} });
  toast(`Du wurdest nach ${maxFor(s) / 36e5} Stunden automatisch abgemeldet`);
}
function logWorkout(w, after) {
  const k = id(), before = score(me()), late = Date.now() - w.d > 2 * 36e5;
  db.set(P('workouts/' + k), w);
  // Im Feed erscheint es jetzt; „late“ merkt sich, wann es eigentlich war
  db.set(P('feed/' + k), { uid: me(), kind: 'workout', d: Date.now(), w: { type: w.type, min: w.min, int: w.int, note: w.note, ...(late ? { at: w.d } : {}) } });
  after?.();
  setTimeout(() => { const diff = score(me()) - before; toast(`+${diff > 0 ? diff : pts(w)} Punkte`); }, 300);
}
function updateWorkout(k, w) {
  db.set(P('workouts/' + k), w);
  if (D.feed[k]) db.update(P('feed/' + k), { w: { type: w.type, min: w.min, int: w.int, note: w.note, ...(w.src ? { src: w.src } : {}), ...(Date.now() - w.d > 2 * 36e5 ? { at: w.d } : {}) } });
  toast('Workout aktualisiert');
}
function takeRest() {
  if (restLeft(me()) <= 0) return toast('Diese Woche sind schon 2 Ruhetage genommen');
  db.set(P(`rest/${me()}/${dayKey(Date.now())}`), true);
  db.set(P('feed/' + id()), { uid: me(), kind: 'rest', d: Date.now() });
  toast('Gönn dir die Pause. Deine Streak bleibt.');
}

// ---------- Kraft ----------
function best(u, ex, until = Infinity) { return ll(u).filter(l => l.ex === ex && l.d <= until).sort((a, b) => e1rm(b) - e1rm(a))[0]; }
function liftSheet(exId) {
  const x = byId(exId), mine = ll(me()).filter(l => l.ex === exId).sort((a, b) => b.d - a.d);
  const cmp = Object.keys(D.members).map(u => {
    const ls = ll(u).filter(l => l.ex === exId).sort((a, b) => a.d - b.d); if (!ls.length) return null;
    const b = best(u, exId), first = ls[0], gain = Math.round((e1rm(b) / e1rm(first) - 1) * 100);
    return { u, b, gain };
  }).filter(Boolean).sort((a, b) => b.gain - a.gain);
  const unit = x.time ? 'Sekunden' : 'Wdh.';
  openSheet(`<h3>${x.name}</h3><svg class="fg" id="s-fig"></svg>
    <ul class="tips">${x.tips.map(t => `<li>${t}</li>`).join('')}</ul>
    <h2 style="margin-top:16px">Satz eintragen</h2>
    <div class="row">${x.time ? '' : `<div><label>Gewicht (kg)</label><input id="s-kg" type="number" inputmode="decimal" step="0.5" value="${mine[0]?.kg ?? ''}"></div>`}
    <div><label>${unit}</label><input id="s-reps" type="number" inputmode="numeric" value="${mine[0]?.reps ?? (x.time ? 45 : 8)}"></div></div>
    <button class="btn primary" id="s-ok">Speichern</button>
    ${cmp.length ? `<h2>Fortschritt in der Gruppe</h2><div class="card list">${cmp.map(r => `<div class="item">${av(r.u, 1)}<div class="grow"><div class="t">${esc(mem(r.u).name)}</div><div class="s">Bestwert ${x.time ? r.b.reps + ' s' : fmtKg(r.b.kg) + ' kg × ' + r.b.reps}</div></div><span class="pill ${r.gain > 0 ? 'acc' : ''}">+${r.gain} %</span></div>`).join('')}</div><p class="muted" style="font-size:12px">Verglichen wird die Steigerung seit dem ersten Eintrag – nicht wer mehr hebt.</p>` : ''}
    ${mine.length ? `<h2>Dein Verlauf</h2><div class="card list">${mine.slice(0, 10).map(l => `<div class="item"><div class="grow"><div class="t">${x.time ? l.reps + ' s' : fmtKg(l.kg) + ' kg × ' + l.reps}</div><div class="s">${new Date(l.d).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}</div></div>${l.pr ? '<span class="pill acc">Rekord</span>' : ''}</div>`).join('')}</div>` : ''}
    <button class="btn" data-close>Schließen</button>`, c => {
    sheetStop = figure(c.querySelector('#s-fig'), x);
    c.querySelector('#s-ok').onclick = () => {
      const kg = x.time ? 0 : +c.querySelector('#s-kg').value, reps = +c.querySelector('#s-reps').value;
      if ((!x.time && !(kg > 0)) || !(reps > 0)) return toast('Bitte Gewicht und Wiederholungen eintragen');
      const prev = best(me(), exId), l = { uid: me(), ex: exId, kg, reps, d: Date.now() };
      l.pr = !!prev && (x.time ? reps > prev.reps : e1rm(l) > e1rm(prev));
      const k = id(); db.set(P('lifts/' + k), l);
      if (l.pr) { db.set(P('feed/' + k), { uid: me(), kind: 'pr', ex: exId, kg, reps, d: l.d }); toast('Neuer Rekord!'); confetti(); }
      else toast(prev ? 'Gespeichert' : 'Erster Eintrag – ab jetzt zählen Rekorde');
      closeSheet(); render();
    };
  });
}

// ---------- Gym-Dates ----------
function dateSheet(k) {
  const x = k ? D.dates[k] : null;
  const d = x ? new Date(x.when) : new Date(Date.now() + 2 * 36e5); if (!x) d.setMinutes(0);
  const val = `${dayKey(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  openSheet(`<h3>${x ? 'Gym-Date bearbeiten' : 'Gym-Date planen oder nachtragen'}</h3>${x ? '' : `<p class="muted" style="margin-top:-6px;font-size:13px">Schon zusammen trainiert? Wähl einfach die vergangene Zeit. Wenn mindestens zwei zusagen und an dem Tag ein Workout eingetragen haben, gibt es für jede +${DATE_BONUS} Punkte.</p>`}
    <label>Wann?</label><input id="s-when" type="datetime-local" value="${val}">
    <label>Wo?</label><input id="s-place" value="${esc(x ? x.place || '' : L.lastPlace || '')}" placeholder="z. B. McFit Innenstadt">
    <label>Was steht an? (optional)</label><input id="s-note" value="${esc(x?.note || '')}" placeholder="z. B. Beine">
    <div class="row"><button class="btn" data-close>Abbrechen</button><button class="btn primary" id="s-ok">Speichern</button></div>
    ${x ? '<button class="btn danger" id="s-del" style="width:100%;margin-top:10px">Gym-Date löschen</button>' : ''}`, c => {
    c.querySelector('#s-ok').onclick = async () => {
      const when = new Date(c.querySelector('#s-when').value).getTime();
      if (!when) return toast('Bitte eine Zeit wählen');
      if (when < Date.now() - 14 * DAY) return toast('Nachtragen geht bis 14 Tage zurück');
      const place = c.querySelector('#s-place').value.trim(), note = c.querySelector('#s-note').value.trim();
      L.lastPlace = place; saveL();
      try {
        if (x) {
          await db.update(P('dates/' + k), { when, place, note });
          if (D.feed[k]) db.update(P('feed/' + k), { when, place, text: note });
          const moved = Math.abs(when - x.when) > 60e3;
          if (moved) db.set(P('feed/' + id()), { uid: me(), kind: 'msg', text: `Gym-Date verschoben auf ${new Date(when).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}${place ? ' · ' + place : ''}`, d: Date.now() });
          closeSheet(); toast('Gym-Date geändert');
        } else {
          const nk = id();
          await db.set(P('dates/' + nk), { uid: me(), when, place, note, going: { [me()]: true } });
          db.set(P('feed/' + nk), { uid: me(), kind: 'date', when, place, text: note, d: Date.now() });
          closeSheet(); toast(when < Date.now() ? 'Gym-Date nachgetragen – die anderen können jetzt bestätigen' : 'Gym-Date verschickt');
        }
      } catch (e) { toast('Konnte nicht gespeichert werden (' + (e.code || e.message) + ')'); }
    };
    const del = c.querySelector('#s-del');
    if (del) del.onclick = async () => {
      if (!confirm('Gym-Date wirklich löschen? Die Bonuspunkte dafür fallen dann weg.')) return;
      try {
        await db.set(P('dates/' + k), null);
        if (D.feed[k]) db.set(P('feed/' + k), null);
        closeSheet(); toast('Gym-Date gelöscht');
      } catch (e) { toast('Konnte nicht gelöscht werden (' + (e.code || e.message) + ')'); }
    };
  });
}
$('h-newdate').onclick = () => dateSheet(null);
function toggleDate(k) {
  const x = D.dates[k]; if (!x) return;
  const past = x.when < Date.now(), on = x.going?.[me()] === true;
  // Sofort lokal anzeigen, dann speichern (falls Speichern scheitert, wird zurückgesetzt)
  const before = { ...(x.going || {}) };
  x.going = { ...before }; if (on) delete x.going[me()]; else x.going[me()] = true; render();
  db.set(P(`dates/${k}/going/${me()}`), on ? null : true).catch(e => { x.going = before; render(); toast('Konnte nicht gespeichert werden (' + (e.code || e.message) + ')'); });
  // Ein fester Feed-Eintrag pro Person und Date: beim Austreten wieder entfernen statt neue Nachrichten zu stapeln
  const fk = `dg-${k}-${me()}`;
  if (on) {
    // auch ältere „Bin dabei“-Nachrichten zu diesem Date entfernen
    const when = new Date(x.when).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    list(D.feed).filter(f => f.uid === me() && f.kind === 'msg' && (f.k === fk || (/dabei beim Gym-Date/.test(f.text || '') && (f.text || '').includes(when))))
      .forEach(f => db.set(P('feed/' + f.k), null).catch(() => {}));
  }
  else db.set(P('feed/' + fk), { uid: me(), kind: 'msg', text: `${past ? 'War dabei beim Gym-Date' : 'Bin dabei beim Gym-Date'} ${new Date(x.when).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}${x.place ? ' · ' + x.place : ''}`, d: Date.now() }).catch(() => {});
}

// ---------- Feed / Profil ----------
$('f-form').onsubmit = async e => {
  e.preventDefault();
  const inp = $('f-msg'), t = inp.value.trim();
  if (!t) { inp.focus(); return; }
  inp.value = '';
  try { await db.set(P('feed/' + id()), { uid: me(), kind: 'msg', text: t, d: Date.now() }); }
  catch (err) { inp.value = t; toast('Senden fehlgeschlagen: ' + (err.code || err.message || 'unbekannt')); }
};
$('p-recap').onclick = () => showRecap(weekStart(weekStart() - 3 * DAY));
$('h-newduel').onclick = duelSheet;
$('h-hall').onclick = openHall;
$('p-hall').onclick = openHall;
$('p-tour').onclick = () => startTour();
$('p-cer').onclick = () => showSeason(seasonIdx(), true);
$('p-wrap').onclick = () => showWrapped(new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear());
$('p-season').onclick = () => seasonIdx() > 0 ? showSeason(seasonIdx() - 1) : toast('Die erste Saison läuft noch');
$('p-add').onclick = () => workoutSheet({ title: 'Workout nachtragen', showDate: true, when: Date.now() - 36e5 });
$('p-invite').onclick = () => {
  const url = location.origin + location.pathname + '?g=' + encodeURIComponent(D.meta.name || L.group);
  const text = `Battle mich im Gym! Melde dich bei GymBattle in der Gruppe „${D.meta.name || L.group}“ an – mit deinem Namen und einer PIN deiner Wahl:`;
  if (navigator.share) navigator.share({ title: 'GymBattle', text, url }).catch(() => {});
  else navigator.clipboard.writeText(text + ' ' + url).then(() => toast('Einladungslink kopiert'));
};
$('p-push').onclick = async () => {
  if (!pushSupported) return toast(isDemo ? 'Push braucht die Firebase-Einrichtung' : 'Auf dem iPhone erst „Zum Home-Bildschirm“ hinzufügen');
  try { const token = await enablePush(); await db.set(P(`tokens/${me()}/${token.slice(-20).replace(/[.#$\[\]/]/g, '_')}`), token); L.push = 1; saveL(); render(); toast('Benachrichtigungen sind an'); }
  catch (e) { toast('Benachrichtigungen wurden nicht erlaubt'); }
};
$('p-strava').onclick = async () => {
  if (isDemo || !stravaClientId) return toast('Strava braucht erst die Firebase-Einrichtung');
  if (D.strava[me()]) {
    $('p-strava').textContent = '…';
    try { const r = await call('stravaSync', { crew: L.crew }); toast(r.imported ? `${r.imported} Training(s) von Strava übernommen` : 'Alles aktuell'); }
    catch (e) { toast('Strava-Sync fehlgeschlagen'); }
    return render();
  }
  const redirect = location.origin + location.pathname;
  location.href = 'https://www.strava.com/oauth/mobile/authorize?' + new URLSearchParams({ client_id: stravaClientId, redirect_uri: redirect, response_type: 'code', approval_prompt: 'auto', scope: 'activity:read_all', state: 'gb-' + L.crew });
};
// Rückkehr von Strava mit ?code=…
async function finishStrava() {
  const q = new URLSearchParams(location.search), code = q.get('code');
  if (!code || !(q.get('state') || '').startsWith('gb-')) return;
  history.replaceState(null, '', location.pathname);
  if (!(q.get('scope') || '').includes('activity:read')) return toast('Bitte erlaube Strava den Zugriff auf deine Aktivitäten');
  toast('Verbinde mit Strava …');
  try { const r = await call('stravaConnect', { code, crew: L.crew }); toast(`Strava verbunden – ${r.imported} Training(s) übernommen`); }
  catch (e) { toast('Strava-Verbindung fehlgeschlagen'); }
}
$('p-leave').onclick = () => { if (confirm('Abmelden? Mit Gruppe, Name und PIN kommst du jederzeit wieder rein.')) logout(); };

// ---------- Abzeichen ----------
const startHour = w => new Date(w.d - w.min * 6e4).getHours();
const pastWeeks = n => Array.from({ length: n }, (_, i) => weekStart(weekStart() - (i * 7 + 3) * DAY));
const BADGES = [
  { id: 'first', ic: 'sparkle', t: 'Erster Schritt', s: 'Erstes Workout eingetragen', p: u => [wl(u).length, 1] },
  { id: 'w10', ic: 'dumbbell', t: 'Dranbleiben', s: '10 Workouts', p: u => [wl(u).length, 10] },
  { id: 'w50', ic: 'dumbbell', t: 'Gym-Stammgast', s: '50 Workouts', p: u => [wl(u).length, 50] },
  { id: 'w100', ic: 'crown', t: 'Hundert', s: '100 Workouts', p: u => [wl(u).length, 100] },
  { id: 'h10', ic: 'clock', t: '10 Stunden', s: '10 Stunden Training gesamt', p: u => [Math.floor(wl(u).reduce((a, w) => a + w.min, 0) / 60), 10] },
  { id: 'h50', ic: 'clock', t: '50 Stunden', s: '50 Stunden Training gesamt', p: u => [Math.floor(wl(u).reduce((a, w) => a + w.min, 0) / 60), 50] },
  { id: 'early', ic: 'sun', t: 'Early Bird', s: 'Workout vor 8 Uhr begonnen', p: u => [+wl(u).some(w => startHour(w) >= 4 && startHour(w) < 8), 1] },
  { id: 'night', ic: 'moon', t: 'Nachteule', s: 'Workout nach 21 Uhr begonnen', p: u => [+wl(u).some(w => startHour(w) >= 21), 1] },
  { id: 'streak7', ic: 'flame', t: '7-Tage-Streak', s: '7 Tage am Stück dabei', p: u => [streak(u), 7] },
  { id: 'streak30', ic: 'flame', t: '30-Tage-Streak', s: '30 Tage am Stück dabei', p: u => [streak(u), 30] },
  { id: 'marathon', ic: 'mountain', t: 'Ausdauer', s: 'Ein Workout über 2 Stunden', p: u => [+wl(u).some(w => w.min >= 120), 1] },
  { id: 'allround', ic: 'layers', t: 'Allround-Talent', s: '5 verschiedene Sportarten', p: u => [new Set(wl(u).map(w => w.type)).size, 5] },
  { id: 'perfect', ic: 'star', t: 'Perfekte Woche', s: '5 Workouts in einer Woche', p: u => [Math.max(0, ...[weekStart(), ...pastWeeks(12)].map(w0 => week(wl(u), w0).length)), 5] },
  { id: 'pr1', ic: 'trophy', t: 'Erster Rekord', s: 'Einen Kraft-Rekord aufgestellt', p: u => [ll(u).filter(l => l.pr).length, 1] },
  { id: 'pr10', ic: 'trophy', t: 'Rekordjagd', s: '10 Kraft-Rekorde', p: u => [ll(u).filter(l => l.pr).length, 10] },
  { id: 'win1', ic: 'medal', t: 'Wochensieg', s: 'Eine Woche gewonnen', p: u => [pastWeeks(26).filter(w0 => weekWinner(w0) === u).length, 1] },
  { id: 'win5', ic: 'crown', t: 'Siegesserie', s: '5 Wochen gewonnen', p: u => [pastWeeks(26).filter(w0 => weekWinner(w0) === u).length, 5] },
  { id: 'season', ic: 'crown', t: 'Saisonsieg', s: 'Eine Saison gewonnen', p: u => [Array.from({ length: seasonIdx() }, (_, i) => i).filter(i => seasonWinner(i) === u).length, 1] },
  { id: 'team', ic: 'users', t: 'Teamplayer', s: '3 Gym-Dates zugesagt', p: u => [list(D.dates).filter(x => x.going?.[u] === true).length, 3] }
];
const badgeById = id => BADGES.find(b => b.id === id);
const owned = u => D.members[u]?.badges || {};
const badgeIcon = (b, on) => `<div class="bi ${on ? 'on' : ''}">${ic(on ? b.ic : 'lock')}</div>`;
// Neue Abzeichen erkennen, speichern und (außer beim allerersten Durchlauf) im Feed feiern
let badgeTimer;
function checkBadges() {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => {
    if (!D.members[me()]) return;
    const have = owned(me()), fresh = BADGES.filter(b => !have[b.id]).filter(b => { const [c, t] = b.p(me()); return c >= t; });
    if (!fresh.length) return;
    const silent = !L.badgeInit;
    const upd = {}; fresh.forEach(b => upd['badges/' + b.id] = Date.now());
    db.update(P('members/' + me()), upd);
    if (!silent) fresh.forEach(b => db.set(P('feed/' + id()), { uid: me(), kind: 'badge', b: b.id, d: Date.now() }));
    if (!silent) confetti(), toast(fresh.length === 1 ? `Neues Abzeichen: ${fresh[0].t}` : `${fresh.length} neue Abzeichen!`);
    L.badgeInit = 1; saveL();
  }, 800);
}

// ---------- Wochenrückblick ----------
function showRecap(w0) {
  const ms = Object.keys(D.members);
  const rows = ms.map(u => { const ws = week(wl(u), w0); return { u, p: score(u, w0), n: ws.length, min: ws.reduce((a, w) => a + w.min, 0),
    prs: week(ll(u), w0).filter(l => l.pr).length, fav: Object.entries(ws.reduce((m, w) => (m[w.type] = (m[w.type] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1])[0]?.[0] || '–' }; })
    .sort((a, b) => b.p - a.p);
  const win = weekWinner(w0), tie = !win && rows[0]?.p > 0;
  const longest = ms.flatMap(u => week(wl(u), w0)).sort((a, b) => b.min - a.min)[0];
  const newB = ms.flatMap(u => Object.entries(owned(u)).filter(([, t]) => t >= w0 && t < w0 + WEEK).map(([b]) => ({ u, b: badgeById(b) }))).filter(x => x.b);
  const end = new Date(w0 + WEEK - DAY), fmt = d => new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const total = rows.reduce((a, r) => a + r.n, 0);
  const cell = (r, k) => `<td>${r[k]}</td>`;
  openSheet(`<div class="recap">
    <p class="eyebrow">Wochenrückblick · ${fmt(w0)} – ${fmt(end)}</p>
    <div class="crown">${ic(win ? 'crown' : 'users')}</div>
    <h3 class="rc-title">${win ? `${esc(mem(win).name)} gewinnt die Woche` : tie ? 'Unentschieden!' : 'Eine ruhige Woche'}</h3>
    <p class="muted rc-sub">${win ? `mit ${rows[0].p} Punkten${win === me() ? ' – Glückwunsch!' : ''}` : tie ? 'Ihr wart gleich stark.' : 'Diese Woche holt ihr alles wieder rein.'}</p>
    <div class="card list">${rows.map((r, i) => `<div class="item"><span class="rank">${i + 1}</span>${av(r.u, 1)}<div class="grow"><div class="t">${esc(mem(r.u).name)}</div></div><span class="v">${r.p}</span></div>`).join('')}</div>
    <h2>Im Vergleich</h2>
    <div class="card"><table class="cmp"><tr><th></th>${rows.map(r => `<th>${av(r.u, 1)}</th>`).join('')}</tr>
      <tr><td>Workouts</td>${rows.map(r => cell(r, 'n')).join('')}</tr>
      <tr><td>Minuten</td>${rows.map(r => cell(r, 'min')).join('')}</tr>
      <tr><td>Rekorde</td>${rows.map(r => cell(r, 'prs')).join('')}</tr>
      <tr><td>Lieblingssport</td>${rows.map(r => `<td class="sm">${esc(r.fav)}</td>`).join('')}</tr></table></div>
    <h2>Highlights</h2>
    <div class="card list">
      <div class="item"><div class="bi on">${ic('users')}</div><div class="grow"><div class="t">${total} Workouts zusammen</div><div class="s">${rows.reduce((a, r) => a + r.min, 0)} Minuten als Gruppe</div></div></div>
      ${longest ? `<div class="item"><div class="bi on">${ic('mountain')}</div><div class="grow"><div class="t">Längstes Workout</div><div class="s">${esc(mem(longest.uid).name)} · ${esc(longest.type)} · ${longest.min} min</div></div></div>` : ''}
      ${newB.map(x => `<div class="item">${badgeIcon(x.b, 1)}<div class="grow"><div class="t">${esc(x.b.t)}</div><div class="s">Neues Abzeichen für ${esc(mem(x.u).name)}</div></div></div>`).join('')}
    </div>
    <button class="btn primary" data-close>Neue Woche, neues Glück</button></div>`);
}
function showSeason(i, preview = false) {
  const rows = seasonRank(i), win = preview ? rows[0]?.u : seasonWinner(i);
  const fmt = d => new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  openSheet(`<div class="recap">
    <p class="eyebrow">${preview ? `Vorschau · Saison ${i + 1} läuft noch` : `Saison ${i + 1} ist vorbei · ${fmt(seasonWeeks(i)[0])} – ${fmt(seasonEnd(i) - DAY)}`}</p>
    <div class="stage cer"><div class="podium big" id="s-podium"></div></div>
    <h3 class="rc-title">${win ? `${esc(mem(win).name)} gewinnt die Saison!` : 'Unentschieden!'}</h3>
    <p class="muted rc-sub">${win ? `mit ${rows[0].p} Punkten` : 'Diesmal gibt es keinen alleinigen Sieg.'}</p>
    ${win ? `<div class="card reward">${ic('trophy')}<div><div class="s">Ihr Preis</div><div class="t">${esc(reward(i))}</div></div></div>` : ''}
    ${isGirl(me()) && seasonWinner(i, isGirl) ? `<div class="card reward girls">${ic('crown')}<div><div class="s">Girls-Wertung · ${esc(mem(seasonWinner(i, isGirl)).name)} gewinnt</div><div class="t">${esc(reward('g' + i))}</div></div></div>` : ''}
    <div class="card list">${rows.map((r, k) => `<div class="item"><span class="rank">${k + 1}</span>${av(r.u, 1)}<div class="grow"><div class="t">${esc(mem(r.u).name)}</div></div><span class="v">${r.p}</span></div>`).join('')}</div>
    ${preview ? '<p class="muted" style="text-align:center;font-size:13px">So sieht die Siegerehrung am Saisonende aus – mit dem aktuellen Zwischenstand.</p><button class="btn primary" data-close>Schließen</button></div>`' : `<p class="muted" style="text-align:center;font-size:13px">Alle Punkte stehen wieder auf 0 – Saison ${i + 2} läuft. Neuer Preis: ${esc(reward(i + 1))}</p>
    <button class="btn primary" data-close>Auf in die nächste Saison</button></div>`}`, c => {
    const el = c.querySelector('#s-podium'), top = rows.slice(0, 3), stops = [];
    el.innerHTML = [1, 0, 2].map(k => top[k] ? `<div class="pd p${k + 1}"><svg class="av3d" data-u="${top[k].u}"></svg><div class="pn">${esc(mem(top[k].u).name)}</div><div class="pp">${top[k].p} P</div></div>` : '<div class="pd"></div>').join('');
    // Siegerehrung: Platz 3, dann 2, dann 1 steigen aufs Podest; danach bekommt Platz 1 die Medaille
    const draw = (sv, medal) => stops.push(avatar(sv, mem(sv.dataset.u).color, top.findIndex(r => r.u === sv.dataset.u) + 1, false, gearOf(sv.dataset.u, medal)));
    el.querySelectorAll('svg.av3d').forEach(sv => draw(sv, false));
    const tm = setTimeout(() => { const sv = win && el.querySelector(`svg.av3d[data-u="${win}"]`); if (!sv) return; draw(sv, true); sv.closest('.pd').classList.add('medal'); confetti(160); }, 2700);
    sheetStop = () => { clearTimeout(tm); stops.forEach(f => f()); };
  });
}
// ---------- Kommentare ----------
const comments = f => Object.entries(f?.c || {}).map(([id, c]) => ({ id, ...c })).sort((a, b) => a.d - b.d);
const cmtHTML = c => `<div class="cmt"><b>${esc(mem(c.uid).name)}</b> ${esc(c.text)} <span class="muted">· ${ago(c.d)}</span></div>`;
function commentSheet(k) {
  const f = D.feed[k]; if (!f) return;
  const list = () => comments(D.feed[k]).map(c => `<div class="item cm">${av(c.uid, 1)}<div class="grow"><div class="t">${esc(mem(c.uid).name)} <span class="muted">· ${ago(c.d)}</span></div><div>${esc(c.text)}</div></div>${c.uid === me() ? `<button class="x" data-del="${c.id}">Löschen</button>` : ''}</div>`).join('') || '<div class="empty">Noch keine Kommentare. Schreib den ersten!</div>';
  openSheet(`<h3>Kommentare</h3><p class="muted" style="margin-top:-6px">zu ${esc(mem(f.uid).name)}s Beitrag${f.w ? ` · ${esc(f.w.type)}, ${f.w.min} min` : f.text ? ` · „${esc(f.text.slice(0, 40))}“` : ''}</p>
    <div class="list cmlist" id="s-cm"></div>
    <div id="s-cf"><input id="s-ct" maxlength="300" placeholder="Kommentar schreiben…" autocomplete="off" enterkeyhint="send"><button type="button" class="btn primary" id="s-cs">Senden</button></div>
    <button class="btn" data-close>Schließen</button>`, c => {
    const box = c.querySelector('#s-cm');
    const draw = () => { box.innerHTML = list(); box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => db.set(P(`feed/${k}/c/${b.dataset.del}`), null).then(draw)); box.scrollTop = box.scrollHeight; };
    draw(); cmtRedraw = draw;
    let busy = false;
    const send = async () => {
      if (busy) return; const inp = c.querySelector('#s-ct'), text = inp.value.trim(); if (!text) return;
      busy = true;
      try { await db.push(P(`feed/${k}/c`), { uid: me(), text, d: Date.now() }); inp.value = ''; draw(); }
      catch (err) { toast('Senden fehlgeschlagen: ' + (err.code || err.message)); }
      busy = false;
    };
    c.querySelector('#s-cs').onclick = send;
    c.querySelector('#s-ct').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
    sheetStop = () => { cmtRedraw = null; };
  });
}
let cmtRedraw = null;
// Feed räumt sich selbst auf: Beiträge älter als 7 Tage werden gelöscht (eigene; Admin alle)
async function cleanFeed() {
  try {
    const all = await db.get(P('feed')) || {}, old = Date.now() - FEED_TTL, isAdmin = D.admin === me();
    const ds = await db.get(P('duels')) || {};
    for (const [k, x] of Object.entries(ds)) if (x.end < Date.now() - 7 * DAY && (x.from === me() || x.to === me() || isAdmin)) await db.set(P('duels/' + k), null);
    for (const [k, f] of Object.entries(all)) if (f.d < old && (f.uid === me() || isAdmin)) await db.set(P('feed/' + k), null);
  } catch (e) { console.warn('cleanFeed', e); }
}
function maybeRecap() {
  const si = seasonIdx();
  if (L.seasonSeen == null) { L.seasonSeen = si; saveL(); }
  if (L.seasonSeen < si) { L.seasonSeen = si; L.recapSeen = weekStart(); saveL(); if ($('sheet').hidden) return showSeason(si - 1); }
  const cur = weekStart();
  if (L.recapSeen === cur) return;
  const last = weekStart(cur - 3 * DAY);
  L.recapSeen = cur; saveL();
  if (Object.keys(D.members).some(u => week(wl(u), last).length) && $('sheet').hidden) showRecap(last);
}

// ---------- Anmeldung: Gruppe + Name + PIN ----------
// Gruppe und Name werden zu IDs; die PIN wird nur als SHA-256-Hash gespeichert (secrets/…, für niemanden lesbar).
// Ein Gerät „beansprucht“ ein Profil, indem es den Hash unter claims/… ablegt – die Datenbank-Regeln
// erlauben das nur, wenn er zum gespeicherten Hash passt. Alle Schreibrechte hängen an diesem Anspruch.
const slug = t => t.trim().toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
async function pinHash(gid, pid, pin) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`gymbattle:${gid}:${pid}:${pin}`));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function claim(gid, pid, hash) {
  if (isDemo && (await db.get(`secrets/${gid}/${pid}`)) !== hash) throw new Error('pin');
  await db.set(`claims/${gid}/${pid}/${db.uid}`, hash);
}
async function login() {
  const group = $('o-group').value.trim(), name = $('o-name').value.trim(), pin = $('o-pin').value.trim();
  const gid = slug(group), pid = slug(name);
  if (!gid) return toast('Wie heißt eure Gruppe?');
  if (!pid) return toast('Wie heißt du?');
  if (!/^\d{4,8}$/.test(pin)) return toast('Die PIN braucht 4 bis 8 Ziffern');
  const btn = $('o-go'); btn.disabled = true; btn.textContent = 'Einen Moment …';
  try {
    const hash = await pinHash(gid, pid, pin), base = `crews/${gid}`;
    const meta = await db.get(`${base}/meta`);
    if (!meta && !confirm(`Die Gruppe „${group}“ gibt es noch nicht. Neu erstellen? Du wirst dann Admin.`)) return;
    const member = meta ? await db.get(`${base}/members/${pid}`) : null;
    if (meta && !member && (await db.get(`${base}/banned/${pid}`))) return toast('Du kannst dieser Gruppe nicht beitreten');
    if (member) {
      // Bestehendes Profil: PIN prüfen (hat die Admin die PIN zurückgesetzt, wird die neue PIN gespeichert)
      try { await claim(gid, pid, hash); }
      catch (e) {
        try { if (isDemo && await db.get(`secrets/${gid}/${pid}`)) throw e; await db.set(`secrets/${gid}/${pid}`, hash); await claim(gid, pid, hash); toast('Neue PIN gespeichert'); }
        catch (e2) { return toast('Falsche PIN für ' + member.name); }
      }
    } else {
      // Neues Profil. Ein früherer, abgebrochener Versuch kann eine PIN ohne Profil hinterlassen haben:
      // erst mit dieser PIN versuchen, sonst die verwaiste PIN überschreiben (erlauben die Regeln nur ohne Profil).
      try { await claim(gid, pid, hash); }
      catch (e) {
        try { await db.set(`secrets/${gid}/${pid}`, hash); await claim(gid, pid, hash); }
        catch (e2) { console.error(e2); return toast('Profil konnte nicht angelegt werden (' + (e2.code || e2.message || 'Fehler') + ') – sind die aktuellen Regeln in Firebase eingetragen?'); }
      }
      if (!meta) await db.set(`${base}/meta`, { name: group, created: Date.now() });
      const count = Object.keys((await db.get(`${base}/members`)) || {}).length;
      await db.set(`${base}/members/${pid}`, { name, color: COLORS[count % COLORS.length], joined: Date.now() });
      if (!meta) await db.set(`${base}/admin`, pid);
      await db.set(`${base}/feed/${id()}`, { uid: pid, kind: 'join', d: Date.now() });
    }
    Object.assign(L, { crew: gid, pid, name: member?.name || name, group: meta?.name || group }); saveL();
    history.replaceState(null, '', location.pathname);
    connect();
  } catch (e) { console.error(e); toast('Anmeldung fehlgeschlagen – sind die neuen Regeln in Firebase eingetragen?'); }
  finally { btn.disabled = false; btn.textContent = 'Los geht’s'; }
}
$('o-go').onclick = login;
$('o-pin').onkeydown = e => { if (e.key === 'Enter') login(); };
// PIN-Felder: nur Ziffern, keine Passwort-Manager
document.addEventListener('input', e => { if (e.target.classList?.contains('pin')) { const v = e.target.value.replace(/\D/g, '').slice(0, 8); if (v !== e.target.value) e.target.value = v; } });
function logout() {
  db.update(P('status/' + me()), { online: false, session: null }).catch(() => {});
  db.remove(`claims/${L.crew}/${me()}/${db.uid}`).catch(() => {});
  localStorage.removeItem(LK);
  location.replace(location.pathname + '?g=' + encodeURIComponent(L.group || ''));
}
function changePinSheet() {
  openSheet(`<h3>PIN ändern</h3>
    <label>Neue PIN (4–8 Ziffern)</label><input id="s-pin" type="text" class="pin" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true" maxlength="8">
    <label>Nochmal</label><input id="s-pin2" type="text" class="pin" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true" maxlength="8">
    <div class="row"><button class="btn" data-close>Abbrechen</button><button class="btn primary" id="s-ok">Speichern</button></div>`, c => {
    c.querySelector('#s-ok').onclick = async () => {
      const p1 = c.querySelector('#s-pin').value, p2 = c.querySelector('#s-pin2').value;
      if (!/^\d{4,8}$/.test(p1)) return toast('Die PIN braucht 4 bis 8 Ziffern');
      if (p1 !== p2) return toast('Die PINs stimmen nicht überein');
      try { const h = await pinHash(L.crew, me(), p1); await db.set(`secrets/${L.crew}/${me()}`, h); await claim(L.crew, me(), h); closeSheet(); toast('PIN geändert'); }
      catch (e) { toast('PIN ändern fehlgeschlagen'); }
    };
  });
}
async function resetPin(u) {
  if (!confirm(`PIN von ${mem(u).name} zurücksetzen? Danach meldet sich die Person mit einer neuen PIN an.`)) return;
  try { await db.remove(`secrets/${L.crew}/${u}`); toast(`${mem(u).name} kann jetzt eine neue PIN festlegen`); }
  catch (e) { toast('Zurücksetzen fehlgeschlagen'); }
}
async function kick(u) {
  if (!confirm(`${mem(u).name} wirklich aus der Gruppe entfernen? Die Person kann dann nicht mehr beitreten.`)) return;
  try { await db.update(P(''), { ['members/' + u]: null, ['status/' + u]: null, ['banned/' + u]: true }); await db.remove(`secrets/${L.crew}/${u}`).catch(() => {}); toast(`${mem(u).name} wurde entfernt`); }
  catch (e) { toast('Entfernen fehlgeschlagen'); }
}

// ---------- Live-Verbindung ----------
function connect() {
  db.presence(P('status/' + me()));
  const on = (path, key, cb) => db.listen(P(path), v => { const prev = D[key]; D[key] = v || {}; loaded.add(key); if (booted) cb?.(prev); if (!$('sheet').hidden && key !== 'feed') return; render(); });
  const stillMember = () => { if (!D.members[me()]) { localStorage.removeItem(LK); alert('Du bist nicht mehr Mitglied dieser Gruppe.'); location.replace(location.pathname); } };
  on('members', 'members', stillMember);
  on('status', 'status', prev => { for (const u in D.status) if (u !== me() && live(D.status[u]?.session) && !live(prev[u]?.session)) toast(`${mem(u).name} ist jetzt im Gym`); checkForgotten(); });
  db.listen(P('admin'), v => { D.admin = v; loaded.add('admin'); render(); });
  db.listen(P('meta'), v => { D.meta = v || {}; loaded.add('meta'); render(); });
  on('workouts', 'workouts', checkBadges); on('lifts', 'lifts', checkBadges); on('dates', 'dates', checkBadges); on('rest', 'rest'); on('girls', 'girls'); on('duels', 'duels', prev => { for (const k in D.duels) { const x = D.duels[k]; if (!prev[k] && x.to === me()) toast(`${mem(x.from).name} fordert dich zum Duell heraus!`); if (prev[k] && !prev[k].acc && x.acc && x.from === me()) toast(`${mem(x.to).name} hat dein Duell angenommen`); } }); on('strava', 'strava');
  db.listenLast(P('feed'), 100, v => {
    const prev = D.feed; D.feed = v || {}; loaded.add('feed');
    if (booted) for (const k in D.feed) { const f = D.feed[k];
      const before = new Set(Object.keys(prev[k]?.c || {}));
      if (prev[k]) for (const [id, cm] of Object.entries(f.c || {})) if (!before.has(id) && cm.uid !== me() && (f.uid === me() || comments(prev[k]).some(x => x.uid === me()))) toast(`${mem(cm.uid).name}${f.uid === me() ? ' kommentiert' : ' antwortet'}: ${cm.text}`); if (!prev[k] && f.uid !== me() && f.kind === 'msg') toast(`${mem(f.uid).name}: ${f.text}`); if (!prev[k] && f.uid !== me() && f.kind === 'date') toast(`${mem(f.uid).name} schlägt ein Gym-Date vor`); }
    if ($('sheet').hidden) render(); else cmtRedraw?.();
  });
  setTimeout(() => { if (!ready()) { loadTimeout = true; render(); } }, 8000);
  setTimeout(cleanFeed, 4000);
  const boot = () => { if (!ready()) return setTimeout(boot, 300); booted = true; stillMember(); checkForgotten(); checkBadges(); if (!maybeTour() && !maybeWrapped()) maybeRecap(); }; setTimeout(boot, 1500);
  go('home');
  finishStrava();
}

if (isDemo) { $('demo').hidden = false; document.body.style.paddingTop = 'calc(30px + env(safe-area-inset-top))'; }
const inv = new URLSearchParams(location.search).get('g');
if (inv) $('o-group').value = inv;
if (L.crew && L.pid) {
  // Prüfen, ob dieses Gerät das Profil noch beanspruchen darf (z. B. nach PIN-Reset oder Entfernen)
  db.get(`claims/${L.crew}/${L.pid}/${db.uid}`).then(v => { if (v) connect(); else { localStorage.removeItem(LK); go('start'); } }).catch(() => { go('start'); });
} else go('start');
document.addEventListener('visibilitychange', () => { if (!document.hidden && L.crew) db.update(P('status/' + me()), { online: true, seen: Date.now() }); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
