// Übungen mit animierten Strichfiguren (Seitenansicht).
// Punkte: h Kopf, s Schulter, e Ellbogen, w Hand, p Hüfte, k Knie, f Fuß, k2/f2 hinteres Bein.
// Jede Übung hat zwei Posen; die Figur bewegt sich weich zwischen ihnen hin und her.
const STAND = { h: [100, 38], s: [100, 55], p: [100, 110], k: [100, 155], f: [100, 200] };
const P = (o) => ({ ...STAND, ...o });

export const EXERCISES = [
  { id: 'squat', name: 'Kniebeuge', muscle: 'Beine · Po', load: 'plate',
    a: P({ e: [86, 72], w: [98, 56] }),
    b: { h: [119, 89], s: [112, 105], e: [96, 120], w: [109, 106], p: [88, 155], k: [128, 168], f: [100, 200] },
    tips: ['Füße schulterbreit, Zehen leicht nach außen', 'Hüfte nach hinten unten, Knie folgen den Zehen', 'Rücken gerade, Fersen bleiben am Boden'] },
  { id: 'deadlift', name: 'Kreuzheben', muscle: 'Rücken · Po · Beine', load: 'plate',
    a: P({ e: [106, 82], w: [108, 108] }),
    b: { h: [132, 98], s: [118, 110], e: [118, 148], w: [118, 180], p: [72, 145], k: [112, 160], f: [100, 200] },
    tips: ['Stange nah am Schienbein starten', 'Rücken neutral, Brust raus', 'Aus den Beinen drücken, Hüfte nach vorn schieben'] },
  { id: 'bench', name: 'Bankdrücken', muscle: 'Brust · Trizeps', load: 'plate', bench: 'flat',
    a: { h: [142, 146], s: [125, 150], e: [125, 122], w: [125, 92], p: [70, 150], k: [32, 140], f: [26, 182] },
    b: { h: [142, 146], s: [125, 150], e: [104, 164], w: [124, 140], p: [70, 150], k: [32, 140], f: [26, 182] },
    tips: ['Schulterblätter zusammen und nach unten', 'Stange kontrolliert zur unteren Brust', 'Füße fest am Boden, Po bleibt auf der Bank'] },
  { id: 'ohp', name: 'Schulterdrücken', muscle: 'Schultern · Trizeps', load: 'dumbbell',
    a: P({ e: [82, 76], w: [96, 50] }),
    b: P({ e: [100, 28], w: [100, -2] }),
    tips: ['Bauch und Po anspannen, kein Hohlkreuz', 'Gewicht gerade über den Kopf drücken', 'Oben nicht ganz durchstrecken, langsam ablassen'] },
  { id: 'row', name: 'Rudern', muscle: 'Rücken · Bizeps', load: 'dumbbell',
    a: { h: [140, 95], s: [125, 105], e: [125, 132], w: [125, 162], p: [75, 140], k: [110, 160], f: [100, 200] },
    b: { h: [140, 95], s: [125, 105], e: [100, 100], w: [108, 128], p: [75, 140], k: [110, 160], f: [100, 200] },
    tips: ['Oberkörper vorgebeugt, Rücken gerade', 'Ellbogen nah am Körper nach hinten ziehen', 'Oben Schulterblatt kurz zusammendrücken'] },
  { id: 'lunge', name: 'Ausfallschritt', muscle: 'Beine · Po', load: 'dumbbell',
    a: { h: [100, 38], s: [100, 55], e: [100, 82], w: [100, 108], p: [100, 110], k: [112, 155], f: [120, 200], k2: [90, 155], f2: [76, 200] },
    b: { h: [100, 76], s: [100, 93], e: [100, 120], w: [100, 146], p: [100, 148], k: [134, 152], f: [134, 200], k2: [92, 190], f2: [60, 198] },
    tips: ['Großer Schritt, Oberkörper aufrecht', 'Hinteres Knie fast bis zum Boden', 'Vorderes Knie über dem Fuß, nicht nach innen'] },
  { id: 'hipthrust', name: 'Hip Thrust', muscle: 'Po · Beinbeuger', load: 'plate', bench: 'low',
    a: { h: [26, 140], s: [42, 150], e: [60, 168], w: [84, 176], p: [86, 184], k: [126, 160], f: [140, 200] },
    b: { h: [26, 140], s: [42, 150], e: [62, 142], w: [88, 144], p: [90, 150], k: [130, 150], f: [140, 200] },
    tips: ['Schultern an der Bank, Kinn zur Brust', 'Aus den Fersen die Hüfte hochdrücken', 'Oben Po fest anspannen, kein Hohlkreuz'] },
  { id: 'pushup', name: 'Liegestütz', muscle: 'Brust · Arme · Core',
    a: { h: [157, 143], s: [140, 150], e: [140, 175], w: [140, 198], p: [88, 170], k: [60, 183], f: [30, 195] },
    b: { h: [158, 174], s: [140, 180], e: [117, 171], w: [140, 198], p: [86, 188], k: [58, 193], f: [30, 197] },
    tips: ['Körper bildet eine Linie vom Kopf bis zu den Füßen', 'Hände etwas breiter als die Schultern', 'Leichter: auf den Knien'] },
  { id: 'curl', name: 'Bizeps-Curl', muscle: 'Bizeps', load: 'dumbbell',
    a: P({ e: [106, 82], w: [110, 110] }),
    b: P({ e: [106, 82], w: [124, 58] }),
    tips: ['Ellbogen bleiben seitlich am Körper', 'Nicht mit Schwung arbeiten', 'Langsam ablassen – 2 bis 3 Sekunden'] },
  { id: 'plank', name: 'Unterarmstütz', muscle: 'Core', time: true,
    a: { h: [162, 155], s: [145, 162], e: [145, 195], w: [172, 195], p: [90, 176], k: [60, 186], f: [30, 196] },
    b: { h: [162, 154], s: [145, 161], e: [145, 195], w: [172, 195], p: [90, 172], k: [60, 185], f: [30, 196] },
    tips: ['Ellbogen unter den Schultern', 'Bauch und Po anspannen, Hüfte nicht hängen lassen', 'Ruhig weiteratmen'] }
];
export const byId = id => EXERCISES.find(x => x.id === id);

const BONES = [['s', 'p'], ['p', 'k'], ['k', 'f'], ['s', 'e'], ['e', 'w']];
const ease = t => (1 - Math.cos(t * Math.PI)) / 2;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Zeichnet die Figur in ein <svg>-Element und animiert sie.
export function figure(svg, ex) {
  svg.setAttribute('viewBox', '0 -20 200 230');
  const bench = ex.bench === 'flat' ? '<rect x="36" y="156" width="118" height="9" rx="3" class="eq"/><rect x="58" y="165" width="6" height="35" class="eq"/><rect x="128" y="165" width="6" height="35" class="eq"/>'
    : ex.bench === 'low' ? '<rect x="4" y="152" width="44" height="48" rx="4" class="eq"/>' : '';
  svg.innerHTML = `<line x1="0" y1="201" x2="200" y2="201" class="gr"/>${bench}<g class="back"></g><g class="fig"></g><g class="ld"></g>`;
  const back = svg.querySelector('.back'), fig = svg.querySelector('.fig'), ld = svg.querySelector('.ld');
  const draw = t => {
    const q = {}; for (const k in ex.a) q[k] = lerp(ex.a[k], ex.b[k] || ex.a[k], ease(t));
    const L = (a, b) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
    back.innerHTML = q.k2 ? L(q.p, q.k2) + L(q.k2, q.f2) : '';
    const hx = q.h[0] - q.s[0], hy = q.h[1] - q.s[1], n = Math.hypot(hx, hy) || 1;
    fig.innerHTML = BONES.map(([a, b]) => L(q[a], q[b])).join('') + `<circle cx="${q.s[0] + hx / n * 22}" cy="${q.s[1] + hy / n * 22}" r="11"/>`;
    ld.innerHTML = ex.load === 'plate' ? `<circle cx="${q.w[0]}" cy="${q.w[1]}" r="15"/><circle cx="${q.w[0]}" cy="${q.w[1]}" r="3" class="hub"/>`
      : ex.load === 'dumbbell' ? `<rect x="${q.w[0] - 9}" y="${q.w[1] - 5}" width="18" height="10" rx="3"/>` : '';
  };
  let raf, t0 = performance.now();
  const loop = now => { const ph = ((now - t0) / 1300) % 2; draw(ph < 1 ? ph : 2 - ph); raf = requestAnimationFrame(loop); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) draw(0.5); else raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
