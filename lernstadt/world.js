// Lernstadt – 3D-Welt (schwebende Low-Poly-Insel mit Gebäuden und Spazier-Figur)
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const SIZE = 8, HALF = SIZE / 2, TOP = 0;
const C = {
  grass: 0x8fcf6b, grass2: 0x7cbf5c, dirt: 0xc99a62, dirt2: 0xa87a4a, rock: 0xb9b2a6,
  wood: 0x9b6b43, leaf: 0x6fbf5a, leaf2: 0x8fd46a, cream: 0xfff1dc, coral: 0xf08a7a,
  sky: 0x8fd3f0, pink: 0xf6a6c1, yellow: 0xffd66b, mint: 0x9fe0c8, blue: 0x7fa8e8,
  purple: 0xb59be0, white: 0xffffff, stone: 0xd9d3ca, path: 0xe8d6b0, red: 0xe86f6f,
};
const mats = {};
const M = (c) => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .85 }));

// ---------- Renderer / Szene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, .1, 200);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a6e0, 1.6));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
sun.position.set(6, 12, 5); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(sun);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 6; controls.maxDistance = 45;
controls.maxPolarAngle = Math.PI * .47;

const root = new THREE.Group(); scene.add(root);         // alles, was schwebt
const cityG = new THREE.Group(); root.add(cityG);
const gridG = new THREE.Group(); root.add(gridG);
const baseG = new THREE.Group(); root.add(baseG);       // Insel-Körper der aktiven Insel
const ghostG = new THREE.Group(); scene.add(ghostG);     // die anderen Inseln drumherum

// ---------- Insel ----------
function jitter(geo, amt, keepTop) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (keepTop && p.getY(i) > keepTop) continue;
    p.setXYZ(i, p.getX(i) + (Math.random() - .5) * amt, p.getY(i) + (Math.random() - .5) * amt * .6, p.getZ(i) + (Math.random() - .5) * amt);
  }
  geo.computeVertexNormals(); return geo;
}
// Themen der Inseln: Wiese, Blüten, Strand, Schnee
const THEMES = [
  { top: 0x8fcf6b, deco: [C.rock, C.yellow] },
  { top: 0xa9dc84, deco: [C.pink, C.white] },
  { top: 0xf0d9a0, deco: [C.sky, 0xf7c59f] },
  { top: 0xeef3fb, deco: [0xcfe3f5, C.white] },
];
function makeBase(g, theme = 0) {
  const T = THEMES[theme] || THEMES[0];
  const top = new THREE.Mesh(new THREE.CylinderGeometry(HALF * 1.32, HALF * 1.25, .5, 12), M(T.top));
  top.position.y = TOP - .25; top.receiveShadow = true; g.add(top);
  const lip = new THREE.Mesh(jitter(new THREE.CylinderGeometry(HALF * 1.28, HALF * 1.05, .7, 12, 1), .25), M(C.dirt));
  lip.position.y = TOP - .8; g.add(lip);
  const under = new THREE.Mesh(jitter(new THREE.ConeGeometry(HALF * 1.05, 4.2, 10, 3), .5, 1.9), M(C.dirt2));
  under.rotation.x = Math.PI; under.position.y = TOP - 3.2; g.add(under);
  for (let i = 0; i < 7; i++) { // kleine Felsen am Rand
    const a = i / 7 * Math.PI * 2 + .3, r = HALF * 1.18;
    const rock = new THREE.Mesh(jitter(new THREE.DodecahedronGeometry(.25 + Math.random() * .2), .08), M(T.deco[i % 2]));
    rock.position.set(Math.cos(a) * r, TOP + .05, Math.sin(a) * r); rock.castShadow = true; g.add(rock);
  }
  return g;
}
// Gitter-Felder (nur im Baumodus sichtbar)
for (let i = 0; i < SIZE * SIZE; i++) {
  const t = new THREE.Mesh(new THREE.PlaneGeometry(.94, .94), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .14 }));
  t.rotation.x = -Math.PI / 2; const [x, z] = cell(i); t.position.set(x, TOP + .012, z); t.userData.i = i; gridG.add(t);
}
function cell(i) { return [(i % SIZE) - HALF + .5, Math.floor(i / SIZE) - HALF + .5]; }

// Wolken
const clouds = [];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.6 + Math.random() * .5, 0), M(C.white)); s.position.set(k * .7 - 1, Math.random() * .3, Math.random() * .4); g.add(s); }
  g.position.set((Math.random() - .5) * 30, 2 + Math.random() * 4, -8 - Math.random() * 10); g.userData.v = .15 + Math.random() * .25;
  scene.add(g); clouds.push(g);
}

// ---------- Modelle ----------
const box = (w, h, d, c, y = h / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.y = y; return m; };
const cyl = (rt, rb, h, c, seg = 8, y = h / 2) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c)); m.position.y = y; return m; };
const roof = (r, h, c, y, seg = 4) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(c)); m.position.y = y; if (seg === 4) m.rotation.y = Math.PI / 4; return m; };
const ball = (r, c, x, y, z, d = 0) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), M(c)); m.position.set(x, y, z); return m; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const flip = (o) => { o.rotation.x = Math.PI; return o; };
const grp = (...a) => { const g = new THREE.Group(); a.forEach(o => g.add(o)); return g; };
function shop(wall, roofC, awning, h = .6) {
  const g = grp(box(.78, h, .7, wall), roof(.62, .38, roofC, h + .19), box(.05, .28, .02, C.wood, .14));
  g.children[2].position.z = .36; g.children[2].scale.x = 4; // Tür
  const aw = box(.8, .06, .25, awning, h * .72); aw.position.z = .44; aw.rotation.x = .35; g.add(aw);
  const win = box(.5, .18, .02, C.sky, h * .45); win.position.z = .36; g.add(win);
  return g;
}
const MODELS = {
  tree: () => grp(cyl(.07, .1, .4, C.wood, 6), ball(.32, C.leaf, 0, .58, 0), ball(.2, C.leaf2, .12, .8, .05)),
  flower: () => { const g = new THREE.Group(); [[C.pink, -.2, -.15], [C.yellow, .18, -.1], [C.coral, 0, .2], [C.white, -.15, .2], [C.purple, .22, .2]].forEach(([c, x, z]) => { g.add(at(cyl(.015, .015, .18, C.leaf, 4), x, .09, z)); g.add(ball(.07, c, x, .2, z)); }); return g; },
  road: () => box(.98, .04, .98, C.path, .02),
  water: () => grp(box(.98, .03, .98, C.sky, .01), ball(.05, C.white, .2, .05, -.1)),
  house: () => grp(box(.6, .45, .55, C.cream), roof(.52, .35, C.coral, .62), at(box(.12, .2, .02, C.wood, .1), 0, .1, .28)),
  bench: () => grp(box(.6, .05, .2, C.wood, .2), at(box(.6, .18, .04, C.wood, .32), 0, .32, -.09), at(box(.04, .2, .18, C.dirt2, .1), -.25, .1, 0), at(box(.04, .2, .18, C.dirt2, .1), .25, .1, 0)),
  cafe: () => shop(C.cream, C.wood, C.coral),
  bakery: () => shop(0xffe7b8, C.coral, C.yellow),
  flowershop: () => grp(shop(C.white, C.pink, C.pink), ball(.08, C.yellow, -.25, .08, .5), ball(.08, C.red, .25, .08, .5)),
  icecream: () => grp(shop(0xdff6ee, C.mint, C.pink), flip(roof(.07, .18, 0xe2b57a, .8, 6)), ball(.09, C.pink, 0, .95, 0)),
  books: () => shop(0xdbe6ff, C.blue, C.purple, .75),
  fountain: () => grp(cyl(.42, .45, .16, C.stone, 10), cyl(.36, .36, .02, C.sky, 10, .16), cyl(.06, .06, .4, C.stone, 6), ball(.12, C.sky, 0, .45, 0), cyl(.16, .1, .05, C.stone, 8, .32)),
  cinema: () => grp(box(.82, .8, .72, C.purple), at(box(.7, .2, .05, C.yellow, .62), 0, .62, .38), at(box(.3, .3, .02, C.red, .15), 0, .15, .37)),
  school: () => grp(box(.9, .5, .6, 0xffe2d2), roof(.66, .3, C.red, .65), box(.2, .5, .2, 0xffe2d2, .75), roof(.17, .25, C.red, 1.12), ball(.05, C.yellow, 0, .85, .11)),
  castle: () => { const g = grp(box(.6, .6, .6, C.stone)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { const t = cyl(.13, .14, .9, C.stone, 8); t.position.set(x * .33, .45, z * .33); g.add(t); const r = roof(.17, .3, C.blue, 1.05, 8); r.position.x = x * .33; r.position.z = z * .33; g.add(r); }); g.add(at(box(.18, .26, .02, C.wood, .13), 0, .13, .31)); return g; },
  ferris: () => {
    const g = new THREE.Group(), wheel = new THREE.Group();
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.42, .025, 6, 16), M(C.white)));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const s = box(.02, .84, .02, C.white, 0); s.rotation.z = a; wheel.add(s); wheel.add(ball(.07, [C.pink, C.yellow, C.mint, C.blue][k % 4], Math.cos(a) * .42, Math.sin(a) * .42, 0)); }
    wheel.position.y = .55; wheel.userData.spin = true; g.add(wheel);
    [-1, 1].forEach(x => { const l = box(.04, .6, .04, C.white, .28); l.position.x = x * .18; l.rotation.z = -x * .3; l.position.z = .05; g.add(l); });
    return g;
  },
  // ---------- Pflanzen ----------
  pine: () => grp(cyl(.06, .08, .25, C.wood, 6), roof(.34, .42, 0x4f9a5a, .42, 7), roof(.27, .36, 0x5fae66, .66, 7), roof(.18, .3, 0x72c178, .88, 7)),
  cherry: () => grp(cyl(.07, .1, .45, C.wood, 6), ball(.33, C.pink, 0, .65, 0), ball(.22, 0xffc4d8, .16, .85, .05), ball(.18, 0xf2a0bd, -.16, .8, -.1)),
  apple: () => grp(cyl(.07, .1, .42, C.wood, 6), ball(.34, C.leaf, 0, .64, 0), ball(.055, C.red, .22, .6, .22), ball(.055, C.red, -.16, .76, .24), ball(.055, C.red, .26, .82, -.1)),
  palm: () => {
    const g = grp(at(cyl(.045, .07, .85, 0xb08a5a, 6), .04, .42, 0));
    for (let k = 0; k < 6; k++) { const p = new THREE.Group(); p.position.set(.06, .84, 0); p.rotation.y = k / 6 * Math.PI * 2;
      const l = box(.46, .025, .13, k % 2 ? C.leaf : C.leaf2, 0); l.position.x = .22; l.rotation.z = -.35; p.add(l); g.add(p); }
    g.add(ball(.05, 0x8a5a3a, .1, .78, .04), ball(.05, 0x8a5a3a, .02, .78, -.06));
    return g;
  },
  bush: () => grp(ball(.22, C.leaf, 0, .17, 0), ball(.18, C.leaf2, .2, .14, .08), ball(.16, 0x5fae55, -.19, .12, -.05)),
  berrybush: () => grp(ball(.24, 0x5fae55, 0, .19, 0), ball(.04, C.red, .16, .26, .14), ball(.04, C.purple, -.1, .3, .17), ball(.04, C.red, .02, .36, -.15), ball(.04, C.purple, .2, .14, -.08)),
  mushroom: () => { const cap = ball(.2, C.red, 0, .22, 0, 1); cap.scale.y = .6; return grp(cyl(.06, .08, .2, C.cream, 8), cap, ball(.035, C.white, .08, .3, .1), ball(.03, C.white, -.1, .28, .05), ball(.03, C.white, .02, .32, -.1)); },
  cactus: () => grp(box(.26, .14, .26, 0xd98b5f, .07), cyl(.09, .1, .5, 0x5fae66, 8, .38), at(cyl(.05, .05, .18, 0x5fae66, 6), .13, .42, 0), at(cyl(.05, .05, .14, 0x5fae66, 6), -.12, .5, 0), ball(.04, C.pink, 0, .65, 0)),
  sunflower: () => { const g = new THREE.Group(); [[-.18, .1, .55], [.15, -.12, .45], [.02, .18, .35]].forEach(([x, z, h]) => { g.add(at(cyl(.015, .015, h, C.leaf, 4), x, h / 2, z)); const f = cyl(.09, .09, .03, C.yellow, 10, 0); f.rotation.x = Math.PI / 2.4; f.position.set(x, h, z + .02); g.add(f); g.add(ball(.045, 0x7a4a2a, x, h, z + .04)); }); return g; },
  tulips: () => { const g = grp(box(.8, .06, .5, 0x8a5a3a, .03)); [C.red, C.yellow, C.pink, C.purple, C.coral, C.white].forEach((c, k) => { const x = (k % 3 - 1) * .24, z = (Math.floor(k / 3) - .5) * .22; g.add(at(cyl(.012, .012, .16, C.leaf, 4), x, .14, z)); const t = roof(.05, .1, c, .25, 6); t.rotation.x = Math.PI; t.position.set(x, .26, z); g.add(t); }); return g; },
  hedge: () => grp(box(.92, .32, .3, 0x5fae55, .16), ball(.06, C.pink, .3, .3, .14), ball(.06, C.white, -.2, .3, .14)),
  pumpkins: () => { const g = new THREE.Group(); [[0, 0, .17], [.22, .15, .12], [-.2, .12, .1]].forEach(([x, z, r]) => { const p = ball(r, 0xf09a3a, x, r * .7, z, 1); p.scale.y = .7; g.add(p); g.add(at(cyl(.015, .02, .06, C.leaf, 4), x, r * 1.4, z)); }); return g; },
  lilypond: () => { const g = grp(box(.98, .03, .98, C.sky, .01)); [[-.2, -.15], [.18, .1], [-.05, .25]].forEach(([x, z]) => g.add(at(cyl(.1, .1, .015, C.leaf, 10), x, .04, z))); g.add(ball(.05, C.pink, .18, .08, .1), ball(.04, C.white, -.2, .07, -.15)); return g; },
  willow: () => { const g = grp(cyl(.07, .1, .5, C.wood, 6)); const top = ball(.36, 0x9fd07a, 0, .68, 0, 1); top.scale.y = .8; g.add(top); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(at(box(.05, .35, .05, 0x8cc46a, 0), Math.cos(a) * .3, .45, Math.sin(a) * .3)); } return g; },
  snowpine: () => grp(cyl(.06, .08, .25, C.wood, 6), roof(.34, .42, 0x4f9a5a, .42, 7), roof(.3, .12, C.white, .58, 7), roof(.25, .36, 0x5fae66, .7, 7), roof(.19, .16, C.white, .86, 7)),
  // ---------- Häuser ----------
  cottage: () => grp(box(.6, .4, .55, 0xc89f72), roof(.5, .32, 0x8a5a3a, .56), at(box(.08, .25, .08, 0x9a8a80, 0), .16, .68, -.08), at(box(.12, .2, .02, 0x6a4a2a, 0), 0, .1, .28)),
  villa: () => grp(box(.8, .75, .6, 0xdbe6ff), roof(.64, .35, C.blue, .93), at(box(.16, .26, .02, C.wood, 0), 0, .13, .31), at(box(.16, .14, .02, C.sky, 0), -.22, .52, .31), at(box(.16, .14, .02, C.sky, 0), .22, .52, .31), at(box(.16, .14, .02, C.sky, 0), .22, .22, .31)),
  barn: () => grp(box(.8, .55, .6, 0xd65f5f), roof(.62, .4, 0x8a3a3a, .75), at(box(.3, .32, .02, C.white, 0), 0, .16, .31), at(box(.05, .32, .025, 0xd65f5f, 0), 0, .16, .32)),
  apartment: () => { const g = grp(box(.62, 1.25, .62, 0xffd9c4), box(.66, .06, .66, 0xe8b89e, 1.28)); for (let r = 0; r < 4; r++) for (let c = -1; c <= 1; c += 2) g.add(at(box(.14, .14, .02, C.sky, 0), c * .14, .25 + r * .27, .32)); return g; },
  treehouse: () => grp(cyl(.1, .14, .75, C.wood, 7), at(box(.5, .32, .45, 0xc89f72, 0), 0, .9, 0), roof(.42, .28, C.coral, 1.2), ball(.26, C.leaf, -.25, 1.05, -.15), ball(.2, C.leaf2, .25, .95, -.18), at(box(.04, .7, .04, 0x8a5a3a, 0), .22, .38, .2)),
  windmill: () => {
    const g = grp(cyl(.2, .3, .9, C.cream, 8), roof(.25, .3, C.coral, 1.05, 8), at(box(.1, .18, .02, C.wood, 0), 0, .09, .27));
    const bl = new THREE.Group(); bl.position.set(0, .78, .25); bl.userData.spin = true;
    for (let k = 0; k < 4; k++) { const b = box(.08, .5, .02, C.white, .25); const p = new THREE.Group(); p.rotation.z = k * Math.PI / 2; p.add(b); bl.add(p); }
    bl.add(ball(.05, C.wood, 0, 0, .02)); g.add(bl); return g;
  },
  lighthouse: () => grp(cyl(.2, .28, .4, C.white, 10), cyl(.18, .2, .3, C.red, 10, .55), cyl(.16, .18, .3, C.white, 10, .85), cyl(.14, .14, .14, C.yellow, 8, 1.07), roof(.18, .2, C.red, 1.24, 10)),
  igloo: () => { const d = new THREE.Mesh(new THREE.SphereGeometry(.38, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf4f8ff)); const e = cyl(.13, .13, .25, 0xf4f8ff, 8, 0); e.rotation.x = Math.PI / 2; e.position.set(0, .1, .36); const hole = cyl(.08, .08, .02, 0x6a7a9a, 8, 0); hole.rotation.x = Math.PI / 2; hole.position.set(0, .1, .49); return grp(d, e, hole); },
  tent: () => grp(roof(.42, .5, C.yellow, .25, 4), at(roof(.15, .3, 0xd9a83a, 0, 3), 0, .15, .2)),
  // ---------- Läden ----------
  pizza: () => grp(shop(C.cream, C.red, C.leaf), at(cyl(.08, .08, .02, 0xf0b060, 10, 0), 0, .85, .2)),
  toys: () => grp(shop(0xfff3b0, C.purple, C.blue), ball(.07, C.red, -.28, .07, .5), ball(.06, C.blue, .28, .06, .5)),
  teahouse: () => grp(box(.7, .45, .6, 0xf6efe0), roof(.6, .2, 0x4f9a5a, .55, 4), roof(.42, .2, 0x4f9a5a, .72, 4), at(box(.2, .26, .02, C.wood, 0), 0, .13, .31)),
  greenhouse: () => { const glass = new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: .55, flatShading: true }); const b = new THREE.Mesh(new THREE.BoxGeometry(.8, .45, .6), glass); b.position.y = .225; const r = new THREE.Mesh(new THREE.ConeGeometry(.56, .25, 4), glass); r.position.y = .57; r.rotation.y = Math.PI / 4; return grp(b, r, ball(.1, C.leaf, -.2, .12, 0), ball(.12, C.leaf2, .15, .14, .05), ball(.05, C.pink, .15, .26, .1)); },
  market: () => { const g = grp(box(.8, .3, .45, C.wood), at(box(.05, .45, .05, C.wood, 0), -.37, .52, -.2), at(box(.05, .45, .05, C.wood, 0), .37, .52, -.2)); const a = box(.9, .04, .55, C.coral, .78); a.rotation.x = -.2; g.add(a); [C.red, C.yellow, 0xf09a3a, C.leaf].forEach((c, k) => g.add(ball(.06, c, -.27 + k * .18, .34, .1))); return g; },
  // ---------- Deko ----------
  lantern: () => { const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(.08, 1), new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xffc94a, emissiveIntensity: .8 })); lamp.position.y = .62; return grp(cyl(.025, .035, .6, 0x4a4a5a, 6), lamp, roof(.09, .08, 0x4a4a5a, .72, 6)); },
  fence: () => { const g = grp(at(box(.9, .04, .03, C.white, 0), 0, .2, 0), at(box(.9, .04, .03, C.white, 0), 0, .1, 0)); for (let k = 0; k < 5; k++) g.add(at(box(.05, .3, .04, C.white, 0), -.4 + k * .2, .15, 0)); return g; },
  campfire: () => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const l = cyl(.035, .035, .4, C.wood, 6, 0); l.rotation.z = Math.PI / 2; l.rotation.y = k * Math.PI / 3; l.position.y = .04; g.add(l); } const f = new THREE.Mesh(new THREE.ConeGeometry(.1, .25, 6), new THREE.MeshStandardMaterial({ color: 0xff9a3a, emissive: 0xff6a00, emissiveIntensity: .7, flatShading: true })); f.position.y = .17; g.add(f); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.add(ball(.05, C.rock, Math.cos(a) * .25, .03, Math.sin(a) * .25)); } return g; },
  umbrella: () => { const top = roof(.4, .15, C.red, .55, 8); return grp(cyl(.02, .02, .55, C.white, 6), top, at(box(.4, .03, .22, C.blue, 0), .15, .02, .2)); },
  snowman: () => grp(ball(.2, C.white, 0, .18, 0, 1), ball(.15, C.white, 0, .45, 0, 1), ball(.11, C.white, 0, .65, 0, 1), at(roof(.025, .12, 0xf09a3a, 0, 6), 0, .66, .14), cyl(.1, .1, .12, 0x333344, 8, .8), ball(.02, 0x333344, -.04, .69, .1), ball(.02, 0x333344, .04, .69, .1)),
  picnic: () => grp(box(.7, .02, .55, C.red, .01), at(box(.12, .02, .55, C.white, 0), -.12, .02, 0), at(box(.12, .02, .55, C.white, 0), .2, .02, 0), at(box(.2, .12, .15, 0xc89f72, 0), .1, .08, .05), ball(.05, C.red, -.18, .05, .12)),
  swing: () => { const g = grp(at(box(.05, .6, .05, C.wood, 0), -.3, .3, 0), at(box(.05, .6, .05, C.wood, 0), .3, .3, 0), at(box(.7, .05, .05, C.wood, 0), 0, .6, 0), at(box(.25, .03, .12, C.coral, 0), 0, .18, 0)); [-.1, .1].forEach(x => g.add(at(box(.01, .42, .01, 0x888888, 0), x, .39, 0))); return g; },
  mailbox: () => grp(cyl(.025, .025, .35, C.wood, 6), at(box(.14, .12, .22, C.blue, 0), 0, .4, 0), at(box(.02, .08, .04, C.red, 0), .08, .45, -.06)),
  statue: () => grp(box(.3, .25, .3, C.stone, .125), ball(.11, 0xd9d3ca, 0, .55, 0, 1), cyl(.1, .13, .25, 0xd9d3ca, 8, .37)),
  well: () => grp(cyl(.22, .24, .25, C.stone, 10), cyl(.18, .18, .02, C.sky, 10, .25), at(box(.04, .45, .04, C.wood, 0), -.2, .45, 0), at(box(.04, .45, .04, C.wood, 0), .2, .45, 0), roof(.3, .2, C.coral, .76)),
  // ---------- Besonderes ----------
  hotair: () => { const g = new THREE.Group(); const bal = ball(.3, C.coral, 0, .9, 0, 1); bal.scale.y = 1.15; g.add(bal, at(box(.18, .14, .18, C.wood, 0), 0, .45, 0)); [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(([x, z]) => g.add(at(box(.01, .28, .01, 0x666666, 0), x * .07, .6, z * .07))); g.userData.float = true; return g; },
  rainbow: () => { const g = new THREE.Group(); [C.red, 0xf09a3a, C.yellow, C.leaf, C.blue, C.purple].forEach((c, k) => { const t = new THREE.Mesh(new THREE.TorusGeometry(.42 - k * .045, .022, 4, 16, Math.PI), M(c)); t.position.y = .02; g.add(t); }); g.add(ball(.1, C.white, -.4, .05, 0), ball(.1, C.white, .4, .05, 0)); return g; },
  dragon: () => grp(ball(.18, 0x8fd46a, 0, .2, 0, 1), ball(.12, 0x8fd46a, 0, .42, .12, 1), at(roof(.04, .1, C.yellow, 0, 5), -.05, .55, .12), at(roof(.04, .1, C.yellow, 0, 5), .05, .55, .12), ball(.025, 0x333344, -.05, .45, .22), ball(.025, 0x333344, .05, .45, .22), at(box(.3, .02, .12, C.pink, 0), -.22, .3, -.02), at(box(.3, .02, .12, C.pink, 0), .22, .3, -.02), at(roof(.06, .2, 0x8fd46a, 0, 5), 0, .12, -.22)),
  rocket: () => { const g = grp(cyl(.18, .2, .7, C.white, 10, .45), roof(.18, .3, C.red, .95, 10), ball(.07, C.sky, 0, .55, .18)); [0, 1, 2].forEach(k => { const f = box(.04, .2, .18, C.red, .15); const a = k / 3 * Math.PI * 2; f.position.set(Math.cos(a) * .18, .15, Math.sin(a) * .18); f.rotation.y = -a; g.add(f); }); return g; },
};

// ---------- Spazier-Figur ----------
// ---------- Figuren ----------
const SKIN = { s1: 0xffe0c4, s2: 0xf1c27d, s3: 0xc68642, s4: 0x8d5524 };
const HAIR = { brown: 0x6b4423, black: 0x2b2b33, blonde: 0xf2d16b, red: 0xc8553d, pink: 0xf6a6c1, blue: 0x7fa8e8, white: 0xf4f4f4 };
const TOPS = { coral: C.coral, blue: C.blue, mint: C.mint, yellow: C.yellow, purple: C.purple, pink: C.pink, black: 0x3a3a48, white: 0xf7f7f7, green: 0x6fbf5a };
const HATS = {
  party: () => roof(.14, .16, C.yellow, .69, 10),
  cap: () => grp(at(new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), M(C.red)), 0, .56, 0), at(box(.16, .02, .12, C.red, 0), 0, .57, .12)),
  beanie: () => grp(at(new THREE.Mesh(new THREE.SphereGeometry(.145, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), M(C.blue)), 0, .55, 0), ball(.045, C.white, 0, .7, 0)),
  tophat: () => grp(cyl(.2, .2, .02, 0x2b2b33, 12, .6), cyl(.11, .11, .2, 0x2b2b33, 12, .71), cyl(.115, .115, .04, C.red, 12, .64)),
  crown: () => { const g = grp(cyl(.11, .11, .08, 0xffcf2e, 10, .64)); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.add(at(roof(.03, .07, 0xffcf2e, 0, 4), Math.cos(a) * .1, .71, Math.sin(a) * .1)); } g.add(ball(.025, C.red, 0, .65, .11)); return g; },
  wreath: () => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 5, 12), M(C.leaf)); t.rotation.x = Math.PI / 2; t.position.y = .6; g.add(t); [C.pink, C.yellow, C.white, C.purple, C.coral, C.pink].forEach((c, k) => { const a = k / 6 * Math.PI * 2; g.add(ball(.035, c, Math.cos(a) * .12, .62, Math.sin(a) * .12)); }); return g; },
  cowboy: () => grp(cyl(.24, .24, .02, 0x9b6b43, 12, .6), cyl(.1, .12, .14, 0x9b6b43, 10, .68)),
  bunny: () => { const g = new THREE.Group(); [-1, 1].forEach(x => { const e = ball(.05, C.white, x * .06, .74, 0, 1); e.scale.set(.8, 2.4, .6); g.add(e); const i = ball(.03, C.pink, x * .06, .74, .02, 1); i.scale.set(.7, 2.2, .5); g.add(i); }); return g; },
  wizard: () => grp(cyl(.2, .2, .02, C.purple, 12, .6), roof(.13, .32, C.purple, .77, 10), ball(.03, C.yellow, .04, .78, .08)),
  cat: () => grp(at(roof(.05, .1, 0x3a3a48, 0, 3), -.08, .66, 0), at(roof(.05, .1, 0x3a3a48, 0, 3), .08, .66, 0)),
};
const ACCS = {
  glasses: () => { const g = new THREE.Group(); [-1, 1].forEach(x => { const r = new THREE.Mesh(new THREE.TorusGeometry(.035, .008, 4, 10), M(0x2b2b33)); r.position.set(x * .05, .52, .125); g.add(r); }); g.add(at(box(.03, .008, .008, 0x2b2b33, 0), 0, .52, .125)); return g; },
  scarf: () => { const t = new THREE.Mesh(new THREE.TorusGeometry(.1, .035, 5, 12), M(C.red)); t.rotation.x = Math.PI / 2; t.position.y = .37; return grp(t, at(box(.06, .14, .03, C.red, 0), .06, .3, .1)); },
  backpack: () => grp(at(box(.18, .2, .09, 0xf09a3a, 0), 0, .27, -.15), at(box(.12, .06, .03, 0xd9802a, 0), 0, .22, -.2)),
  cape: () => { const c = box(.24, .32, .02, C.red, 0); c.position.set(0, .25, -.14); c.rotation.x = .15; return grp(c); },
  wings: () => { const g = new THREE.Group(); [-1, 1].forEach(x => { const w = ball(.1, 0xdff3ff, x * .1, .32, -.14, 1); w.scale.set(1, 1.4, .2); w.rotation.z = x * .5; w.material = new THREE.MeshStandardMaterial({ color: 0xdff3ff, transparent: true, opacity: .75, flatShading: true }); g.add(w); }); return g; },
  balloon: () => grp(at(box(.006, .5, .006, 0x888888, 0), .16, .45, 0), ball(.09, C.pink, .16, .74, 0, 1)),
};
function makeAvatar(av = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .14, 4, 10), M(TOPS[av.top] || C.coral)); body.position.y = .22;
  const head = ball(.13, SKIN[av.skin] || SKIN.s1, 0, .5, 0, 1);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.135, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), M(HAIR[av.hair] || HAIR.brown));
  hair.position.y = .51; hair.rotation.x = -.35;
  const eyeL = ball(.02, 0x333344, -.05, .51, .118), eyeR = ball(.02, 0x333344, .05, .51, .118);
  const chL = ball(.022, 0xf6a6b8, -.085, .47, .1), chR = ball(.022, 0xf6a6b8, .085, .47, .1);
  g.add(body, head, hair, eyeL, eyeR, chL, chR);
  if (av.hat && HATS[av.hat]) g.add(HATS[av.hat]());
  if (av.acc && ACCS[av.acc]) g.add(ACCS[av.acc]());
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.body = body;
  return g;
}
const walker = new THREE.Group(), resident = new THREE.Group();
let walkerKey = "", residentKey = "";
function dress(holder, av, keyName) {
  const k = JSON.stringify(av || {});
  if ((keyName === "w" ? walkerKey : residentKey) === k) return;
  if (keyName === "w") walkerKey = k; else residentKey = k;
  holder.clear(); const a = makeAvatar(av || {}); holder.add(a); holder.userData.body = a.userData.body;
}
dress(walker, {}, "w"); dress(resident, {}, "r");
resident.position.set(.4, TOP, HALF + .35); resident.rotation.y = .3; root.add(resident);
const walkTarget = new THREE.Vector3(); let walking = false, walkMode = false;
walker.visible = false; root.add(walker);

// ---------- Zustand ----------
let mountEl = null, isMini = false, cityKey = "", opts = {};
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

function fillCity(g, city) {
  (city || []).forEach((id, i) => {
    if (!id || !MODELS[id]) return;
    const m = MODELS[id](); const [x, z] = cell(i);
    m.position.set(x, TOP, z); m.rotation.y = (i * 7 % 4) * 0 + (id === "road" || id === "water" ? 0 : ((i * 13) % 3 - 1) * .15);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    m.userData.i = i; g.add(m);
  });
  return g;
}
let curTheme = -1;
function buildCity(city, theme) {
  const k = JSON.stringify(city || []) + "|" + theme;
  if (k === cityKey) return; cityKey = k;
  cityG.clear(); fillCity(cityG, city);
  if (theme !== curTheme) { curTheme = theme; baseG.clear(); makeBase(baseG, theme); }
}
// andere Inseln rund um die aktive verteilen
let ghostKey = "";
function slot(d) { const s = Math.sign(d), n = Math.abs(d); return [s * (13 + (n - 1) * 11), -1.2 * n, -3 - n * 4]; }
function buildGhosts(list, active) {
  const k = JSON.stringify(list) + "|" + active;
  if (k === ghostKey) return; ghostKey = k;
  ghostG.clear();
  list.forEach((city, j) => {
    if (j === active || !city) return;
    const g = new THREE.Group(); makeBase(g, j); fillCity(g, city);
    const [x, y, z] = slot(j - active); g.position.set(x, y, z); g.userData.phase = j * 1.7;
    ghostG.add(g);
  });
}

function resize() {
  if (!mountEl) return;
  const w = mountEl.clientWidth, h = mountEl.clientHeight || w;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(document.body);

function resetView(mini) {
  camera.position.set(mini ? 11 : 8, mini ? 7 : 7.5, mini ? 11 : 9.5);
  controls.target.set(0, mini ? -.8 : -.3, 0); controls.update();
}

// ---------- Brücken ----------
const bridgeG = new THREE.Group(); scene.add(bridgeG);
const RIM = HALF * 1.22;
let bridges = [], bridgeKey = "", curAct = 0, curList = [], bridgeStyle = "wood";
let pendingBridge = null, crossing = null, shiftBy = null, endLocal = null;
const BSTYLE = {
  wood:    { plank: 0xb0875a, rail: 0x8a5a3a, sag: -.35, w: .9 },
  rope:    { plank: 0xc8a27a, rail: 0xe0cfae, sag: -.85, w: .7, gaps: true },
  flower:  { plank: 0xb0875a, rail: 0x6fbf5a, sag: -.3, w: .9, flowers: true },
  stone:   { plank: 0xc9c2b8, rail: 0xb0a89e, sag: .6, w: 1, wall: true },
  ice:     { plank: 0xd6efff, rail: 0xb8e0ff, sag: .5, w: .9, glass: true },
  rainbow: { rainbow: true, rail: 0xffffff, sag: .9, w: 1 },
};
const RB = [C.red, 0xf09a3a, C.yellow, C.leaf, C.blue, C.purple];
function posOf(j) { if (j === curAct) return new THREE.Vector3(); const [x, y, z] = slot(j - curAct); return new THREE.Vector3(x, y, z); }
function bridgePts(a, b) {
  const dir = b.clone().sub(a); dir.y = 0; dir.normalize();
  const st = BSTYLE[bridgeStyle] || BSTYLE.wood;
  const s0 = a.clone().addScaledVector(dir, RIM), e0 = b.clone().addScaledVector(dir, -RIM);
  const n = Math.max(6, Math.round(s0.distanceTo(e0) / .3)), pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const p = s0.clone().lerp(e0, t); p.y += st.sag * Math.sin(Math.PI * t) + .03; pts.push(p); }
  return pts;
}
function seg(len, wd, ht, mat, p, q, off) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(wd, ht, len), mat);
  const a = p.clone().add(off), b = q.clone().add(off);
  m.position.copy(a).lerp(b, .5); m.lookAt(b); m.castShadow = true; m.receiveShadow = true; m.userData.br = bridges.length - 1; bridgeG.add(m); return m;
}
function buildBridges() {
  bridgeG.clear(); bridges = [];
  const owned = curList.map((c, j) => c ? j : -1).filter(j => j >= 0);
  const st = BSTYLE[bridgeStyle] || BSTYLE.wood;
  const glass = st.glass ? new THREE.MeshStandardMaterial({ color: st.plank, transparent: true, opacity: .8, flatShading: true }) : null;
  for (let k = 0; k < owned.length - 1; k++) {
    const ja = owned[k], jb = owned[k + 1], pts = bridgePts(posOf(ja), posOf(jb));
    bridges.push({ a: ja, b: jb, pts });
    const dir = pts[pts.length - 1].clone().sub(pts[0]); dir.y = 0; dir.normalize();
    const side = new THREE.Vector3(dir.z, 0, -dir.x);
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], len = p.distanceTo(q);
      const mat = glass || M(st.rainbow ? RB[i % 6] : st.plank);
      seg(len * (st.gaps ? .72 : 1.04), st.w, st.wall ? .12 : .06, mat, p, q, new THREE.Vector3(0, -.03, 0));
      [-1, 1].forEach(sx => {
        const off = side.clone().multiplyScalar(sx * st.w / 2);
        if (st.wall) seg(len * 1.04, .12, .22, M(st.rail), p, q, off.clone().setY(.1));
        else seg(len * 1.02, .035, .035, M(st.rail), p, q, off.clone().setY(.36));
        if (i % 3 === 0 && !st.wall) { const post = box(.05, .4, .05, st.rail, 0); post.position.copy(p).add(off).setY(p.y + .18); bridgeG.add(post); }
        if (st.flowers && i % 2 === 0) bridgeG.add(ball(.06, [C.pink, C.yellow, C.white, C.coral][(i / 2 + (sx > 0 ? 1 : 0)) % 4], p.x + off.x, p.y + .4, p.z + off.z));
        if (st.rainbow && i % 4 === 0) { const c = ball(.09, C.white, p.x + off.x * 1.2, p.y + .05, p.z + off.z * 1.2); bridgeG.add(c); }
      });
    }
  }
}
let goalIsland = null;
function startBridge(br) {
  const fwd = br.a === curAct, start = fwd ? br.pts[0] : br.pts[br.pts.length - 1];
  pendingBridge = { pts: fwd ? br.pts : [...br.pts].reverse(), to: fwd ? br.b : br.a };
  walkTarget.set(start.x * .97, TOP, start.z * .97); walking = true;
}
function walkToIsland(j) {
  if (!walkMode || crossing || j === curAct) return false;
  goalIsland = j;
  const br = bridges.find(b => (b.a === curAct && (j > curAct ? b.b > curAct : b.b < curAct)) || (b.b === curAct && (j > curAct ? b.a > curAct : b.a < curAct)));
  if (!br) { goalIsland = null; return false; }
  startBridge(br); return true;
}
function arrive(j, endWorld) {
  const off = posOf(j); shiftBy = off.clone(); endLocal = endWorld.clone().sub(off);
  if (window.onWalkIsland) window.onWalkIsland(j);
}

function show(user, o = {}) {
  const el = document.querySelector(o.mount);
  if (!el) return;
  opts = o;
  if (mountEl !== el) {
    mountEl = el; el.prepend(renderer.domElement);
    isMini = !!o.mini; controls.enabled = !isMini; controls.autoRotate = isMini; controls.autoRotateSpeed = .8;
    if (isMini) setWalk(false);
    resetView(isMini); resize();
  }
  const list = [user.city || []]; const ex = user.islands || {};
  for (let j = 1; j <= 3; j++) list[j] = ex[j] || null;
  const act = Math.min(o.island || 0, list.length - 1);
  buildCity(list[act] || [], act);
  curAct = act; curList = list; bridgeStyle = user.bridge || "wood";
  const bk = list.map(c => c ? 1 : 0).join("") + "|" + act + "|" + bridgeStyle;
  if (bk !== bridgeKey) { bridgeKey = bk; buildBridges(); }
  bridgeG.visible = !isMini;
  if (shiftBy) { // nach Brückenüberquerung: Welt neu angeordnet, Kamera und Figur nahtlos mitnehmen
    camera.position.sub(shiftBy); controls.target.sub(shiftBy);
    walker.position.set(endLocal.x, TOP, endLocal.z);
    walkTarget.set(endLocal.x * .8, TOP, endLocal.z * .8); walking = true;
    shiftBy = null; endLocal = null;
    if (goalIsland !== null) { if (goalIsland === act) goalIsland = null; else { const g = goalIsland; setTimeout(() => walkToIsland(g), 300); } }
  }
  dress(walker, o.myAvatar, "w"); dress(resident, user.avatar, "r");
  resident.visible = !isMini && !(walkMode && o.editable);
  ghostG.visible = !isMini; if (!isMini) buildGhosts(list, act);
  gridG.visible = !!(o.editable && o.highlight) && !walkMode;
  gridG.children.forEach(t => { t.material.opacity = t.userData.i === o.moveFrom ? .55 : .14; });
}

function setWalk(on) {
  walkMode = on; walker.visible = on; walking = false; crossing = null; pendingBridge = null; resident.visible = !isMini && !(on && opts.editable);
  document.getElementById("wWalk")?.classList.toggle("on", on);
  if (on) { walker.position.set(0, TOP, HALF - .5); controls.target.set(0, 0, HALF - .5); camera.position.set(3, 4, HALF + 5); }
  else resetView(isMini);
  gridG.visible = !on && !!(opts.editable && opts.highlight);
}
document.getElementById("wWalk").onclick = () => setWalk(!walkMode);
document.getElementById("wReset").onclick = () => { setWalk(false); };

// Tippen vs. Ziehen unterscheiden
let down = null;
renderer.domElement.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener("pointerup", e => {
  if (!down || isMini) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = new THREE.Vector3();
  if (walkMode && !crossing && bridgeG.visible) {
    const bh = ray.intersectObjects(bridgeG.children, false).find(x => x.object.userData.br !== undefined);
    if (bh) { const br = bridges[bh.object.userData.br]; if (br && (br.a === curAct || br.b === curAct)) { goalIsland = null; startBridge(br); return; } }
  }
  if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP - root.position.y), hit)) return;
  const lx = hit.x, lz = hit.z;
  if (walkMode && !crossing) {
    pendingBridge = null;
    const hv = new THREE.Vector3(lx, 0, lz);
    if (hv.length() > HALF * 1.05) {
      for (const br of bridges) {
        if (br.a !== curAct && br.b !== curAct) continue;
        const fwd = br.a === curAct, start = fwd ? br.pts[0] : br.pts[br.pts.length - 1];
        const sv = new THREE.Vector3(start.x, 0, start.z);
        if (sv.angleTo(hv) < .6) { goalIsland = null; startBridge(br); return; }
      }
    }
    const lim = HALF - .15; walkTarget.set(Math.max(-lim, Math.min(lim, lx)), TOP, Math.max(-lim, Math.min(lim, lz))); walking = true; return;
  }
  if (walkMode) return;
  const cx = Math.floor(lx + HALF), cz = Math.floor(lz + HALF);
  if (cx < 0 || cz < 0 || cx >= SIZE || cz >= SIZE) return;
  if (opts.editable && window.tileClick) window.tileClick(cz * SIZE + cx);
});

// ---------- Animation ----------
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  if (!mountEl || !mountEl.offsetParent) return;
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  root.position.y = Math.sin(t * .8) * .12;
  ghostG.children.forEach(g => { g.position.y += (Math.sin(t * .7 + g.userData.phase) * .12 - (g.userData.dy || 0)); g.userData.dy = Math.sin(t * .7 + g.userData.phase) * .12; });
  clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 18) c.position.x = -18; });
  scene.traverse(o => { if (o.userData.spin) o.rotation.z += dt * .4; if (o.userData.float) o.position.y = .08 + Math.sin(t * 1.3 + o.parent.id) * .08; });
  if (resident.userData.body) resident.userData.body.position.y = .22 + Math.abs(Math.sin(t * 2)) * .02;
  guestG.visible = !isMini; if (!isMini) moveGuests(dt, t);
  if (walkMode && walking) {
    const d = walkTarget.clone().sub(walker.position); d.y = 0; const dist = d.length();
    if (dist < .03) { walking = false; if (pendingBridge) { crossing = { pts: pendingBridge.pts, to: pendingBridge.to, s: 0 }; pendingBridge = null; } }
    else {
      const step = Math.min(dist, dt * 1.6); d.normalize();
      walker.position.addScaledVector(d, step);
      walker.rotation.y = Math.atan2(d.x, d.z);
      walker.userData.body.position.y = .22 + Math.abs(Math.sin(t * 12)) * .05;
    }
  }
  if (crossing) {
    const P = crossing.pts; crossing.s += dt * 1.5;
    let rem = crossing.s, i = 0;
    while (i < P.length - 1 && rem > P[i].distanceTo(P[i + 1])) { rem -= P[i].distanceTo(P[i + 1]); i++; }
    if (i >= P.length - 1) { const end = P[P.length - 1].clone(), to = crossing.to; crossing = null; arrive(to, end); }
    else {
      const a = P[i], b = P[i + 1], p = a.clone().lerp(b, rem / a.distanceTo(b));
      walker.position.set(p.x, p.y - root.position.y, p.z);
      walker.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      walker.userData.body.position.y = .22 + Math.abs(Math.sin(t * 12)) * .05;
    }
  }
  if (walkMode) { // Kamera folgt der Figur sanft
    const goal = walker.position.clone(); goal.y += root.position.y;
    controls.target.lerp(goal, .08);
  }
  controls.update();
  renderer.render(scene, camera);
}
loop();

// Vorschaubilder für den Laden
const thumbs = {};
let tR = null;
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  if (!MODELS[id]) return "";
  if (!tR) { tR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); tR.setSize(160, 160); }
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xffffff, 0xb8a6e0, 1.8));
  const l = new THREE.DirectionalLight(0xfff4e0, 2); l.position.set(3, 5, 4); s.add(l);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.72, .6, .16, 10), M(C.grass)); base.position.y = -.08; s.add(base);
  const m = MODELS[id](); const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()); m.scale.setScalar(Math.min(1.6, 1 / Math.max(sz.x, sz.y * 1.1, sz.z, .3))); s.add(m);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(2.1, 1.9, 2.6); cam.lookAt(0, .32, 0);
  tR.render(s, cam);
  return thumbs[id] = tR.domElement.toDataURL();
}

function avatarThumb(av) {
  if (!tR) { tR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); tR.setSize(160, 160); }
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xffffff, 0xb8a6e0, 1.8));
  const l = new THREE.DirectionalLight(0xfff4e0, 2); l.position.set(3, 5, 4); s.add(l);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.3, .26, .06, 12), M(C.grass)); base.position.y = -.03; s.add(base);
  const a = makeAvatar(av); a.rotation.y = .35; s.add(a);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(.55, .75, 1.65); cam.lookAt(0, .42, 0);
  tR.render(s, cam);
  return tR.domElement.toDataURL();
}

// ---------- Gäste (andere Spieler, die gerade da sind) ----------
const guestG = new THREE.Group(); root.add(guestG);
const guests = {};
function setGuests(list) {
  const seen = new Set();
  (list || []).forEach(gu => {
    seen.add(gu.id);
    let g = guests[gu.id];
    const k = JSON.stringify(gu.avatar || {});
    if (!g) { g = guests[gu.id] = new THREE.Group(); g.position.set(gu.x ?? 0, TOP, gu.z ?? HALF - .5); guestG.add(g); }
    if (g.userData.k !== k) { g.clear(); const a = makeAvatar(gu.avatar || {}); g.add(a); g.userData.body = a.userData.body; g.userData.k = k; }
    g.userData.tx = gu.x ?? g.position.x; g.userData.tz = gu.z ?? g.position.z;
  });
  Object.keys(guests).forEach(id => { if (!seen.has(id)) { guestG.remove(guests[id]); delete guests[id]; } });
}
function moveGuests(dt, t) {
  Object.values(guests).forEach(g => {
    const dx = g.userData.tx - g.position.x, dz = g.userData.tz - g.position.z, d = Math.hypot(dx, dz);
    if (d > .03) { const st = Math.min(d, dt * 1.6); g.position.x += dx / d * st; g.position.z += dz / d * st; g.rotation.y = Math.atan2(dx, dz);
      if (g.userData.body) g.userData.body.position.y = .22 + Math.abs(Math.sin(t * 12)) * .05; }
  });
}
function walkerPos() { return { x: +walker.position.x.toFixed(2), z: +walker.position.z.toFixed(2), walking: walkMode }; }

window.World = { show, setWalk, thumb, avatarThumb, setGuests, walkerPos, walkToIsland, isWalking: () => walkMode };
if (window.render) window.render();
