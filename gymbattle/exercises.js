// Übungen mit animierten 3D-Figuren (eigener Mini-Renderer, keine Bibliothek).
// Posen werden in Seitenansicht angegeben: x nach vorn (100 = Mitte), y nach unten (200 = Boden).
// Gelenke: h Kopf (wird berechnet), s Schulter, e Ellbogen, w Hand, p Hüfte, k Knie, f Fuß.
// Ein Punkt gilt für beide Körperseiten; mit L/R-Suffix (z. B. kL) nur für links bzw. rechts.
// Optional dritter Wert = seitlicher Abstand von der Körpermitte (z. B. Arme seitlich heben).
const STAND = { s: [100, 55], p: [100, 110], k: [100, 155], f: [100, 200], e: [104, 82], w: [106, 108] };
const P = o => ({ ...STAND, ...o });
const PUSH = { s: [140, 150], e: [140, 175], w: [140, 198], p: [88, 168], k: [60, 183], f: [30, 195] };
const QUAD = { s: [140, 160], e: [140, 180], w: [140, 198], p: [88, 160], k: [88, 198], f: [55, 198] };

export const EXERCISES = [
  // ---- Beine & Po ----
  { id: 'squat', name: 'Kniebeuge', muscle: 'Beine · Po', cat: 'Beine & Po', load: 'barbell',
    a: P({ e: [84, 70], w: [96, 56] }),
    b: { s: [112, 105], e: [96, 120], w: [109, 106], p: [88, 155], k: [128, 168], f: [100, 200] },
    tips: ['Füße schulterbreit, Zehen leicht nach außen', 'Hüfte nach hinten unten, Knie folgen den Zehen', 'Rücken gerade, Fersen bleiben am Boden'] },
  { id: 'goblet', name: 'Goblet Squat', muscle: 'Beine · Po', cat: 'Beine & Po', load: 'goblet',
    a: P({ e: [104, 84], w: [112, 64, 4] }),
    b: { s: [110, 100], e: [118, 124], w: [126, 104, 4], p: [86, 155], k: [128, 168, 16], f: [100, 200, 16] },
    tips: ['Kettlebell oder Kurzhantel vor der Brust', 'Ellbogen zwischen die Knie schieben', 'Tief gehen, Brust bleibt oben'] },
  { id: 'deadlift', name: 'Kreuzheben', muscle: 'Rücken · Po · Beine', cat: 'Beine & Po', load: 'barbell',
    a: P({}),
    b: { s: [118, 110], e: [118, 148], w: [118, 180], p: [72, 145], k: [112, 160], f: [100, 200] },
    tips: ['Stange nah am Schienbein starten', 'Rücken neutral, Brust raus', 'Aus den Beinen drücken, Hüfte nach vorn schieben'] },
  { id: 'rdl', name: 'Rumänisches Kreuzheben', muscle: 'Beinbeuger · Po', cat: 'Beine & Po', load: 'barbell',
    a: P({}),
    b: { s: [125, 112], e: [125, 140], w: [125, 166], p: [80, 118], k: [104, 158], f: [100, 200] },
    tips: ['Knie nur leicht gebeugt', 'Hüfte weit nach hinten schieben', 'Dehnung hinten im Oberschenkel spüren'] },
  { id: 'lunge', name: 'Ausfallschritt', muscle: 'Beine · Po', cat: 'Beine & Po', load: 'dumbbell',
    a: { s: [100, 55], e: [100, 82], w: [100, 108], p: [100, 110], kR: [112, 155], fR: [120, 200], kL: [90, 155], fL: [76, 200] },
    b: { s: [100, 93], e: [100, 120], w: [100, 146], p: [100, 148], kR: [134, 152], fR: [134, 200], kL: [92, 190], fL: [60, 198] },
    tips: ['Großer Schritt, Oberkörper aufrecht', 'Hinteres Knie fast bis zum Boden', 'Vorderes Knie über dem Fuß, nicht nach innen'] },
  { id: 'split', name: 'Bulgarian Split Squat', muscle: 'Beine · Po', cat: 'Beine & Po', load: 'dumbbell', box: [[18, 52, 160, 200]],
    a: { s: [100, 60], e: [102, 87], w: [104, 113], p: [100, 115], kR: [108, 158], fR: [115, 200], kL: [80, 148], fL: [48, 160] },
    b: { s: [98, 92], e: [100, 118], w: [102, 144], p: [96, 146], kR: [128, 160], fR: [120, 200], kL: [80, 186], fL: [48, 160] },
    tips: ['Hinterer Fuß auf der Bank', 'Senkrecht nach unten gehen', 'Gewicht auf der vorderen Ferse'] },
  { id: 'hipthrust', name: 'Hip Thrust', muscle: 'Po · Beinbeuger', cat: 'Beine & Po', load: 'barbell', box: [[2, 46, 150, 200]],
    a: { s: [42, 150], e: [62, 168], w: [84, 176], p: [86, 184], k: [126, 160], f: [140, 200] },
    b: { s: [42, 150], e: [62, 142], w: [88, 144], p: [90, 150], k: [130, 150], f: [140, 200] },
    tips: ['Schultern an der Bank, Kinn zur Brust', 'Aus den Fersen die Hüfte hochdrücken', 'Oben Po fest anspannen, kein Hohlkreuz'] },
  { id: 'bridge', name: 'Glute Bridge', muscle: 'Po', cat: 'Beine & Po',
    a: { s: [42, 193], e: [60, 197], w: [80, 197], p: [86, 194], k: [126, 170], f: [140, 200] },
    b: { s: [42, 193], e: [60, 197], w: [80, 197], p: [90, 160], k: [128, 158], f: [140, 200] },
    tips: ['Füße hüftbreit, nah am Po', 'Hüfte hochschieben bis zur Linie Knie–Schulter', 'Oben 2 Sekunden halten'] },
  { id: 'kickback', name: 'Donkey Kick', muscle: 'Po', cat: 'Beine & Po',
    a: { ...QUAD, kL: [88, 196], fL: [58, 196] },
    b: { ...QUAD, kL: [70, 124], fL: [44, 98] },
    tips: ['Vierfüßlerstand, Rücken gerade', 'Ferse Richtung Decke drücken', 'Hüfte bleibt gerade, kein Hohlkreuz'] },
  { id: 'abduction', yaw: 1.15, name: 'Hip Abduction', muscle: 'Po · äußere Hüfte', cat: 'Beine & Po', box: [[72, 126, 152, 200], [60, 72, 92, 152]],
    a: { s: [76, 98], e: [94, 122, 22], w: [112, 140, 22], p: [96, 146], k: [140, 146, 10], f: [142, 192, 11] },
    b: { s: [76, 98], e: [94, 122, 22], w: [112, 140, 22], p: [96, 146], k: [136, 146, 46], f: [138, 192, 42] },
    tips: ['Rücken an die Lehne, Griffe festhalten', 'Knie kontrolliert nach außen drücken', 'Langsam zurück, Gewicht nicht aufschlagen lassen'] },
  { id: 'adduction', yaw: 1.15, name: 'Hip Adduction', muscle: 'Innenschenkel', cat: 'Beine & Po', box: [[72, 126, 152, 200], [60, 72, 92, 152]],
    a: { s: [76, 98], e: [94, 122, 22], w: [112, 140, 22], p: [96, 146], k: [136, 146, 46], f: [138, 192, 42] },
    b: { s: [76, 98], e: [94, 122, 22], w: [112, 140, 22], p: [96, 146], k: [140, 146, 10], f: [142, 192, 11] },
    tips: ['Aufrecht sitzen, Rücken an der Lehne', 'Beine kraftvoll zusammendrücken', 'Langsam öffnen, Spannung halten'] },
  { id: 'calf', name: 'Wadenheben', muscle: 'Waden', cat: 'Beine & Po', load: 'dumbbell',
    a: P({}),
    b: { s: [100, 43], e: [104, 70], w: [106, 96], p: [100, 98], k: [100, 143], f: [104, 192] },
    tips: ['Ganz hoch auf die Fußballen', 'Oben kurz halten', 'Langsam ablassen'] },

  // ---- Oberkörper ----
  { id: 'bench', name: 'Bankdrücken', muscle: 'Brust · Trizeps', cat: 'Oberkörper', load: 'barbell', box: [[36, 154, 156, 165], [56, 64, 165, 200], [126, 134, 165, 200]],
    a: { s: [125, 150], e: [125, 122], w: [125, 92], p: [70, 150], k: [32, 140], f: [26, 182] },
    b: { s: [125, 150], e: [104, 164, 32], w: [124, 140, 26], p: [70, 150], k: [32, 140], f: [26, 182] },
    tips: ['Schulterblätter zusammen und nach unten', 'Stange kontrolliert zur unteren Brust', 'Füße fest am Boden, Po bleibt auf der Bank'] },
  { id: 'pushup', name: 'Liegestütz', muscle: 'Brust · Arme · Core', cat: 'Oberkörper',
    a: { ...PUSH, w: [140, 198, 28], e: [140, 175, 26] },
    b: { s: [140, 180], e: [124, 172, 40], w: [140, 198, 28], p: [86, 188], k: [58, 193], f: [30, 197] },
    tips: ['Körper bildet eine Linie vom Kopf bis zu den Füßen', 'Hände etwas breiter als die Schultern', 'Leichter: auf den Knien'] },
  { id: 'ohp', name: 'Schulterdrücken', muscle: 'Schultern · Trizeps', cat: 'Oberkörper', load: 'dumbbell',
    a: P({ e: [96, 78, 32], w: [100, 52, 30] }),
    b: P({ e: [100, 28, 26], w: [100, 0, 22] }),
    tips: ['Bauch und Po anspannen, kein Hohlkreuz', 'Gewicht gerade über den Kopf drücken', 'Oben nicht ganz durchstrecken, langsam ablassen'] },
  { id: 'lateral', name: 'Seitheben', muscle: 'Schultern', cat: 'Oberkörper', load: 'dumbbell',
    a: P({ e: [102, 82, 24], w: [104, 108, 26] }),
    b: P({ e: [102, 58, 44], w: [104, 60, 70] }),
    tips: ['Arme leicht gebeugt', 'Nur bis Schulterhöhe heben', 'Schultern unten lassen, nicht hochziehen'] },
  { id: 'row', name: 'Rudern', muscle: 'Rücken · Bizeps', cat: 'Oberkörper', load: 'dumbbell',
    a: { s: [125, 105], e: [125, 132], w: [125, 162], p: [75, 140], k: [110, 160], f: [100, 200] },
    b: { s: [125, 105], e: [100, 100, 26], w: [108, 128, 22], p: [75, 140], k: [110, 160], f: [100, 200] },
    tips: ['Oberkörper vorgebeugt, Rücken gerade', 'Ellbogen nah am Körper nach hinten ziehen', 'Oben Schulterblätter zusammendrücken'] },
  { id: 'pullup', name: 'Klimmzug', muscle: 'Rücken · Bizeps', cat: 'Oberkörper', load: 'pullbar',
    a: { s: [100, 26], e: [100, 10, 28], w: [100, -6, 32], p: [100, 82], k: [104, 126], f: [100, 168] },
    b: { s: [100, 8], e: [100, 22, 42], w: [100, -6, 32], p: [100, 64], k: [104, 108], f: [100, 150] },
    tips: ['Hände etwas breiter als schulterbreit', 'Brust zur Stange ziehen', 'Leichter: mit Widerstandsband'] },
  { id: 'dips', name: 'Trizeps-Dips', muscle: 'Trizeps · Brust', cat: 'Oberkörper', box: [[18, 54, 150, 200]],
    a: { s: [56, 95], e: [54, 122], w: [50, 150], p: [64, 148], k: [108, 156], f: [150, 200] },
    b: { s: [62, 122], e: [36, 128], w: [50, 150], p: [68, 175], k: [110, 168], f: [150, 200] },
    tips: ['Hände schulterbreit an der Bankkante', 'Ellbogen zeigen nach hinten', 'Nur bis ca. 90° beugen'] },
  { id: 'curl', name: 'Bizeps-Curl', muscle: 'Bizeps', cat: 'Oberkörper', load: 'dumbbell',
    a: P({ e: [106, 82], w: [110, 110] }),
    b: P({ e: [106, 82], w: [124, 58] }),
    tips: ['Ellbogen bleiben seitlich am Körper', 'Nicht mit Schwung arbeiten', 'Langsam ablassen – 2 bis 3 Sekunden'] },

  // ---- Core & Cardio ----
  { id: 'plank', name: 'Unterarmstütz', muscle: 'Core', cat: 'Core & Cardio', time: true,
    a: { s: [145, 162], e: [145, 195], w: [172, 195], p: [90, 176], k: [60, 186], f: [30, 196] },
    b: { s: [145, 161], e: [145, 195], w: [172, 195], p: [90, 171], k: [60, 185], f: [30, 196] },
    tips: ['Ellbogen unter den Schultern', 'Bauch und Po anspannen, Hüfte nicht hängen lassen', 'Ruhig weiteratmen'] },
  { id: 'crunch', name: 'Crunch', muscle: 'Bauch', cat: 'Core & Cardio',
    a: { s: [56, 192], e: [44, 178, 30], w: [36, 186, 10], p: [105, 194], k: [130, 165], f: [150, 198] },
    b: { s: [70, 170], e: [72, 150, 30], w: [56, 158, 10], p: [105, 194], k: [130, 165], f: [150, 198] },
    tips: ['Füße am Boden, Knie gebeugt', 'Schultern einrollen, nicht am Kopf ziehen', 'Unterer Rücken bleibt am Boden'] },
  { id: 'climber', name: 'Mountain Climber', muscle: 'Core · Cardio', cat: 'Core & Cardio',
    a: { ...PUSH, p: [88, 165], kL: [112, 180], fL: [96, 196], kR: [60, 182], fR: [30, 195] },
    b: { ...PUSH, p: [88, 165], kR: [112, 180], fR: [96, 196], kL: [60, 182], fL: [30, 195] },
    tips: ['Hohe Stützposition, Hände unter den Schultern', 'Knie abwechselnd zur Brust', 'Hüfte bleibt unten'] },
  { id: 'jack', name: 'Hampelmann', muscle: 'Ganzkörper · Cardio', cat: 'Core & Cardio',
    a: P({ e: [100, 82, 24], w: [100, 108, 26], k: [100, 155, 10], f: [100, 200, 11] }),
    b: { s: [100, 49], e: [100, 34, 40], w: [100, 8, 44], p: [100, 104], k: [100, 150, 24], f: [100, 194, 38] },
    tips: ['Locker auf den Fußballen springen', 'Arme über den Kopf, Beine auseinander', 'Gleichmäßiger Rhythmus'] }
];
export const CATS = [...new Set(EXERCISES.map(x => x.cat))];
export const byId = id => EXERCISES.find(x => x.id === id);

// ---------------- 3D-Renderer ----------------
const Z = { s: 17, e: 20, w: 20, p: 10, k: 10, f: 11 };
const JOINTS = ['s', 'e', 'w', 'p', 'k', 'f'];
const ease = t => (1 - Math.cos(t * Math.PI)) / 2;
const mix = (a, b, t) => a + (b - a) * t;
const NEAR = [205, 190, 255], FAR = [86, 60, 160];
const col = t => `rgb(${NEAR.map((n, i) => Math.round(mix(FAR[i], n, Math.max(0, Math.min(1, t))))).join(',')})`;

// Liefert Gelenk in Weltkoordinaten (X vor, Y hoch, Z seitlich) für Seite sg (+1 links, -1 rechts)
function joint(pose, j, sg) {
  const v = pose[j + (sg > 0 ? 'L' : 'R')] || pose[j];
  return [v[0] - 100, 200 - v[1], sg * (v[2] ?? Z[j])];
}
function poseAt(ex, t) {
  const out = {};
  for (const sg of [1, -1]) for (const j of JOINTS) {
    const A = joint(ex.a, j, sg), B = joint(ex.b, j, sg);
    out[j + sg] = A.map((x, i) => mix(x, B[i], t));
  }
  return out;
}

let figId = 0;
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Farbverlauf (fern → nah) aus einer Grundfarbe
function palette(hex) {
  const c = hexRgb(hex), near = c.map(x => Math.round(mix(x, 255, .3))), far = c.map(x => Math.round(x * .45));
  return { C: t => `rgb(${near.map((n, i) => Math.round(mix(far[i], n, Math.max(0, Math.min(1, t))))).join(',')})`,
    hi: `rgb(${c.map(x => Math.round(mix(x, 255, .55))).join(',')})`, lo: `rgb(${c.map(x => Math.round(x * .6)).join(',')})` };
}
export function figure(svg, ex, opt = {}) {
  svg.setAttribute('viewBox', opt.viewBox || '5 -25 190 230');
  const pal = ex.color ? palette(ex.color) : { C: col, hi: '#e4dcff', lo: '#6d4bc4' };
  const st = { svg, ex, yaw: opt.yaw ?? ex.yaw ?? 0.65, drag: null, t0: performance.now() - (opt.phase || 0), visible: true, user: 0, pal, gid: 'hg' + (++figId), spin: opt.spin ?? 0.004, period: opt.period || 1300 };
  svg.onpointerdown = e => { st.drag = { x: e.clientX, yaw: st.yaw }; svg.setPointerCapture?.(e.pointerId); e.stopPropagation(); };
  svg.onpointermove = e => { if (st.drag) { st.yaw = st.drag.yaw + (e.clientX - st.drag.x) / 60; st.user = performance.now(); } };
  svg.onpointerup = svg.onpointercancel = () => st.drag = null;
  svg.onclick = e => { if (st.user && performance.now() - st.user < 300) e.stopPropagation(); };
  svg.style.touchAction = 'pan-y';
  FIGS.add(st); io.observe(svg); start();
  return () => { FIGS.delete(st); io.unobserve(svg); };
}

const FIGS = new Set();
const io = new IntersectionObserver(es => es.forEach(e => FIGS.forEach(f => { if (f.svg === e.target) f.visible = e.isIntersecting; })));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let running = false;
function start() { if (running) return; running = true; requestAnimationFrame(tick); }
function tick(now) {
  if (!FIGS.size) { running = false; return; }
  FIGS.forEach(f => {
    if (!f.svg.isConnected) return FIGS.delete(f);
    if (!f.visible) return;
    const ph = reduce ? 0.5 : ((now - f.t0) / f.period) % 2;
    if (!f.drag && !reduce && now - f.user > 2500) f.yaw += f.spin;   // langsam drehen, wenn niemand zieht
    draw(f, ease(ph < 1 ? ph : 2 - ph));
  });
  requestAnimationFrame(tick);
}

function draw(st, t) {
  const { ex } = st, q = poseAt(ex, t), col = st.pal.C;
  const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), PT = 0.2, cp = Math.cos(PT), sp = Math.sin(PT), D = 650;
  const proj = ([X, Y, Zw]) => {
    const x = X * cy - Zw * sy, z = X * sy + Zw * cy;
    const yc = Y * cp - z * sp, depth = z * cp + Y * sp, f = D / (D - depth);
    return { x: 100 + x * f, y: 195 - yc * f, d: depth, f };
  };
  const items = [];
  const line = (A, B, w, c, extra = 0) => { const a = proj(A), b = proj(B); items.push({ d: (a.d + b.d) / 2 + extra, s: `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${c || col((a.d + b.d) / 2 / 40 + .5)}" stroke-width="${(w * (a.f + b.f) / 2).toFixed(1)}"/>` }); };
  const ball = (C, r, c, extra = 0) => { const a = proj(C); items.push({ d: a.d + extra, s: `<circle cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="${(r * a.f).toFixed(1)}" fill="${c || col(a.d / 40 + .5)}"/>` }); };
  const quad = (pts, c) => { const ps = pts.map(proj);  items.push({ d: ps.reduce((s, p) => s + p.d, 0) / ps.length - 40, s: `<polygon points="${ps.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')}" fill="${c}" stroke="none"/>` }); };

  // Boden-Schatten
  const sh = []; const cx = (q.f1[0] + q['f-1'][0] + q.p1[0]) / 3;
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const p = proj([cx + Math.cos(a) * 70, 0, Math.sin(a) * 45]); sh.push(p.x.toFixed(1) + ',' + p.y.toFixed(1)); }
  let out = `<polygon points="${sh.join(' ')}" fill="rgba(255,255,255,.05)" stroke="none"/>`;

  // Geräte: Kästen (Bank, Box)
  (ex.box || []).forEach(([x0, x1, y0, y1]) => {
    const X0 = x0 - 100, X1 = x1 - 100, Y0 = 200 - y1, Y1 = 200 - y0, Z0 = -26, Z1 = 26;
    const c = [[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0], [X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]];
    const bc = ex.boxColors || ['#2a2f3a', '#3a4150', '#1c2028', '#232731'];
    [[0, 1, 2, 3, bc[0]], [5, 4, 7, 6, bc[0]], [3, 2, 6, 7, bc[1]], [0, 1, 5, 4, bc[2]], [4, 0, 3, 7, bc[3]], [1, 5, 6, 2, bc[3]]]
      .forEach(([a, b, cc, d, color]) => quad([c[a], c[b], c[cc], c[d]], color));
  });

  // Körper
  const mid = (a, b) => a.map((x, i) => (x + b[i]) / 2);
  const sM = mid(q.s1, q['s-1']), pM = mid(q.p1, q['p-1']);
  const up = sM.map((x, i) => x - pM[i]), n = Math.hypot(...up) || 1;
  const neck = sM.map((x, i) => x + up[i] / n * 8), head = sM.map((x, i) => x + up[i] / n * 22);
  for (const sg of [1, -1]) {
    const j = k => q[k + sg];
    line(j('p'), j('k'), 10); line(j('k'), j('f'), 9); line(j('s'), j('e'), 8); line(j('e'), j('w'), 7);
    ball(j('w'), 4.5); ball(j('f'), 5);
  }
  line(q.s1, q['s-1'], 10); line(q.p1, q['p-1'], 11);
  line(sM, pM, 22, null, -1);
  line(sM, neck, 7);
  const hp = proj(head);
  items.push({ d: hp.d, s: `<circle cx="${hp.x.toFixed(1)}" cy="${hp.y.toFixed(1)}" r="${(12 * hp.f).toFixed(1)}" fill="url(#${st.gid})"/>` });

  // Zubehör (Figuren gestalten)
  const g = ex.gear || {};
  if (g.head || g.face || g.back || g.neck || g.medal) {
    const U = up.map(x => x / n), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const nz = v => { const m = Math.hypot(...v) || 1; return v.map(x => x / m); };
    const F = nz([1, 0, 0].map((x, i) => x - U[i] * U[0])), S = nz([U[1] * F[2] - U[2] * F[1], U[2] * F[0] - U[0] * F[2], U[0] * F[1] - U[1] * F[0]]);
    const at = (o, u = 0, f = 0, sd = 0) => o.map((x, i) => x + U[i] * u + F[i] * f + S[i] * sd);
    const ring = (c, r, w, colr, N = 16, extra = 0.5) => { for (let i = 0; i < N; i++) { const a0 = i / N * 2 * Math.PI, a1 = (i + 1) / N * 2 * Math.PI;
      line(at(c, 0, Math.cos(a0) * r, Math.sin(a0) * r), at(c, 0, Math.cos(a1) * r, Math.sin(a1) * r), w, colr, extra); } };
    const poly = (pts, colr, extra) => { const ps = pts.map(proj); items.push({ d: ps.reduce((a, p) => a + p.d, 0) / ps.length + extra, s: `<polygon points="${ps.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')}" fill="${colr}" stroke="none"/>` }); };
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join(''); };
    const L = [-0.5, 0.8, 0.6];
    // Kuppel (Kappe/Mütze): Breitengrade x Längengrade als schattierte Flächen
    const dome = (c, r, hgt, colr, extra = 1.5, stripes = false) => { const N = 14, M = 4;
      for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) {
        const t0 = i / M * Math.PI / 2, t1 = (i + 1) / M * Math.PI / 2, a0 = j / N * 2 * Math.PI, a1 = (j + 1) / N * 2 * Math.PI;
        const P = (t, a) => at(c, Math.sin(t) * hgt, Math.cos(a) * Math.cos(t) * r, Math.sin(a) * Math.cos(t) * r);
        const nm = (t, a) => { const v = at([0, 0, 0], Math.sin(t), Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t)); return v; };
        const nv = nm((t0 + t1) / 2, (a0 + a1) / 2), k = 0.62 + 0.45 * Math.max(0, dot(nv, L));
        const base = stripes && j % 2 ? shade(colr, 0.86) : colr;
        poly([P(t0, a0), P(t0, a1), P(t1, a1), P(t1, a0)], shade(base, k), extra);
      } };
    if (g.back === 'wings') {
      for (const sd of [1, -1]) { const b = at(sM.map((x, i) => x + (pM[i] - x) * 0.25), 0, -9, sd * 4);
        poly([b, at(b, 22, -10, sd * 34), at(b, 4, -12, sd * 44), at(b, -14, -10, sd * 30)], '#f5f3ff', -16);
        poly([b, at(b, 4, -12, sd * 44), at(b, -14, -10, sd * 30)], '#ddd6fe', -15.5); }
    }
    if (g.back === 'backpack') {
      const c0 = at(sM.map((x, i) => x + (pM[i] - x) * 0.4), 0, -12);
      const B = (u, f, sd) => at(c0, u, f, sd), w = 12, h = 16, d = 7;
      const v = [B(-h, 0, -w), B(-h, 0, w), B(h, 0, w), B(h, 0, -w), B(-h, -d, -w), B(-h, -d, w), B(h, -d, w), B(h, -d, -w)];
      [[4, 5, 6, 7, '#475569'], [0, 1, 5, 4, '#1e293b'], [3, 2, 6, 7, '#64748b'], [0, 3, 7, 4, '#334155'], [1, 2, 6, 5, '#334155']].forEach(([a, b2, c2, d2, cl]) => poly([v[a], v[b2], v[c2], v[d2]], cl, -12));
      line(at(q.s1, 0, -2), B(h, 0, w * .6), 3, '#a78bfa', -10); line(at(q['s-1'], 0, -2), B(h, 0, -w * .6), 3, '#a78bfa', -10);
    }
    if (g.back === 'cape') {
      const sL = q.s1, sR = q['s-1'], pL = q.p1, pR = q['p-1'];
      poly([at(sL, 0, -5), at(sR, 0, -5), at(pR, -26, -16, -6), at(pL, -26, -16, 6)], '#6d28d9', -14);
      line(at(sL, 0, -5), at(sR, 0, -5), 6, '#8b5cf6', -13);
    }
    if (g.medal) {
      const chest = at(sM.map((x, i) => x + (pM[i] - x) * 0.32), 0, 12);
      line(at(q.s1, 2, 4), chest, 2.5, '#ef4444', 2); line(at(q['s-1'], 2, 4), chest, 2.5, '#3b82f6', 2);
      const rose = g.medal === 'rose'; ball(chest, 6.5, rose ? '#f472b6' : '#fbbf24', 3); ball(at(chest, 1, 0.5), 3.2, rose ? '#fbcfe8' : '#fde68a', 3.2);
    }
    if (g.neck === 'chain') { ring(at(neck, -4, 1), 9, 2.2, '#fbbf24', 16, 1.2); ball(at(neck, -14, 9), 3.4, '#fde68a', 2.5); }
    if (g.neck === 'towel') { poly([at(q.s1, 2, -6, 2), at(q.s1, 2, 6, 2), at(q.s1, -22, 8, 4), at(q.s1, -22, -6, 4)], '#e2e8f0', 1.5); line(at(q.s1, 2, -6, 2), at(q.s1, 2, 6, 2), 4, '#f472b6', 1.6); }
    if (g.head === 'cap') {
      const c = at(head, 3);
      dome(c, 13.2, 13, '#7c3aed', 1.5, true);
      ball(at(c, 13.3), 2, '#c4b5fd', 2);
      // Schirm: flache, leicht gebogene Fläche nach vorne
      const inner = [], outer = []; for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k / 10 * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
        inner.push(at(c, 0, ca * 13, sa * 13)); outer.push(at(c, -1.5 * ca, ca * 24, sa * 14)); }
      poly([...inner, ...outer.reverse()], '#4c1d95', 2.2);
    } else if (g.head === 'beanie') {
      const c = at(head, 2); dome(c, 13.4, 16, '#ec4899', 1.5, true);
      ring(c, 13.6, 4.5, '#be185d', 18, 1.7); ball(at(c, 17.5), 4.6, '#fbcfe8', 2);
    } else if (g.head === 'phones') {
      for (let i = 0; i <= 8; i++) { const a0 = i / 8 * Math.PI, a1 = (i + 1) / 8 * Math.PI; if (i < 8) line(at(head, Math.sin(a0) * 15, -1, Math.cos(a0) * 14), at(head, Math.sin(a1) * 15, -1, Math.cos(a1) * 14), 3, '#111827', 1); }
      for (const sd of [1, -1]) { ball(at(head, 0, 0, sd * 13), 6, '#111827', 1.5); ball(at(head, 0, 0, sd * 14.5), 3.6, '#a78bfa', 1.7); }
    } else if (g.head === 'band') {
      ring(at(head, 4), 12.4, 3.6, '#f0abfc');
    } else if (g.head === 'crown') {
      const c = at(head, 10); ring(c, 9, 3.4, '#fbbf24', 12);
      for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI, b = at(c, 0, Math.cos(a) * 9, Math.sin(a) * 9); line(b, at(b, 8), 2.6, '#fbbf24', 0.6); ball(at(b, 8.5), 2, '#fde68a', 0.7); }
    }
    if (g.face === 'visor') {
      for (let i = 0; i < 8; i++) { const a0 = -0.9 + i / 8 * 1.8, a1 = -0.9 + (i + 1) / 8 * 1.8; line(at(head, 2, Math.cos(a0) * 12.4, Math.sin(a0) * 12.4), at(head, 2, Math.cos(a1) * 12.4, Math.sin(a1) * 12.4), 6, '#f472b6', 2); }
    }
    if (g.face === 'shades') {
      for (const sd of [5, -5]) ball(at(head, 2, 11, sd), 3.6, '#0f0d17', 2);
      line(at(head, 2, 11.5, 5), at(head, 2, 11.5, -5), 1.6, '#0f0d17', 2);
    }
  }

  // Gewichte
  const W1 = q.w1, W2 = q['w-1'], gray = '#9aa3b2', dark = '#5b6372';
  if (ex.load === 'barbell') {
    const c = mid(W1, W2), L = [c[0], c[1], 58], R = [c[0], c[1], -58];
    line(L, R, 3, gray);
    for (const z of [46, -46]) { const p = proj([c[0], c[1], z]); const rx = Math.max(3, 17 * p.f * Math.abs(cy)), ry = 17 * p.f;
      const px = Math.abs(sy) * 4; items.push({ d: p.d, s: `<ellipse cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" rx="${(rx + px).toFixed(1)}" ry="${ry.toFixed(1)}" fill="${dark}" stroke="${gray}" stroke-width="1.5"/>` }); }
  } else if (ex.load === 'dumbbell' || ex.load === 'goblet') {
    const hs = ex.load === 'goblet' ? [mid(W1, W2)] : [W1, W2];
    hs.forEach(h => { line([h[0], h[1], h[2] + 7], [h[0], h[1], h[2] - 7], 3, gray, 1); ball([h[0], h[1], h[2] + 8], 5, dark, 1); ball([h[0], h[1], h[2] - 8], 5, dark, 1); });
  } else if (ex.load === 'pullbar') {
    line([0, 206, 70], [0, 206, -70], 3, gray, -2);
  }

  items.sort((a, b) => a.d - b.d);
  st.svg.innerHTML = `<defs><radialGradient id="${st.gid}" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="${st.pal.hi}"/><stop offset="1" stop-color="${st.pal.lo}"/></radialGradient></defs>`
    + `<g stroke-linecap="round" stroke="none">${out}${items.map(i => i.s).join('')}</g>`;
}

// ---------------- Podest-Figuren ----------------
// Platz 1 jubelt, Platz 2 winkt, Platz 3 stemmt die Hände in die Hüften.
const up = (pose, h) => Object.fromEntries(Object.entries(pose).map(([k, v]) => [k, [v[0], v[1] - h, ...(v.length > 2 ? [v[2]] : [])]]));
const POSES = {
  1: { a: P({ e: [100, 30, 30], w: [100, 4, 40] }), b: { s: [100, 49], p: [100, 104], k: [100, 150], f: [100, 196], e: [100, 24, 32], w: [100, -2, 44] } },
  2: { a: P({ eL: [104, 82], wL: [106, 108], eR: [100, 34, 30], wR: [110, 10, 32] }), b: P({ eL: [104, 82], wL: [106, 108], eR: [100, 34, 30], wR: [90, 12, 34] }) },
  3: { a: P({ e: [86, 80, 32], w: [98, 104, 20] }), b: { s: [100, 56], p: [100, 110], k: [100, 155], f: [100, 200], e: [86, 81, 33], w: [98, 105, 20] } }
};
// Tanzen (wer gerade live im Gym ist): Arme abwechselnd hoch, Hüfte wippt, Knie federn
const DANCE = {
  a: { s: [96, 58], p: [104, 113], kL: [112, 156], kR: [98, 158], f: [100, 200], eL: [104, 34, 30], wL: [112, 8, 36], eR: [100, 84, 26], wR: [114, 100, 30] },
  b: { s: [104, 58], p: [96, 113], kL: [98, 158], kR: [112, 156], f: [100, 200], eL: [100, 84, 26], wL: [114, 100, 30], eR: [104, 34, 30], wR: [112, 8, 36] }
};
// Twerken: tief in die Hocke, Hände auf den Knien, Po wippt nach hinten oben
const TWERK = {
  a: { s: [122, 92], p: [88, 132], k: [114, 162, 24], f: [104, 200, 26], e: [128, 122, 22], w: [118, 156, 22] },
  b: { s: [124, 98], p: [80, 120], k: [112, 160, 24], f: [104, 200, 26], e: [128, 126, 22], w: [118, 156, 22] }
};
export const GEAR = {
  head: { cap: 'Cap', beanie: 'Mütze', band: 'Stirnband', phones: 'Kopfhörer', crown: 'Krone' },
  face: { shades: 'Sonnenbrille', visor: 'Sportbrille' },
  neck: { towel: 'Handtuch', chain: 'Goldkette' },
  back: { backpack: 'Rucksack', cape: 'Umhang', wings: 'Flügel' }
};
export const DANCES = { dance: 'Tanzen', twerk: 'Twerken' };
export const PODIUM_H = { 1: 46, 2: 30, 3: 18 };
export function avatar(svg, color, place, dancing = false, gear = null) {
  const h = PODIUM_H[place], ps = dancing === 'twerk' ? TWERK : dancing ? DANCE : POSES[place];
  const ex = { color, gear, a: up(ps.a, h), b: up(ps.b, h), box: [[66, 134, 200 - h, 200]], boxColors: ['#2b2540', '#3d3360', '#1d1930', '#241f38'] };
  return figure(svg, ex, { viewBox: '30 -62 140 267', yaw: 0.45 + place * 0.1, spin: dancing ? 0.012 : 0.003, phase: place * 400, period: dancing === 'twerk' ? 230 : dancing ? 420 : 1300 });
}

// ---------------- Bewegungen für den Jahresrückblick ----------------
const swapLR = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k, v]));
const RUN_A = { s: [108, 56], p: [100, 110], kL: [124, 138], fL: [116, 176], kR: [94, 158], fR: [70, 182], eL: [92, 82], wL: [100, 100], eR: [118, 76], wR: [128, 62] };
const PUNCH_A = { s: [104, 58], p: [98, 112], k: [104, 156, 14], fL: [118, 200, 14], fR: [84, 200, 14], eL: [124, 60, 16], wL: [150, 58, 10], eR: [110, 76, 18], wR: [120, 62, 10] };
const SWIM_A = { ...STAND, eL: [100, 32, 22], wL: [104, 6, 24], eR: [104, 86, 22], wR: [108, 112, 24] };
const MOVES = {
  run: { a: RUN_A, b: swapLR(RUN_A), period: 380 },
  punch: { a: PUNCH_A, b: swapLR(PUNCH_A), period: 300 },
  swim: { a: SWIM_A, b: swapLR(SWIM_A), period: 600 },
  tree: { a: { ...STAND, e: [100, 30, 12], w: [100, 6, 2], kR: [104, 142, 36], fR: [100, 158, 8] }, b: { ...STAND, e: [100, 28, 14], w: [100, 2, 2], kR: [104, 140, 38], fR: [100, 157, 8] }, period: 1800 },
  wave: { a: POSES[2].a, b: POSES[2].b, period: 700 },
  cheer: { a: POSES[1].a, b: POSES[1].b, period: 900 },
  dance: { a: DANCE.a, b: DANCE.b, period: 420 },
  twerk: { a: TWERK.a, b: TWERK.b, period: 230 }
};
export function actor(svg, color, move, gear = null, opt = {}) {
  const m = MOVES[move], x = m ? null : byId(move);
  const ex = m ? { color, gear, a: m.a, b: m.b } : { ...(x || byId('squat')), color, gear };
  return figure(svg, ex, { viewBox: '10 -40 180 250', spin: 0.006, ...opt, period: opt.period || m?.period || 1300 });
}
