// Huss – tägliche Aufweck-Spiele (Konzentration)
(() => {
const GAMES = {
  sudoku:  { n: "Mini-Sudoku",   d: "Fülle das 6×6-Feld: Jede Zahl von 1 bis 6 kommt in jeder Zeile, Spalte und jedem Block genau einmal vor.", low: true },
  schulte: { n: "Zahlenjagd",    d: "Tippe die Zahlen 1 bis 25 so schnell wie möglich der Reihe nach. Falsch getippt: +2 Sekunden.", low: true },
  memory:  { n: "Memory",        d: "Finde alle Paare. Jedes falsche Paar kostet 1 Sekunde extra.", low: true },
  stroop:  { n: "Farbfalle",     d: "Tippe die Farbe, in der das Wort geschrieben ist, nicht das Wort selbst. Falsch: +2 Sekunden.", low: true },
  rechnen: { n: "Kopfrechnen",   d: "Löse 12 Aufgaben so schnell du kannst. Überspringen kostet 5 Sekunden.", low: true },
  merken:  { n: "Muster merken", d: "Merk dir, welche Felder nacheinander aufleuchten, und tippe sie in derselben Reihenfolge nach. Jede Runde wird es eins mehr.", low: false },
  pfeile:  { n: "Pfeil-Fokus",   d: "Tippe die Richtung des mittleren Pfeils. Die äußeren Pfeile wollen dich ablenken. Falsch: +2 Sekunden.", low: true },
};
const COIN = 15, ALL_BONUS = 25;

// ---------- Zufall mit Tages-Seed (alle haben dieselben Rätsel) ----------
function seedOf(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }
function rng(str) { let a = seedOf(str); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

function today() { return shuffle(Object.keys(GAMES), rng("huss-spiele-" + dayKey())).slice(0, 3); }
function res() { const dk = dayKey(); return me && me.games && me.games.day === dk ? me.games.res || {} : {}; }
const fmtT = ms => { const s = ms / 1000; return s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}` : s.toFixed(1) + " s"; };
const fmt = (id, v) => GAMES[id].low ? fmtT(v) : `Stufe ${v}`;

let cur = null, tickIv = null;
const el = s => document.querySelector(s);

// ---------- Übersicht ----------
function draw() {
  if (!me || !el("#gList")) return;
  const ids = today(), R = res();
  const done = ids.filter(i => R[i] !== undefined).length;
  el("#gSub").textContent = `Drei neue Spiele jeden Tag, für alle in der Gruppe gleich. Erster Abschluss: +${COIN} Münzen pro Spiel, alle drei: +${ALL_BONUS} extra. · Heute ${done}/3 geschafft`;
  el("#gList").innerHTML = ids.map(id => `<div class="gitem${cur && cur.id === id ? " on" : ""}" data-g="${id}">
      <div><b>${GAMES[id].n}</b><div class="muted" style="font-size:13px">${R[id] !== undefined ? "Bestes Ergebnis: " + fmt(id, R[id]) : "Noch nicht gespielt"}</div></div>
      <span class="gbtn">${R[id] !== undefined ? "Nochmal" : "Spielen"}</span></div>`).join("");
  document.querySelectorAll("#gList [data-g]").forEach(b => b.onclick = () => start(b.dataset.g));
  board();
}
function board() {
  const ids = today(), dk = dayKey(), us = Object.entries(allUsers());
  el("#gBoard").innerHTML = ids.map(id => {
    const rows = us.filter(([, u]) => u.games && u.games.day === dk && u.games.res && u.games.res[id] !== undefined)
      .map(([uid, u]) => ({ uid, n: u.name, v: u.games.res[id] }))
      .sort((a, b) => GAMES[id].low ? a.v - b.v : b.v - a.v).slice(0, 5);
    return `<div style="margin-bottom:10px"><b style="color:var(--deep,#3b3f78)">${GAMES[id].n}</b><br>` +
      (rows.length ? rows.map((r, i) => `${i + 1}. ${r.uid === myId() ? "<b>" + esc(r.n) + "</b>" : esc(r.n)} · ${fmt(id, r.v)}`).join("<br>") : "Noch niemand") + "</div>";
  }).join("");
}

// ---------- Spielrahmen ----------
function start(id) {
  stop();
  const r = rng("huss-" + id + "-" + dayKey());
  cur = { id, t0: performance.now(), pen: 0, r };
  el("#gArea").innerHTML = `<div class="card"><div class="ghead"><h2 style="margin:0">${GAMES[id].n}</h2><span id="gTime" class="gtime"></span></div>
    <div class="muted" style="margin:6px 0 12px">${GAMES[id].d}</div><div id="gPlay"></div>
    <div style="text-align:center;margin-top:12px"><span class="gbtn ghost" id="gQuit">Abbrechen</span></div></div>`;
  el("#gQuit").onclick = () => { stop(); el("#gArea").innerHTML = ""; draw(); };
  if (GAMES[id].low) tickIv = setInterval(() => { const t = el("#gTime"); if (t && cur) t.textContent = fmtT(elapsed()); }, 100);
  PLAY[id](el("#gPlay"), r);
  draw();
  window.scrollTo({ top: el("#gArea").getBoundingClientRect().top + window.scrollY - 130, behavior: "smooth" });
}
function stop() { clearInterval(tickIv); tickIv = null; if (cur && cur.cleanup) cur.cleanup(); cur = null; }
const elapsed = () => performance.now() - cur.t0 + cur.pen;
function penalty(ms, node) { cur.pen += ms; sfx("pop"); if (node) { node.classList.remove("gshake"); void node.offsetWidth; node.classList.add("gshake"); } }

function finish(score) {
  const id = cur.id; stop();
  const dk = dayKey();
  if (!me.games || me.games.day !== dk) me.games = { day: dk, res: {} };
  const R = me.games.res, prev = R[id], first = prev === undefined;
  const better = first || (GAMES[id].low ? score < prev : score > prev);
  let msg = `${GAMES[id].n}: ${fmt(id, score)}`;
  if (better) R[id] = score;
  if (first) { me.coins += COIN; msg += ` · +${COIN} Münzen`; }
  else if (better) msg += " · neue Bestleistung";
  if (first && today().includes(id) && today().every(g => R[g] !== undefined)) { me.coins += ALL_BONUS; msg += ` · Alle drei geschafft, +${ALL_BONUS}`; confetti(); }
  sfx(first ? "coin" : "chime");
  save(); toast(msg);
  el("#gArea").innerHTML = `<div class="card" style="text-align:center"><h2>${GAMES[id].n}</h2><div class="gbig">${fmt(id, score)}</div>
    <div class="muted">${first ? `+${COIN} Münzen` : better ? "Neue Bestleistung!" : "Bestes Ergebnis heute: " + fmt(id, R[id])}</div>
    <div style="margin-top:12px"><span class="gbtn" id="gAgain">Nochmal</span></div></div>`;
  el("#gAgain").onclick = () => start(id);
  render();
}

// ---------- Spiele ----------
const PLAY = {};

// Mini-Sudoku 6x6 (Blöcke 2 Zeilen x 3 Spalten)
function countSol(g, lim = 2) {
  const i = g.indexOf(0); if (i < 0) return 1;
  const r = Math.floor(i / 6), c = i % 6; let n = 0;
  for (let v = 1; v <= 6 && n < lim; v++) {
    let ok = true;
    for (let k = 0; k < 6 && ok; k++) if (g[r * 6 + k] === v || g[k * 6 + c] === v) ok = false;
    const br = r - r % 2, bc = c - c % 3;
    for (let a = 0; a < 2 && ok; a++) for (let b = 0; b < 3; b++) if (g[(br + a) * 6 + bc + b] === v) ok = false;
    if (ok) { g[i] = v; n += countSol(g, lim - n); g[i] = 0; }
  }
  return n;
}
PLAY.sudoku = (box, r) => {
  const digits = shuffle([1, 2, 3, 4, 5, 6], r);
  const bands = shuffle([0, 1, 2], r).flatMap(b => shuffle([0, 1], r).map(x => b * 2 + x));
  const stacks = shuffle([0, 1], r).flatMap(s => shuffle([0, 1, 2], r).map(x => s * 3 + x));
  const sol = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const R = bands[i], C = stacks[j]; sol.push(digits[(3 * (R % 2) + Math.floor(R / 2) + C) % 6]); }
  const g = [...sol];
  for (const i of shuffle([...Array(36).keys()], r)) { if (g.filter(Boolean).length <= 14) break; const v = g[i]; g[i] = 0; if (countSol([...g]) !== 1) g[i] = v; }
  const given = g.map(Boolean); let sel = given.indexOf(false);
  const paint = () => {
    box.innerHTML = `<div class="sgrid">${g.map((v, i) => { const rr = Math.floor(i / 6), cc = i % 6;
      const cls = ["scell", given[i] ? "giv" : "", i === sel ? "sel" : "", !given[i] && v && v !== sol[i] ? "bad" : "", cc === 2 ? "br" : "", rr % 2 === 1 && rr < 5 ? "bb" : ""].join(" ");
      return `<div class="${cls}" data-i="${i}">${v || ""}</div>`; }).join("")}</div>
      <div class="spad">${[1, 2, 3, 4, 5, 6].map(n => `<span data-n="${n}">${n}</span>`).join("")}<span data-n="0">Löschen</span></div>`;
    box.querySelectorAll(".scell").forEach(c => c.onclick = () => { const i = +c.dataset.i; if (!given[i]) { sel = i; paint(); } });
    box.querySelectorAll(".spad span").forEach(b => b.onclick = () => {
      if (sel < 0 || given[sel]) return; g[sel] = +b.dataset.n; sfx("click");
      if (g.every((v, i) => v === sol[i])) return finish(elapsed());
      paint();
    });
  };
  paint();
};

// Zahlenjagd (Schulte-Tabelle)
PLAY.schulte = (box, r) => {
  const nums = shuffle([...Array(25).keys()].map(x => x + 1), r); let next = 1;
  box.innerHTML = `<div class="muted" style="text-align:center;margin-bottom:6px">Nächste Zahl: <b id="sNext">1</b></div><div class="tgrid">${nums.map(n => `<div class="tcell" data-n="${n}">${n}</div>`).join("")}</div>`;
  box.querySelectorAll(".tcell").forEach(c => c.onclick = () => {
    if (+c.dataset.n === next) { c.classList.add("done"); sfx("click"); next++; if (next > 25) return finish(elapsed()); box.querySelector("#sNext").textContent = next; }
    else if (!c.classList.contains("done")) penalty(2000, c);
  });
};

// Memory
const SHAPES = [
  ["#e5484d", '<circle cx="20" cy="20" r="13"/>'],
  ["#3e63dd", '<rect x="8" y="8" width="24" height="24" rx="4"/>'],
  ["#30a46c", '<polygon points="20,6 34,32 6,32"/>'],
  ["#f5a524", '<polygon points="20,4 24.5,15 36,15.5 27,23 30,35 20,28 10,35 13,23 4,15.5 15.5,15"/>'],
  ["#e93d82", '<path d="M20 34 C8 25 4 18 8 12 C12 7 18 9 20 13 C22 9 28 7 32 12 C36 18 32 25 20 34Z"/>'],
  ["#8e4ec6", '<polygon points="20,4 34,20 20,36 6,20"/>'],
  ["#12a594", '<path d="M26 6 A14 14 0 1 0 34 26 A11 11 0 1 1 26 6Z"/>'],
  ["#d6409f", '<path d="M20 6 L23 17 L34 20 L23 23 L20 34 L17 23 L6 20 L17 17Z"/>'],
];
PLAY.memory = (box, r) => {
  const cards = shuffle([...Array(8).keys(), ...Array(8).keys()], r); let open = [], found = 0, lock = false;
  box.innerHTML = `<div class="mgrid">${cards.map((s, i) => `<div class="mcard" data-i="${i}"><svg viewBox="0 0 40 40" fill="${SHAPES[s][0]}">${SHAPES[s][1]}</svg></div>`).join("")}</div>`;
  box.querySelectorAll(".mcard").forEach(c => c.onclick = () => {
    if (lock || c.classList.contains("up")) return;
    c.classList.add("up"); sfx("click"); open.push(c);
    if (open.length < 2) return;
    const [a, b] = open; open = [];
    if (cards[a.dataset.i] === cards[b.dataset.i]) { a.classList.add("got"); b.classList.add("got"); found++; if (found === 8) setTimeout(() => cur && finish(elapsed()), 300); }
    else { cur.pen += 1000; lock = true; setTimeout(() => { a.classList.remove("up"); b.classList.remove("up"); lock = false; }, 650); }
  });
};

// Farbfalle (Stroop)
const COLS = [["Rot", "#e5484d"], ["Blau", "#3e63dd"], ["Grün", "#30a46c"], ["Gelb", "#f0b400"], ["Lila", "#8e4ec6"]];
PLAY.stroop = (box, r) => {
  const rounds = Array.from({ length: 16 }, () => { const w = ri(r, 0, 4); let k = ri(r, 0, 3); if (k >= w) k++; return [w, k]; });
  let i = 0;
  const paint = () => {
    const [w, k] = rounds[i];
    box.innerHTML = `<div class="muted" style="text-align:center">${i + 1} / ${rounds.length}</div><div class="sword" style="color:${COLS[k][1]}">${COLS[w][0]}</div>
      <div class="sbtns">${shuffle(COLS.map((c, j) => j), r).map(j => `<span data-k="${j}"><i style="background:${COLS[j][1]}"></i>${COLS[j][0]}</span>`).join("")}</div>`;
    box.querySelectorAll(".sbtns span").forEach(b => b.onclick = () => {
      if (+b.dataset.k === k) { sfx("click"); i++; if (i >= rounds.length) return finish(elapsed()); paint(); }
      else penalty(2000, box.querySelector(".sword"));
    });
  };
  paint();
};

// Kopfrechnen
PLAY.rechnen = (box, r) => {
  const tasks = Array.from({ length: 12 }, (_, n) => {
    const t = n % 4;
    if (t === 0) { const a = ri(r, 12, 89), b = ri(r, 11, 79); return [`${a} + ${b}`, a + b]; }
    if (t === 1) { const a = ri(r, 40, 120), b = ri(r, 11, a - 5); return [`${a} − ${b}`, a - b]; }
    if (t === 2) { const a = ri(r, 3, 12), b = ri(r, 3, 12); return [`${a} · ${b}`, a * b]; }
    const b = ri(r, 2, 9), q = ri(r, 3, 12); return [`${b * q} : ${b}`, q];
  });
  let i = 0, inp = "";
  const paint = () => {
    box.innerHTML = `<div class="muted" style="text-align:center">${i + 1} / ${tasks.length}</div><div class="sword" style="color:inherit">${tasks[i][0]} = <u>${inp || "&nbsp;&nbsp;&nbsp;"}</u></div>
      <div class="kpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<span data-n="${n}">${n}</span>`).join("")}<span data-n="del">Löschen</span><span data-n="0">0</span><span data-n="skip">Weiter</span></div>`;
    box.querySelectorAll(".kpad span").forEach(b => b.onclick = () => {
      const n = b.dataset.n;
      if (n === "del") inp = inp.slice(0, -1);
      else if (n === "skip") { cur.pen += 5000; inp = ""; i++; if (i >= tasks.length) return finish(elapsed()); }
      else if (inp.length < 4) inp += n;
      sfx("click");
      if (+inp === tasks[i][1] && inp !== "") { inp = ""; i++; if (i >= tasks.length) return finish(elapsed()); }
      paint();
    });
  };
  paint();
};

// Muster merken
PLAY.merken = (box, r) => {
  const seq = Array.from({ length: 20 }, () => ri(r, 0, 8)); let level = 3, pos = 0, input = false, alive = true;
  cur.cleanup = () => { alive = false; };
  box.innerHTML = `<div class="muted" style="text-align:center" id="mInfo"></div><div class="pgrid">${[...Array(9).keys()].map(i => `<div class="pcell" data-i="${i}"></div>`).join("")}</div>`;
  const cells = [...box.querySelectorAll(".pcell")], info = box.querySelector("#mInfo");
  const flash = (i, ms = 420) => { cells[i].classList.add("lit"); setTimeout(() => cells[i].classList.remove("lit"), ms); };
  const show = () => {
    input = false; pos = 0; info.textContent = `Stufe ${level - 2} · Gut hinschauen …`;
    seq.slice(0, level).forEach((c, k) => setTimeout(() => { if (alive) { flash(c); sfx("click"); } }, 700 + k * 650));
    setTimeout(() => { if (alive) { input = true; info.textContent = `Stufe ${level - 2} · Jetzt du! (${level} Felder)`; } }, 700 + level * 650);
  };
  cells.forEach(c => c.onclick = () => {
    if (!input) return; const i = +c.dataset.i; flash(i, 200);
    if (i !== seq[pos]) { input = false; c.classList.add("wrong"); sfx("pop"); return setTimeout(() => cur && finish(level - 3), 700); }
    pos++;
    if (pos === level) { input = false; sfx("chime"); if (level === seq.length) return finish(level - 2); level++; setTimeout(show, 600); }
  });
  show();
};

// Pfeil-Fokus (Flanker)
PLAY.pfeile = (box, r) => {
  const rounds = Array.from({ length: 18 }, () => [r() < .5 ? "left" : "right", r() < .55]);
  let i = 0;
  const arrow = d => `<svg viewBox="0 0 40 40" width="40" height="40"><path d="${d === "left" ? "M30 20 H10 M18 11 L9 20 L18 29" : "M10 20 H30 M22 11 L31 20 L22 29"}" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const paint = () => {
    const [d, same] = rounds[i], o = same ? d : (d === "left" ? "right" : "left");
    box.innerHTML = `<div class="muted" style="text-align:center">${i + 1} / ${rounds.length}</div>
      <div class="arow">${arrow(o)}${arrow(o)}<b>${arrow(d)}</b>${arrow(o)}${arrow(o)}</div>
      <div class="sbtns two"><span data-d="left">Links</span><span data-d="right">Rechts</span></div>`;
    box.querySelectorAll(".sbtns span").forEach(b => b.onclick = () => {
      if (b.dataset.d === d) { sfx("click"); i++; if (i >= rounds.length) return finish(elapsed()); paint(); }
      else penalty(2000, box.querySelector(".arow"));
    });
  };
  paint();
};

window.Games = { draw, stop, today, start, GAMES };
})();
