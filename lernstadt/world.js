// Lernstadt – 3D-Welt (schwebende Low-Poly-Insel mit Gebäuden und Spazier-Figur)
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

const SIZE = 16, HALF = 4, CS = .5, TOP = 0;
const WS = .55; // Größe der Figuren in der Welt
const C = {
  grass: 0x8fcf6b, grass2: 0x7cbf5c, dirt: 0xc99a62, dirt2: 0xa87a4a, rock: 0xb9b2a6,
  wood: 0x9b6b43, leaf: 0x6fbf5a, leaf2: 0x8fd46a, cream: 0xfff1dc, coral: 0xf08a7a,
  sky: 0x8fd3f0, pink: 0xf6a6c1, yellow: 0xffd66b, mint: 0x9fe0c8, blue: 0x7fa8e8,
  purple: 0xb59be0, white: 0xffffff, stone: 0xd9d3ca, path: 0xe8d6b0, red: 0xe86f6f,
};
// ---------- Jahreszeit ----------
const MONTH = new Date().getMonth();
const SEASON = [11, 0, 1].includes(MONTH) ? "winter" : MONTH <= 4 ? "spring" : MONTH <= 7 ? "summer" : "autumn";
const SEASON_COL = {
  winter: { grass: 0xdde9e3, grass1: 0xe6efe9, leaf: 0x5f9a6a, leaf2: 0x7fb08a, tuft: 0xc9dccf },
  spring: { grass: 0x9edb72, grass1: 0xb3e48c, leaf: 0x7fcf5f, leaf2: 0xa6e07a, tuft: 0x7fc65a },
  summer: { grass: 0x8fcf6b, grass1: 0xa9dc84, leaf: 0x6fbf5a, leaf2: 0x8fd46a, tuft: 0x74b956 },
  autumn: { grass: 0xb5c46a, grass1: 0xc9c27a, leaf: 0xe8903a, leaf2: 0xf2b84b, tuft: 0x9eaa55 },
}[SEASON];
C.leaf = SEASON_COL.leaf; C.leaf2 = SEASON_COL.leaf2; C.grass = SEASON_COL.grass; C.win = 0x9ad8f2;
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mats = {};
const M = (c) => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .85 }));

// ---------- Renderer / Szene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, .1, 200);
const hemi = new THREE.HemisphereLight(0xffffff, 0xb8a6e0, 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
sun.position.set(6, 12, 5); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0008; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(sun);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = true; controls.screenSpacePanning = false; controls.panSpeed = 1.1;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }; // ein Finger dreht, zwei Finger schieben und zoomen
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
controls.addEventListener("change", () => { const t = controls.target, r = Math.hypot(t.x, t.z), max = HALF * 1.1; if (r > max) { const k = max / r, dx = t.x * (1 - k), dz = t.z * (1 - k); t.x -= dx; t.z -= dz; camera.position.x -= dx; camera.position.z -= dz; } });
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
  { top: SEASON_COL.grass, deco: [C.rock, C.yellow] },
  { top: SEASON_COL.grass1, deco: [C.pink, C.white] },
  { top: 0xf0d9a0, deco: [C.sky, 0xf7c59f] },
  { top: 0xeef3fb, deco: [0xcfe3f5, C.white] },
  { top: 0xfbeef6, deco: [0xffffff, 0xf6d6ea] },   // Wolken-Insel
  { top: 0xc9b6e6, deco: [0x9c7bc8, 0xf6e6ff] },   // Lavendel-Insel
  { top: 0xbfe8ef, deco: [0x8fd8e8, 0xd6c8ff] },   // Kristall-Insel
  { top: 0xe9dcb0, deco: [0xff8a7a, 0xffb0d0] },   // Unterwasser-Insel
];
function makeBase(g, theme = 0, lobes = 0) {
  const T = THEMES[theme] || THEMES[0];
  for (let k = 0; k < lobes; k++) { const a = k * 2.39 + .6, r = HALF * 1.32, rr = .9 + rnd(k + 40) * .5, cx = Math.cos(a) * (r + rr * .25), cz = Math.sin(a) * (r + rr * .25);
    const lt = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * .92, .5, 14), MT(T.top, theme === 2 || theme === 7 ? TEX_STONE : TEX_GRASS)); lt.position.set(cx, TOP - .25 - .01, cz); lt.receiveShadow = true; g.add(lt);
    const ll = new THREE.Mesh(jitter(new THREE.CylinderGeometry(rr * .95, rr * .6, .6, 12, 1), .12), M(C.dirt)); ll.position.set(cx, TOP - .8, cz); g.add(ll);
    const lu = new THREE.Mesh(jitter(new THREE.ConeGeometry(rr * .6, 1.6 + rnd(k) * .8, 8, 2), .2, .7), M(C.dirt2)); lu.rotation.x = Math.PI; lu.position.set(cx * .97, TOP - 1.7 - rnd(k) * .3, cz * .97); g.add(lu);
    for (let j = 0; j < 4; j++) { const b = j / 4 * Math.PI * 2 + k, x = cx + Math.cos(b) * rr * .55, z = cz + Math.sin(b) * rr * .55; if (j % 2) g.add(at(cyl(.02, .03, .12, 0x7a5a3a, 5, 0), x, TOP + .06, z), ball(.13, theme === 3 ? 0xeef4fb : C.leaf, x, TOP + .2, z)); else g.add(ball(.035, [C.pink, C.yellow, C.white][j % 3], x, TOP + .03, z)); } }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(HALF * 1.32, HALF * 1.25, .5, 12), MT(T.top, theme === 2 || theme === 7 ? TEX_STONE : TEX_GRASS));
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

  // Felsschichten an der Kante
  [[HALF * 1.27, -.62, 0xb8956a], [HALF * 1.2, -.9, 0x9a7a5a], [HALF * 1.12, -1.12, 0x8a6a4a]].forEach(([r, y, c]) => { const band = new THREE.Mesh(jitter(new THREE.CylinderGeometry(r, r * .97, .07, 12, 1), .05), M(c)); band.position.y = TOP + y; g.add(band); });
  // Gras und Blumen hängen über den Rand
  const lip0 = theme === 3 ? 0xffffff : theme === 2 || theme === 7 ? 0xe9d6a0 : T.top;
  for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2 + rnd(k) * .1, r = HALF * 1.31; const tuft = new THREE.Mesh(new THREE.ConeGeometry(.06 + rnd(k + 1) * .04, .22 + rnd(k + 2) * .18, 4), M(lip0)); tuft.position.set(Math.cos(a) * r, TOP - .12, Math.sin(a) * r); tuft.rotation.set(Math.PI, 0, 0); tuft.rotation.z = Math.cos(a) * .3; tuft.rotation.x = Math.PI + Math.sin(a) * .3; tuft.userData.wind = k; g.add(tuft);
    if (k % 4 === 0 && theme !== 3) g.add(ball(.04, [C.pink, C.yellow, C.white, C.purple][(k / 4) % 4], Math.cos(a) * (r - .08), TOP + .04, Math.sin(a) * (r - .08))); }
  // Unterseite: hängende Wurzeln und Ranken, Moos, Kristalle, kleine Höhle
  const rootCol = theme === 3 ? 0xd8e6f2 : 0x7a5a3a;
  const coneR = y => HALF * 1.05 * Math.max(0, 1 - (TOP - 1.1 - y) / 4.2) + .04; // Radius der Unterseite in Höhe y
  for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2 + rnd(k) * .2, y0 = TOP - 1.15 - rnd(k * 3) * 2.2, r0 = coneR(y0), len = .6 + rnd(k) * 1.4, pts = [];
    for (let j = 0; j <= 6; j++) { const u = j / 6; pts.push(new THREE.Vector3(Math.cos(a) * (r0 + .03) + Math.sin(j * 1.3 + k) * .06 * u, y0 - u * len, Math.sin(a) * (r0 + .03) + Math.cos(j * 1.1 + k) * .06 * u)); }
    const vine = k % 3 === 0 && theme !== 3, tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, vine ? .022 : .03 - (k % 2) * .008, 5), M(vine ? 0x5a9a4a : rootCol)); tube.userData.wind = k + 50; g.add(tube);
    if (vine) for (let j = 1; j < 7; j += 2) { const lf = ball(.045, C.leaf, pts[j].x, pts[j].y, pts[j].z); lf.scale.set(1, .5, 1); g.add(lf); } }
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + .3, y = TOP - 1.2 - rnd(k + 7) * .8, r = coneR(y); const moss = ball(.2 + rnd(k) * .12, theme === 3 ? 0xeef4fb : 0x6aa85a, Math.cos(a) * r, y, Math.sin(a) * r); moss.scale.set(1, .45, 1); g.add(moss); }
  if (theme !== 7) for (let k = 0; k < 6; k++) { const a = k * 1.1 + .5, yy = TOP - 2 - rnd(k + 2) * 1.4, cr = new THREE.Mesh(new THREE.OctahedronGeometry(.18 + rnd(k) * .12), glowMat([0x9ae8f0, 0xc8a8ff, 0xf0b8e8][k % 3])); cr.scale.y = 1.7; cr.rotation.z = Math.PI; cr.position.set(Math.cos(a) * coneR(yy), yy, Math.sin(a) * coneR(yy)); cr.userData.glow = 1; g.add(cr); }
  { const cave = new THREE.Mesh(new THREE.CircleGeometry(.45, 14), new THREE.MeshBasicMaterial({ color: 0x2a2030 })); { const cy = TOP - 1.7, cr0 = coneR(cy) + .02; cave.position.set(cr0 * .7071, cy, cr0 * .7071); } cave.lookAt(cave.position.x * 2, cave.position.y - .4, cave.position.z * 2); cave.scale.y = .75; g.add(cave);
    const cg = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), glowMat(0xffd66b)); cg.position.copy(cave.position).multiplyScalar(.98); cg.position.y = TOP - 1.65; cg.userData.glow = 1; g.add(cg); }
  // kleiner Vogel auf einem Randstein
  { const a = 1.9 + theme, bird = grp(ball(.05, 0xe86a5a, 0, .06, 0, 1), ball(.035, 0xe86a5a, 0, .11, .03, 1), at(roof(.012, .03, 0xffb030, 0, 4), 0, .11, .07)); bird.children[2].rotation.x = Math.PI / 2; bird.position.set(Math.cos(a) * HALF * 1.18, TOP + .28, Math.sin(a) * HALF * 1.18); bird.userData.perch = 1; g.add(bird); }
  if (theme === 0 || theme === 2 || theme === 5) addWaterfall(g, theme === 0 ? -2.2 : theme === 2 ? .9 : 2.4);
  if (theme === 4) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.9 + rnd(i) * .6, 1), M(0xffffff)); c.position.set(Math.cos(a) * HALF * 1.15, TOP - 1.2 - rnd(i + 3) * .8, Math.sin(a) * HALF * 1.15); c.scale.y = .6; g.add(c); }
  if (theme === 6) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2; const k = new THREE.Mesh(new THREE.OctahedronGeometry(.25 + rnd(i) * .25), new THREE.MeshStandardMaterial({ color: [0x9fe0f0, 0xd6b8ff, 0xffc8e8][i % 3], emissive: [0x4fb0d0, 0x9a70e0, 0xe080b0][i % 3], emissiveIntensity: .35, flatShading: true, roughness: .2 }));
    k.scale.y = 1.8; k.position.set(Math.cos(a) * HALF * 1.2, TOP + .25, Math.sin(a) * HALF * 1.2); k.userData.glow = 1; g.add(k); const u = k.clone(); u.position.set(Math.cos(a) * 2, TOP - 2.6 - rnd(i) * 1.2, Math.sin(a) * 2); u.rotation.x = Math.PI; g.add(u); }
  if (theme === 4) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.45 + rnd(i + 5) * .35, 1), M(0xffffff)); c.position.set(Math.cos(a) * HALF * 1.3, TOP - .15, Math.sin(a) * HALF * 1.3); c.scale.y = .6; g.add(c); }
  if (theme === 7) { // Glaskuppel, Korallen, Seegras, Blasen und Fische
    const dome = new THREE.Mesh(new THREE.SphereGeometry(HALF * 1.34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7fd0f0, transparent: true, opacity: .16, roughness: .1, metalness: .2, side: THREE.DoubleSide, depthWrite: false }));
    dome.position.y = TOP; dome.renderOrder = 5; dome.userData.dome = 1; g.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(HALF * 1.34, .06, 6, 48), M(0xb8c4d0)); ring.rotation.x = Math.PI / 2; ring.position.y = TOP; g.add(ring);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .15, r = HALF * 1.2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (i % 2) { for (let k = 0; k < 3; k++) { const b = cyl(.03, .045, .25 + k * .1, [0xff8a7a, 0xffb0d0, 0xffa64a][i % 3], 6, 0); b.position.set(x + (k - 1) * .08, TOP + .12 + k * .03, z); b.rotation.z = (k - 1) * .4; g.add(b); } }
      else for (let k = 0; k < 4; k++) { const sg = cyl(.012, .02, .5, 0x4aa86a, 5, 0); sg.position.set(x + (k - 1.5) * .05, TOP + .25, z); sg.userData.sway = i + k; g.add(sg); } }
    const fishG = new THREE.Group(); fishG.userData.fishRing = 1; for (let k = 0; k < 6; k++) { const f = grp(ball(.1, [0xffa64a, 0x6ac8f0, 0xffd66b, 0xff7a9a][k % 4], 0, 0, 0, 1), at(roof(.05, .08, [0xffa64a, 0x6ac8f0, 0xffd66b, 0xff7a9a][k % 4], 0, 3), -.12, 0, 0)); f.children[0].scale.set(1.4, 1, .6); f.children[1].rotation.z = Math.PI / 2;
      f.userData.k = k; fishG.add(f); } g.add(fishG);
    const bub = new THREE.Group(); bub.userData.bubbles = 1; for (let k = 0; k < 24; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.04 + rnd(k) * .04, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .5 })); b.userData.k = k; bub.add(b); } g.add(bub);
  }
  if (theme === 5) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; for (let k = 0; k < 3; k++) g.add(ball(.05, 0x9c7bc8, Math.cos(a) * HALF * 1.12 + (k - 1) * .08, TOP + .1 + k * .04, Math.sin(a) * HALF * 1.12)); }
  return g;
}
// Wasserfall, der vom Inselrand in die Wolken fällt
const fallTex = (() => { const c = document.createElement("canvas"); c.width = 32; c.height = 128; const x = c.getContext("2d");
  for (let i = 0; i < 32; i++) { x.fillStyle = `rgba(255,255,255,${.25 + Math.random() * .6})`; x.fillRect(i, 0, 1, 128); }
  for (let k = 0; k < 40; k++) { x.fillStyle = "rgba(160,215,245,.8)"; x.fillRect(Math.random() * 32, Math.random() * 128, 2, 10 + Math.random() * 20); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t; })();
const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, color: 0xbfe6ff, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false });
const foamRingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide });
const mistMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6, depthWrite: false });
function addWaterfall(g, a) {
  const r = HALF * 1.3, vx = Math.cos(a), vz = Math.sin(a);
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .04, 10), M(C.sky)); pond.position.set(vx * (r - .35), TOP + .02, vz * (r - .35)); g.add(pond);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.7, 7.5), fallMat); sheet.position.set(vx * (r + .05), TOP - 3.75, vz * (r + .05)); sheet.rotation.y = Math.atan2(vx, vz); g.add(sheet);
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.35 + k * .08, 0), mistMat); m.position.set(vx * (r + .1) + (k - 2) * .25, TOP - 7.4 + (k % 2) * .2, vz * (r + .1)); m.userData.mist = k; g.add(m); }
}
// Gitter-Felder (nur im Baumodus sichtbar)
for (let i = 0; i < SIZE * SIZE; i++) {
  const t = new THREE.Mesh(new THREE.PlaneGeometry(.92 * CS, .92 * CS), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .14 }));
  t.rotation.x = -Math.PI / 2; const [x, z] = cell(i); t.position.set(x, TOP + .012, z); t.userData.i = i; gridG.add(t);
}
function cell(i) { return [((i % SIZE) + .5) * CS - HALF, (Math.floor(i / SIZE) + .5) * CS - HALF]; }
const FPF = id => (window.HUSS_FP ? window.HUSS_FP.fp(id) : 1), VSF = id => (window.HUSS_FP ? window.HUSS_FP.vs(id) : .5);
function cen(i, id) { const [x, z] = cell(i), o = (FPF(id) - 1) * CS / 2; return [x + o, z + o]; }
const HH = .45; // Höhe einer Hügel-Stufe
let hMap = {}, stairInfo = {}, riverCells = new Set(), curCity = [];
const hOf = i => hMap[i] || 0;
function cellAt(x, z) { const cx = Math.floor((x + HALF) / CS), cz = Math.floor((z + HALF) / CS); return cx < 0 || cz < 0 || cx >= SIZE || cz >= SIZE ? -1 : cz * SIZE + cx; }
const ROT_DIR = [[0, -1], [-1, 0], [0, 1], [1, 0]];
function yAt(x, z) {
  const i = cellAt(x, z); if (i < 0) return 0;
  const st = stairInfo[i];
  if (st) { const [cx, cz] = cell(i); const f = ((x - cx) * st.d[0] + (z - cz) * st.d[1]) / CS + .5; return (st.h + Math.max(0, Math.min(1, f))) * HH; }
  return hOf(i) * HH;
}
function heightsOf(user, isl) { const o = {}, H = user.height || {}; for (const k in H) { const [a, i] = k.split(":"); if (+a === isl) o[+i] = H[k]; } return o; }
function covered(city) { const m = new Map(); (city || []).forEach((id, i) => { if (!id) return; const f = FPF(id); for (let a = 0; a < f; a++) for (let b = 0; b < f; b++) m.set(i + a * SIZE + b, i); }); return m; }

// Wolken
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 });
const clouds = [];
for (let i = 0; i < 14; i++) {
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.6 + Math.random() * .5, 0), cloudMat); s.position.set(k * .7 - 1, Math.random() * .3, Math.random() * .4); g.add(s); }
  g.position.set((Math.random() - .5) * 30, 2 + Math.random() * 4, -8 - Math.random() * 10); g.userData.v = .15 + Math.random() * .25;
  g.userData.extra = i >= 6; scene.add(g); clouds.push(g);
}

// ---------- Modelle ----------

// ---------- Oberflächen: Holz, Dachziegel, Gras, Pflaster (Graustufen, Farbe kommt vom Material) ----------
function patTex(draw, rep = 1, size = 128) { const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, size, size); draw(x, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return t; }
const TEX_WOOD = patTex((x, n) => { for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(80,50,20,${.07 + Math.random() * .12})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const y = Math.random() * n; x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * n / 8, y + Math.sin(k + i) * 2.5); x.stroke(); }
  for (let k = 0; k < 3; k++) { x.strokeStyle = "rgba(80,50,20,.18)"; x.beginPath(); x.ellipse(Math.random() * n, Math.random() * n, 6, 3, 0, 0, Math.PI * 2); x.stroke(); } });
const TEX_TILE = patTex((x, n) => { const r = 8; for (let j = 0; j < r; j++) for (let i = 0; i <= r; i++) { const w = n / r, ox = j % 2 ? w / 2 : 0; x.fillStyle = `rgba(0,0,0,${.05 + Math.random() * .06})`; x.beginPath(); x.ellipse(i * w + ox - w / 2, j * w + w * .8, w * .5, w * .32, 0, 0, Math.PI); x.fill(); x.strokeStyle = "rgba(0,0,0,.18)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, j * w); x.lineTo(n, j * w); x.stroke(); } }, 1);
const TEX_GRASS = patTex((x, n) => { for (let i = 0; i < 900; i++) { const a = Math.random() * n, b = Math.random() * n, l = 2 + Math.random() * 4; x.strokeStyle = Math.random() < .5 ? `rgba(30,70,20,${.06 + Math.random() * .08})` : `rgba(255,255,220,${.06 + Math.random() * .08})`; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (Math.random() - .5) * 2, b - l); x.stroke(); } }, 6, 256);
const TEX_STONE = patTex((x, n) => { for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${.04 + Math.random() * .08})`; x.beginPath(); x.ellipse(Math.random() * n, Math.random() * n, 4 + Math.random() * 9, 3 + Math.random() * 6, Math.random() * 3, 0, Math.PI * 2); x.fill(); } }, 2);
const WOODS = new Set([C.wood, 0x9b6b43, 0x8a5f40, 0xc99a6a, 0xb98a5c, 0x7a5a40, 0x6a4a30, 0xa87a50, 0xb08458, 0xc89f72, 0x8a5a3a, 0x9a7a5a, 0x5a4a3a, 0x6a4a36, 0xb07a4a]);
const texMats = {};
function MT(c, tex) { const k = c + ":" + tex.id; return texMats[k] || (texMats[k] = new THREE.MeshStandardMaterial({ color: c, map: tex, flatShading: true, roughness: .85 })); }
const box = (w, h, d, c, y = h / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), WOODS.has(c) && Math.max(w, h, d) > .08 ? MT(c, TEX_WOOD) : M(c)); m.position.y = y; return m; };
const cyl = (rt, rb, h, c, seg = 8, y = h / 2) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c)); m.position.y = y; return m; };
const roof = (r, h, c, y, seg = 4) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), r > .25 && seg <= 4 ? MT(c, TEX_TILE) : M(c)); m.position.y = y; if (seg === 4) m.rotation.y = Math.PI / 4; return m; };
const ball = (r, c, x, y, z, d = 0) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), M(c)); m.position.set(x, y, z); return m; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const flip = (o) => { o.rotation.x = Math.PI; return o; };
const grp = (...a) => { const g = new THREE.Group(); a.forEach(o => g.add(o)); return g; };

const waterTex = patTex((x, n) => { x.fillStyle = "#cfe8ff"; x.fillRect(0, 0, n, n); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(255,255,255,${.25 + Math.random() * .5})`; x.lineWidth = 1.5; x.beginPath(); const a = Math.random() * n, b = Math.random() * n, w = 6 + Math.random() * 14; x.moveTo(a, b); x.quadraticCurveTo(a + w / 2, b - 3, a + w, b); x.stroke(); }
  for (let i = 0; i < 30; i++) { x.fillStyle = "rgba(255,255,255,.9)"; x.fillRect(Math.random() * n, Math.random() * n, 2, 2); } }, 2);
const waterMat = new THREE.MeshStandardMaterial({ color: C.sky, map: waterTex, roughness: .15, metalness: .15, emissive: 0x6aa8d8, emissiveIntensity: .12 });
const waterMat2 = new THREE.MeshStandardMaterial({ color: 0x7fb8e6, map: waterTex, roughness: .1, metalness: .2 });
function pond(lily) {
  const g = new THREE.Group();
  const shore = new THREE.Mesh(new THREE.CylinderGeometry(.47, .49, .035, 28), M(0xd9c79a)); shore.position.y = .017; shore.scale.z = .86; g.add(shore);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(.41, .41, .04, 28), waterMat); w.position.y = .024; w.scale.z = .84; g.add(w);
  const deep = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .042, 20), waterMat2); deep.position.set(-.04, .026, .02); deep.scale.z = .8; g.add(deep);
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + .4, r = .47 + (k % 3) * .015;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.035 + (k % 3) * .012, 0), M(k % 2 ? C.rock : 0xb9b2a6)); st.scale.y = .55; st.position.set(Math.cos(a) * r, .035, Math.sin(a) * r * .86); g.add(st); }
  [[.36, -.22], [-.38, .18], [.12, .37]].forEach(([x, z], k) => { for (let j = 0; j < 3; j++) { const r2 = new THREE.Mesh(new THREE.ConeGeometry(.018, .2 + j * .05, 4), M(C.leaf)); r2.position.set(x + (j - 1) * .03, .12, z * .9 + (j % 2) * .02); r2.rotation.z = (j - 1) * .2; g.add(r2); } });
  if (lily) { [[-.18, -.1], [.15, .08], [-.02, .2], [.2, -.15]].forEach(([x, z]) => { const pad = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .012, 12, 1, false, .4, Math.PI * 1.8), M(C.leaf)); pad.position.set(x, .05, z); g.add(pad); });
    g.add(ball(.04, C.pink, .15, .07, .08), ball(.035, C.white, -.18, .065, -.1)); }
  else g.add(ball(.03, C.white, .16, .05, -.08));
  return g;
}
function shop(wall, roofC, awning, h = .6) {
  const g = grp(box(.78, h, .7, wall), roof(.62, .38, roofC, h + .19), box(.05, .28, .02, C.wood, .14));
  g.children[2].position.z = .36; g.children[2].scale.x = 4; // Tür
  const aw = box(.8, .06, .25, awning, h * .72); aw.position.z = .44; aw.rotation.x = .35; aw.userData.flutter = .35; g.add(aw);
  const win = box(.5, .18, .02, C.win, h * .45); win.position.z = .36; g.add(win);
  return g;
}

// ---------- Ladenschilder und Schaufenster ----------
const signTex = {};
function sign(text, bg = 0x3b3f78, fg = "#ffffff", w = .62) {
  const key = text + bg + fg; let tex = signTex[key];
  if (!tex) { const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d");
    x.fillStyle = "#" + bg.toString(16).padStart(6, "0"); x.beginPath(); x.roundRect(6, 6, 500, 116, 34); x.fill();
    x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 6; x.beginPath(); x.roundRect(16, 16, 480, 96, 26); x.stroke();
    let fs = 74; x.font = `800 ${fs}px system-ui, sans-serif`; while (x.measureText(text).width > 440 && fs > 30) { fs -= 4; x.font = `800 ${fs}px system-ui, sans-serif`; }
    x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 256, 68);
    tex = signTex[key] = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .3, transparent: true }));
  m.userData.glow = 1; return m;
}
// Schild über der Markise und eine kleine Auslage im Schaufenster
function front(g, label, bg, items, h = .6) {
  g.add(at(sign(label, bg), 0, h * .9, .357));
  if (items) { g.add(at(box(.52, .02, .07, C.wood, 0), 0, h * .32, .395)); items.forEach(o => g.add(o)); }
  return g;
}
const shelfY = (h = .6) => h * .32 + .012;
const cup = (x, y, z, c = C.white) => grp(at(cyl(.025, .02, .045, c, 8, 0), x, y + .022, z), at(new THREE.Mesh(new THREE.TorusGeometry(.012, .005, 4, 8), M(c)), x + .028, y + .024, z));
const bread = (x, y, z) => { const b = ball(.035, 0xd89a52, x, y + .025, z, 1); b.scale.set(1.5, .8, .9); return b; };
const pretzel = (x, y, z) => { const p = new THREE.Mesh(new THREE.TorusGeometry(.03, .011, 5, 10), M(0xb8743a)); p.position.set(x, y + .035, z); return p; };
const bookRow = (x, y, z, n = 5) => { const g = new THREE.Group(); const cs = [C.red, C.blue, C.yellow, C.mint, C.purple, C.coral]; for (let k = 0; k < n; k++) g.add(at(box(.018, .06 + (k % 3) * .01, .045, cs[k % cs.length], 0), x - n * .011 + k * .022, y + .035, z)); return g; };
const tyre = (x, y, z, r = .05, c = 0x3a3a48) => { const w = new THREE.Mesh(new THREE.TorusGeometry(r, .008, 4, 14), M(c)); w.position.set(x, y, z); return w; };
function bike(c = C.coral, s = 1) { const g = grp(tyre(-.07, .05, 0), tyre(.07, .05, 0), at(box(.14, .012, .012, c, 0), 0, .08, 0), at(box(.012, .06, .012, c, 0), -.02, .07, 0), at(box(.012, .07, .012, c, 0), .06, .08, 0), at(box(.04, .01, .02, 0x3a3a48, 0), -.025, .105, 0), at(box(.012, .012, .06, 0x3a3a48, 0), .06, .118, 0)); g.scale.setScalar(s); return g; }
function dogM(c = 0xc9925a) { const g = grp(at(box(.12, .07, .06, c, 0), 0, .07, 0), ball(.045, c, .07, .12, 0), at(box(.012, .05, .012, c, 0), -.04, .025, .02), at(box(.012, .05, .012, c, 0), .04, .025, .02), at(box(.012, .05, .012, c, 0), -.04, .025, -.02), at(box(.012, .05, .012, c, 0), .04, .025, -.02), ball(.02, 0x6a4a30, .085, .16, .03), ball(.02, 0x6a4a30, .085, .16, -.03), at(box(.05, .012, .012, c, 0), -.08, .1, 0)); return g; }
function catM(c = 0x8a8a96) { const g = grp(ball(.05, c, 0, .05, 0), ball(.035, c, 0, .11, .02), at(roof(.012, .025, c, 0, 3), -.018, .145, .02), at(roof(.012, .025, c, 0, 3), .018, .145, .02)); g.children[0].scale.set(1, .8, 1.3); return g; }
const disc = (r, c, seg = 14) => { const m = cyl(r, r, .012, c, seg, 0); m.rotation.x = Math.PI / 2; return m; };
const potM = (c = 0xc9734a) => cyl(.07, .05, .1, c, 8);
const MODELS = {
  tree: () => grp(cyl(.07, .1, .4, C.wood, 6), ball(.32, C.leaf, 0, .58, 0), ball(.2, C.leaf2, .12, .8, .05)),
  flower: () => { const g = new THREE.Group(); [[C.pink, -.2, -.15], [C.yellow, .18, -.1], [C.coral, 0, .2], [C.white, -.15, .2], [C.purple, .22, .2]].forEach(([c, x, z]) => { g.add(at(cyl(.015, .015, .18, C.leaf, 4), x, .09, z)); g.add(ball(.07, c, x, .2, z)); }); return g; },
  road: () => box(.98, .04, .98, C.path, .02),
  water: () => pond(false),
  house: () => grp(box(.6, .45, .55, C.cream), roof(.52, .35, C.coral, .62), at(box(.12, .2, .02, C.wood, .1), 0, .1, .28), at(box(.08, .24, .08, 0x9a8a80, 0), .17, .66, -.1), at(box(.14, .12, .02, C.win, 0), -.17, .26, .28)),
  hobbit: () => { const hill = new THREE.Mesh(new THREE.SphereGeometry(.48, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x7cbf5c)); hill.scale.set(1, .85, .9);
    const g = grp(hill, at(disc(.15, 0x9b6b43, 16), 0, .16, .43), at(disc(.17, 0x6a4a30, 16), 0, .16, .425), ball(.018, C.yellow, .06, .15, .45), at(disc(.07, C.win, 12), -.27, .2, .37), at(disc(.08, 0x6a4a30, 12), -.27, .2, .365), at(box(.05, .2, .05, 0x9a8a80, 0), .2, .5, -.1));
    g.children[4].rotation.y = -.5; g.children[5].rotation.y = -.5; [[-.3, .3], [.32, .28], [.1, .4]].forEach(([x, z], k) => g.add(ball(.04, [C.pink, C.yellow, C.red][k], x, .04, z))); return g; },
  caravan: () => { const body = rbox(.75, .38, .42, 0x9fd6c8, 0, .32, 0); const g = grp(body, rbox(.75, .1, .42, C.white, 0, .55, 0), at(box(.14, .24, .02, C.white, 0), .2, .28, .215), at(box(.18, .12, .02, C.win, 0), -.15, .36, .215), tyre(-.18, .1, .22, .09), tyre(.18, .1, .22, .09), at(box(.2, .03, .03, 0x5a5a68, 0), -.48, .14, 0));
    const aw = rbox(.6, .03, .26, C.coral, 0, .58, .32); aw.rotation.x = .3; g.add(aw); [-.2, 0, .2].forEach(x => { const st = rbox(.08, .031, .26, C.white, x, .581, .32); st.rotation.x = .3; g.add(st); }); return g; },
  atelier: () => { const glass = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: .45, flatShading: true }); const b = new THREE.Mesh(new THREE.BoxGeometry(.75, .5, .6), glass); b.position.y = .25;
    const g = grp(b, rbox(.8, .04, .65, 0xffffff, 0, .52, 0), rbox(.78, .04, .63, 0x9b6b43, 0, .02, 0)); [[-.375, -.3], [.375, -.3], [-.375, .3], [.375, .3]].forEach(([x, z]) => g.add(rbox(.03, .5, .03, C.white, x, .25, z)));
    const easel = grp(rbox(.02, .3, .02, C.wood, -.06, .15, 0), rbox(.02, .3, .02, C.wood, .06, .15, 0), rbox(.18, .14, .015, C.white, 0, .25, .02), rbox(.06, .05, .017, C.coral, -.03, .27, .025), rbox(.05, .04, .017, C.blue, .04, .23, .025)); easel.position.set(-.1, .04, 0); g.add(easel, ball(.06, C.leaf, .22, .1, -.15)); return g; },
  farmhouse: () => { const g = grp(box(.62, .45, .5, 0xf3e3c3), roof(.55, .35, 0x8a3a3a, .62), at(box(.12, .22, .02, C.wood, 0), 0, .11, .255), at(box(.12, .1, .02, C.win, 0), -.18, .28, .255), at(box(.12, .1, .02, C.win, 0), .18, .28, .255), at(box(.08, .2, .08, 0x9a8a80, 0), .17, .7, -.1));
    g.add(rbox(.72, .03, .2, C.wood, 0, .03, .36), rbox(.74, .03, .24, 0xb07a4a, 0, .34, .36)); [-.34, .34].forEach(x => g.add(rbox(.03, .32, .03, C.wood, x, .18, .46)));
    const ch = grp(rbox(.1, .02, .1, 0x7a4a2a, 0, .09, 0), rbox(.1, .1, .015, 0x7a4a2a, 0, .15, -.045)); const rk = new THREE.Mesh(new THREE.TorusGeometry(.06, .008, 4, 10, Math.PI), M(0x7a4a2a)); rk.rotation.set(0, Math.PI / 2, Math.PI); rk.position.y = .06; ch.add(rk); ch.position.set(-.22, .04, .38); g.add(ch); return g; },
  japanhouse: () => { const g = grp(rbox(.74, .06, .6, 0x5a4636, 0, .03, 0), box(.66, .36, .52, 0xf4efe4, .24), roof(.6, .16, 0x3a3a48, .5, 4), roof(.42, .14, 0x3a3a48, .66, 4));
    [-.22, 0, .22].forEach(x => g.add(rbox(.02, .36, .02, 0x5a4636, x, .24, .265))); g.add(rbox(.66, .02, .02, 0x5a4636, 0, .3, .265), rbox(.16, .26, .01, 0xe8dcc0, -.11, .19, .27));
    const ch = grp(cyl(.025, .035, .3, 0x6a4a3a, 6), ball(.13, 0xf6b6cf, 0, .36, 0), ball(.09, 0xf9c8da, .07, .42, .03)); ch.position.set(.38, 0, .38); g.add(ch); return g; },
  laundry: () => { const g = front(shop(0xe4f2fb, 0x5a8ac8, C.mint), "WASCHSALON", 0x3a7ab8);
    [-.17, 0, .17].forEach(x => g.add(rbox(.13, .14, .03, C.white, x, .2, .37), at(disc(.045, 0x3a5a9a, 14), x, .2, .387), at(disc(.032, 0x9ad8f2, 14), x, .2, .39))); return g; },
  bikeshop: () => { const g = front(shop(0xfff0dc, 0x4a8a6a, C.yellow), "FAHRRÄDER", 0x3f7a5a); const b1 = bike(C.coral, .9); b1.position.set(-.12, shelfY() - .01, .395); const b2 = bike(C.blue, .9); b2.position.set(.12, shelfY() - .01, .395);
    g.add(at(box(.52, .02, .07, C.wood, 0), 0, shelfY() - .012, .395), b1, b2); const b3 = bike(C.mint, 1.6); b3.position.set(.28, 0, .55); b3.rotation.y = .4; g.add(b3); return g; },
  vet: () => { const g = front(shop(C.white, 0x5aa8a0, C.mint), "TIERARZT", 0x3a9a8a); g.add(rbox(.12, .035, .01, 0x4ab86a, 0, .7, .3), rbox(.035, .12, .01, 0x4ab86a, 0, .7, .3));
    const d = dogM(); d.position.set(-.28, 0, .52); d.rotation.y = .6; const c = catM(); c.position.set(.27, 0, .5); g.add(d, c); return g; },
  yoga: () => { const g = grp(rbox(.86, .06, .86, 0xc49a6a, 0, .03, 0)); [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]].forEach(([x, z]) => g.add(rbox(.04, .62, .04, C.wood, x, .37, z)));
    g.add(roof(.68, .25, 0x5a9a6a, .78)); [[C.pink, -.2], [C.mint, 0], [C.purple, .2]].forEach(([c, x]) => g.add(rbox(.13, .012, .5, c, x, .066, 0))); g.add(ball(.07, C.leaf, .35, .12, .35), at(potM(), .35, .06, .35), at(sign("YOGA", 0x5a9a6a, "#fff", .34), 0, .62, .4)); return g; },
  station: () => { const g = grp(rbox(.95, .08, .4, 0xd9d3ca, 0, .04, -.22), rbox(.5, .36, .3, 0xf3dcc0, 0, .26, -.26), roof(.42, .2, 0x7a4a3a, .54), at(sign("BAHNHOF", 0x3a4a7a, "#fff", .4), 0, .38, -.105), at(disc(.04, C.white), 0, .5, -.105));
    g.children[2].position.z = -.26; for (let k = -4; k <= 4; k++) g.add(rbox(.04, .02, .22, 0x7a5a40, k * .11, .01, .2)); [.13, .27].forEach(z => g.add(rbox(.98, .02, .02, 0x8a8a98, 0, .03, z)));
    const train = new THREE.Group(); train.userData.shuttle = .33; train.position.set(0, .03, .2);
    train.add(rbox(.22, .16, .16, C.red, -.08, .1, 0), rbox(.1, .1, .14, 0x3a3a48, .07, .07, 0), at(cyl(.03, .03, .08, 0x3a3a48, 8, 0), .08, .16, 0), rbox(.18, .14, .15, C.yellow, -.3, .09, 0), rbox(.1, .06, .16, C.win, -.08, .15, 0));
    [-.15, -.02, -.34, -.24].forEach(x => { const w = disc(.035, 0x2a2a35, 10); w.rotation.set(0, 0, 0); w.rotation.x = 0; w.position.set(x, .035, .085); train.add(w); }); g.add(train); return g; },
  uni: () => { const g = grp(box(.9, .45, .55, 0xeae3d6), rbox(.96, .05, .6, 0xd9d3ca, 0, .475, 0), roof(.65, .2, 0x6a7a9a, .6), rbox(.22, .55, .22, 0xeae3d6, 0, .78, -.05), roof(.18, .22, 0x6a7a9a, 1.16), at(disc(.06, C.white), 0, .88, .065), at(box(.006, .045, .004, 0x3a3a48, 0), 0, .895, .073));
    [-.33, -.2, .2, .33].forEach(x => g.add(cyl(.025, .025, .4, C.white, 8, .2), at(cyl(.025, .025, .4, C.white, 8, 0), x, .2, .3))); g.children.filter((o, k) => k >= 7 && k % 2 === 1).forEach(o => g.remove(o));
    g.add(at(sign("UNI", 0x3a4a7a, "#fff", .34), 0, .38, .28), rbox(.14, .24, .02, C.wood, 0, .12, .28)); return g; },
  hydrangea: () => { const g = grp(ball(.13, C.leaf, 0, .12, 0)); [[0, .2, .06, 0x8fb0f0], [-.08, .17, -.02, 0xc8a0e8], [.08, .18, -.03, 0x8fb0f0], [0, .22, -.06, 0xf0a8d0]].forEach(([x, y, z, c]) => g.add(ball(.07, c, x, y, z, 1))); return g; },
  daisies: () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const a = k * 2.3, r = .05 + (k % 3) * .06, x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(at(cyl(.006, .006, .16, C.leaf, 4, 0), x, .08, z)); const p = at(cyl(.035, .035, .008, C.white, 8, 0), x, .16, z); g.add(p, ball(.014, C.yellow, x, .166, z)); } return g; },
  poppies: () => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const a = k * 2.5, r = .04 + (k % 3) * .06, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = .16 + (k % 2) * .05; g.add(at(cyl(.006, .006, hh, C.leaf, 4, 0), x, hh / 2, z)); const p = ball(.038, 0xe8402a, x, hh, z, 1); p.scale.y = .6; g.add(p, ball(.012, 0x2a2a35, x, hh + .02, z)); } return g; },
  bluebells: () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const a = k * 2.2, r = .05 + (k % 3) * .05, x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(at(cyl(.006, .006, .18, C.leaf, 4, 0), x, .09, z)); [0, 1, 2].forEach(j => g.add(at(flip(roof(.022, .035, 0x7a6ae0, 0, 6)), x + .02, .17 - j * .04, z))); } return g; },
  reeds: () => { const g = new THREE.Group(); for (let k = 0; k < 7; k++) { const x = (rnd(k) - .5) * .3, z = (rnd(k + 3) - .5) * .3, hh = .3 + rnd(k + 7) * .2; g.add(at(cyl(.007, .01, hh, 0x7fae5a, 4, 0), x, hh / 2, z)); if (k % 2 === 0) g.add(at(cyl(.02, .02, .08, 0x7a4a2a, 6, 0), x, hh - .02, z)); } return g; },
  mossstone: () => { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.18, 0), M(C.rock)); r.scale.set(1.2, .7, 1); r.position.y = .1; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.15, 0), M(0x6aa85a)); m.scale.set(1.2, .35, 1); m.position.y = .19; return grp(r, m, ball(.04, 0x6aa85a, .14, .05, .1)); },
  ivywall: () => { const g = grp(rbox(.9, .35, .14, C.stone, 0, .175, 0)); for (let k = 0; k < 9; k++) g.add(ball(.05 + rnd(k) * .03, k % 2 ? 0x5a9a4a : 0x7ab85a, -.4 + rnd(k + 1) * .8, .05 + rnd(k + 2) * .3, .07)); return g; },
  maple: () => grp(cyl(.06, .09, .42, 0x6a4a3a, 6), ball(.3, C.leaf, 0, .6, 0), ball(.2, C.leaf2, -.13, .75, .05), ball(.18, C.leaf, .14, .72, -.05)),
  olivepot: () => grp(potM(0xd0c0b0), at(cyl(.015, .02, .25, 0x8a7a6a, 5, 0), 0, .22, 0), ball(.12, 0x8aa070, 0, .38, 0), ball(.08, 0x9ab080, .07, .43, .03), ball(.015, 0x4a5a3a, .05, .36, .1), ball(.015, 0x4a5a3a, -.06, .4, .08)),
  lemonpot: () => grp(potM(0x3a6ab8), at(cyl(.015, .02, .25, 0x8a6a4a, 5, 0), 0, .22, 0), ball(.13, 0x5aa04a, 0, .38, 0), ball(.025, C.yellow, .08, .34, .09), ball(.025, C.yellow, -.08, .4, .08), ball(.025, C.yellow, .02, .45, -.1), ball(.025, C.yellow, -.1, .32, -.05)),
  dandelions: () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const a = k * 2.4, r = .04 + (k % 3) * .06, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = .14 + (k % 2) * .05; g.add(at(cyl(.005, .005, hh, C.leaf, 4, 0), x, hh / 2, z)); const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.035, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .85, flatShading: true })); p.position.set(x, hh + .02, z); g.add(p); }
    for (let k = 0; k < 3; k++) { const sd = ball(.01, C.white, 0, .3, 0); sd.userData.drift = k; g.add(sd); } return g; },
  fairylights: () => { const g = grp(rbox(.03, .5, .03, 0x5a4a3a, -.4, .25, 0), rbox(.03, .5, .03, 0x5a4a3a, .4, .25, 0)); const cs = [C.yellow, C.pink, C.mint, 0xffb86a, C.blue];
    for (let k = 0; k <= 12; k++) { const u = k / 12, x = -.4 + u * .8, y = .48 - Math.sin(u * Math.PI) * .12; if (k > 0) { const w = rbox(.068, .004, .004, 0x3a3a48, x - .033, y + .005, 0); g.add(w); } if (k % 1 === 0 && k > 0 && k < 12) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.02, 0), glowMat(cs[k % cs.length])); b.position.set(x, y - .02, 0); b.userData.glow = 1; g.add(b); } } return g; },
  hammock: () => { const g = grp(rbox(.04, .45, .04, C.wood, -.4, .225, 0), rbox(.04, .45, .04, C.wood, .4, .225, 0)); const cl = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .7, 12, 1, true, Math.PI * .1, Math.PI * .8), new THREE.MeshStandardMaterial({ color: C.coral, side: THREE.DoubleSide, flatShading: true }));
    cl.rotation.z = Math.PI / 2; cl.rotation.y = 0; cl.rotation.x = Math.PI; cl.position.y = .33; g.add(cl); [-1, 1].forEach(sd => { const r = rbox(.06, .004, .004, 0xe8dcc0, sd * .37, .38, 0); r.rotation.z = sd * .5; g.add(r); }); return g; },
  bookshelf: () => { const g = grp(rbox(.4, .5, .18, 0x8a5f40, 0, .25, 0), roof(.32, .14, 0x6a4a30, .57)); [.12, .27, .42].forEach(y => g.add(rbox(.34, .015, .15, 0xa87a50, 0, y, .02), bookRow(0, y, .03, 7))); return g; },
  jetty: () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) g.add(rbox(.5, .03, .1, k % 2 ? 0xa87a50 : 0x9b6b43, 0, .12, -.3 + k * .12)); [[-.22, -.3], [.22, -.3], [-.22, .3], [.22, .3]].forEach(([x, z]) => g.add(rbox(.05, .22, .05, 0x6a4a30, x, .07, z)));
    const rope = new THREE.Mesh(new THREE.TorusGeometry(.04, .01, 4, 10), M(0xe8dcc0)); rope.position.set(.22, .2, .3); rope.rotation.x = Math.PI / 2; g.add(rope); return g; },
  firebowl: () => { const g = grp(at(cyl(.15, .08, .1, 0x5a5a68, 10, 0), 0, .1, 0), at(cyl(.03, .04, .06, 0x5a5a68, 6, 0), 0, .03, 0)); const f = new THREE.Mesh(new THREE.ConeGeometry(.08, .18, 6), glowMat(0xff8a30)); f.position.y = .24; f.userData.glow = 1; f.userData.flame = 1; g.add(f);
    [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2 + .4, c = rbox(.12, .05, .12, [C.coral, C.mint, C.yellow, C.purple][k], Math.cos(a) * .32, .025, Math.sin(a) * .32); c.rotation.y = -a; g.add(c); }); return g; },
  wishwell: () => { const g = grp(cyl(.3, .32, .26, C.stone, 12, .13), at(cyl(.25, .25, .02, 0x6ac0e8, 12, 0), 0, .24, 0), rbox(.04, .5, .04, C.wood, -.28, .5, 0), rbox(.04, .5, .04, C.wood, .28, .5, 0), roof(.4, .2, C.coral, .82));
    g.children[1].material = glowMat(0x6ac0e8); g.children[1].userData.glow = 1; for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(.025), glowMat(0xffd66b)); c.userData.glow = 1; c.userData.sparkle = k; g.add(c); } return g; },
  floatlanterns: () => { const g = grp(at(cyl(.4, .42, .04, 0x6ac0e8, 16, 0), 0, .02, 0), at(cyl(.43, .45, .03, C.stone, 16, 0), 0, .01, 0)); const cs = [0xffb86a, 0xffd66b, 0xf6a6c1, 0xffc890];
    for (let k = 0; k < 6; k++) { const a = k * 1.05, r = .12 + (k % 3) * .1, l = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .09, 8), glowMat(cs[k % 4])); l.userData.glow = 1; l.position.set(Math.cos(a) * r, .45 + (k % 3) * .18, Math.sin(a) * r); l.userData.bob = l.position.y; g.add(l); } return g; },
  auroratower: () => { const g = grp(cyl(.12, .18, .9, 0xe8e4f4, 8), at(cyl(.2, .2, .05, 0xc8c0e8, 8, 0), 0, .92, 0)); const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.13), glowMat(0x7af0c8)); cr.position.y = 1.1; cr.userData.glow = 1; cr.userData.spinY = 1; g.add(cr);
    const sky = new THREE.Group(); sky.userData.aurora = 1; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .9, 24, 1), new THREE.MeshBasicMaterial({ color: [0x6af0b0, 0x8ac0ff, 0xc88aff][k], transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      m.position.set(0, 2.6 + k * .35, -.6 - k * .4); m.userData.wave = k; sky.add(m); } g.add(sky); return g; },
  cloudswing: () => { const g = new THREE.Group(); const cl = new THREE.Group(); [[0, 0, 0, .22], [-.2, -.03, 0, .16], [.2, -.02, .02, .17], [.05, .08, 0, .15]].forEach(([x, y, z, r]) => cl.add(ball(r, C.white, x, y, z, 1))); cl.position.y = 1.15; cl.userData.bob = 1.15; g.add(cl);
    const sw = new THREE.Group(); sw.position.y = 1.05; sw.userData.swing = 1; [-.12, .12].forEach(x => sw.add(rbox(.008, .7, .008, 0xe8dcc0, x, -.35, 0))); sw.add(rbox(.3, .025, .1, C.pink, 0, -.7, 0)); g.add(sw); return g; },
  bench: () => grp(box(.6, .05, .2, C.wood, .2), at(box(.6, .18, .04, C.wood, .32), 0, .32, -.09), at(box(.04, .2, .18, C.dirt2, .1), -.25, .1, 0), at(box(.04, .2, .18, C.dirt2, .1), .25, .1, 0)),
  cafe: () => { const y = shelfY(); const g = front(shop(C.cream, C.wood, C.coral), "CAFÉ", 0x6a4a30, [cup(-.15, y, .395), cup(0, y, .395, C.coral), cup(.15, y, .395, C.mint)]);
    g.add(at(cyl(.09, .09, .015, C.white, 10, 0), .25, .2, .56), at(cyl(.012, .012, .2, 0x3a3a48, 6, 0), .25, .1, .56), at(box(.08, .012, .08, C.coral, 0), .25, .12, .68), at(box(.08, .012, .08, C.coral, 0), .25, .12, .44), cup(.25, .205, .56)); return g; },
  bakery: () => { const y = shelfY(); return front(shop(0xffe7b8, C.coral, C.yellow), "BÄCKEREI", 0xb8743a, [bread(-.17, y, .395), pretzel(-.05, y, .395), bread(.07, y, .395), pretzel(.18, y, .395)]); },
  flowershop: () => { const y = shelfY(); const fl = (x, c) => grp(at(cyl(.025, .02, .04, 0x7fa8e8, 8, 0), x, y + .02, .395), ball(.022, c, x - .012, y + .055, .395), ball(.022, c, x + .012, y + .06, .395), ball(.02, C.yellow, x, y + .07, .39));
    const g = front(shop(C.white, C.pink, C.pink), "BLUMEN", 0xd06a94, [fl(-.18, C.red), fl(-.06, C.pink), fl(.06, C.purple), fl(.18, C.yellow)]);
    [[-.25, C.yellow], [.25, C.red]].forEach(([x, c]) => g.add(at(cyl(.06, .05, .08, 0x9a9aa8, 8, 0), x, .04, .5), ball(.05, c, x - .02, .12, .5), ball(.05, C.pink, x + .025, .13, .5), ball(.04, C.leaf, x, .1, .53))); return g; },
  icecream: () => { const y = shelfY(); const cone = (x, c) => grp(at(flip(roof(.018, .05, 0xe2b57a, 0, 6)), x, y + .025, .395), ball(.024, c, x, y + .06, .395, 1));
    return front(grp(shop(0xdff6ee, C.mint, C.pink), flip(roof(.07, .18, 0xe2b57a, .8, 6)), ball(.09, C.pink, 0, .95, 0)), "EIS", 0xe0709a, [cone(-.16, C.pink), cone(-.05, 0xfff3d6), cone(.06, 0x8a5a3a), cone(.17, C.mint)]); },
  books: () => { const y = shelfY(.75); return front(shop(0xdbe6ff, C.blue, C.purple, .75), "BÜCHER", 0x4a5aa8, [bookRow(-.12, y, .395), bookRow(.12, y, .395, 6)], .75); },
  fountain: () => grp(cyl(.42, .45, .16, C.stone, 10), cyl(.36, .36, .02, C.win, 10, .16), cyl(.06, .06, .4, C.stone, 6), ball(.12, C.sky, 0, .45, 0), cyl(.16, .1, .05, C.stone, 8, .32)),
  cinema: () => grp(box(.82, .8, .72, C.purple), at(box(.7, .2, .05, C.yellow, .62), 0, .62, .38), at(box(.3, .3, .02, C.red, .15), 0, .15, .37), at(sign("KINO", 0xc83a5a, "#fff", .6), 0, .62, .41), at(box(.14, .2, .015, C.blue, 0), -.28, .3, .365), at(box(.14, .2, .015, C.yellow, 0), .28, .3, .365)),
  school: () => grp(box(.9, .5, .6, 0xffe2d2), roof(.66, .3, C.red, .65), box(.2, .5, .2, 0xffe2d2, .75), roof(.17, .25, C.red, 1.12), at(disc(.06, C.white), 0, .86, .105), at(box(.006, .045, .004, 0x3a3a48, 0), 0, .875, .113), at(sign("SCHULE", 0xc84a3a, "#fff", .45), 0, .42, .305)),
  castle: () => { const g = grp(box(.6, .6, .6, C.stone)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { const t = cyl(.13, .14, .9, C.stone, 8); t.position.set(x * .33, .45, z * .33); g.add(t); const r = roof(.17, .3, C.blue, 1.05, 8); r.position.x = x * .33; r.position.z = z * .33; g.add(r); }); g.add(at(box(.18, .26, .02, C.wood, .13), 0, .13, .31)); return g; },
  ferris: () => {
    const g = new THREE.Group(), wheel = new THREE.Group();
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.42, .025, 6, 16), M(C.white)));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const s = box(.02, .84, .02, C.white, 0); s.rotation.z = a; wheel.add(s); wheel.add(ball(.07, [C.pink, C.yellow, C.mint, C.blue][k % 4], Math.cos(a) * .42, Math.sin(a) * .42, 0)); }
    wheel.position.y = .55; wheel.userData.spin = true; g.add(wheel);
    [-1, 1].forEach(x => { const l = box(.04, .6, .04, C.white, .28); l.position.x = x * .18; l.rotation.z = -x * .3; l.position.z = .05; g.add(l); });
    return g;
  },
  crop_carrot: () => cropModel("crop_carrot", 2), crop_tomato: () => cropModel("crop_tomato", 2), crop_strawberry: () => cropModel("crop_strawberry", 2), crop_pumpkin: () => cropModel("crop_pumpkin", 2),
  // ---------- Gelände ----------
  goldtree: () => { const gm = new THREE.MeshStandardMaterial({ color: 0xf2c84b, metalness: .7, roughness: .3, emissive: 0x5a4010, emissiveIntensity: .3 }); const g = grp(cyl(.06, .09, .4, 0xb8902a, 6), ball(.3, 0xf2c84b, 0, .58, 0, 1), ball(.2, 0xffd66b, .12, .8, .05, 1)); g.children[1].material = gm; g.children[2].material = gm;
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(.03), glowMat(0xfff2b0)); sp.userData.glow = 1; sp.position.set(Math.cos(k * 1.3) * .3, .5 + k * .08, Math.sin(k * 1.3) * .3); g.add(sp); } return g; },
  crystaltree: () => { const g = grp(cyl(.05, .08, .35, 0x8a7aa8, 6)); [[0, .55, 0, .18], [-.12, .45, .05, .12], [.13, .48, -.04, .13], [.03, .72, .02, .1]].forEach(([x, y, z, r], k) => { const c = new THREE.Mesh(new THREE.OctahedronGeometry(r), glowMat([0x9ae8f0, 0xc8a8ff, 0x9ae8f0, 0xf0b8e8][k])); c.material.transparent = true; c.material.opacity = .85; c.scale.y = 1.5; c.position.set(x, y, z); c.userData.glow = 1; g.add(c); }); return g; },
  starlamp: () => { const st = new THREE.Mesh(new THREE.OctahedronGeometry(.1), glowMat(0xffd66b)); st.position.y = .72; st.userData.glow = 1; st.userData.spinY = 1; return grp(cyl(.025, .04, .65, 0x3b3f78, 6), at(new THREE.Mesh(new THREE.TorusGeometry(.12, .012, 5, 16), M(0x3b3f78)), 0, .72, 0), st); },
  glowshroom: () => { const g = new THREE.Group(); [[0, 0, .18, .1], [.1, .06, .12, .07], [-.08, .07, .1, .06]].forEach(([x, z, hgt, r], k) => { g.add(at(cyl(.02, .028, hgt, 0xf4f0e6, 6, 0), x, hgt / 2, z)); const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glowMat([0x7ae8f0, 0xb08aff, 0x7af0b0][k])); cap.position.set(x, hgt, z); cap.userData.glow = 1; cap.userData.nightGlow = 1; g.add(cap); }); return g; },
  telescope: () => { const g = grp(at(cyl(.015, .015, .32, 0x5a4a3a, 5, 0), -.06, .15, .04), at(cyl(.015, .015, .32, 0x5a4a3a, 5, 0), .06, .15, .04), at(cyl(.015, .015, .32, 0x5a4a3a, 5, 0), 0, .15, -.07)); g.children.forEach((l, k) => { l.rotation.z = [-.25, .25, 0][k]; l.rotation.x = [0, 0, .25][k]; });
    const tube = grp(at(cyl(.045, .035, .36, 0x3b3f78, 12, 0), 0, 0, 0), at(cyl(.05, .05, .04, 0xd8b86a, 12, 0), 0, .17, 0)); tube.rotation.x = -.9; tube.position.set(0, .33, .03); g.add(tube); return g; },

  // weitere Häuser
  rowhouse: () => { const g = new THREE.Group(); [[-.2, 0xf7c8c8, C.coral], [0, 0xc8e0f7, C.blue], [.2, 0xfbe6a8, 0x8a6a3a]].forEach(([x, w, r]) => { g.add(at(box(.2, .6, .5, w, 0), x, .3, 0), at(roof(.16, .22, r, 0, 4), x, .71, 0), at(box(.08, .16, .02, C.wood, 0), x, .08, .26), at(box(.09, .09, .02, C.win, 0), x, .4, .26)); g.children[g.children.length - 3].rotation.y = Math.PI / 4; }); return g; },
  tinyhouse: () => grp(box(.55, .32, .38, 0x9fd0b0), at(box(.6, .03, .44, 0xffffff, 0), 0, .34, 0), at(box(.12, .2, .02, C.wood, 0), -.12, .1, .2), at(box(.16, .1, .02, C.win, 0), .12, .2, .2), tyre(-.18, .05, .2, .05), tyre(.18, .05, .2, .05), at(box(.1, .14, .1, 0x7aa88a, 0), .18, .42, -.05)),
  aframe: () => { const sh = new THREE.Shape(); sh.moveTo(-.34, 0); sh.lineTo(.34, 0); sh.lineTo(0, .7); sh.lineTo(-.34, 0); const r = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .56, bevelEnabled: false }), M(0x5a4a3a)); r.position.z = -.28; r.castShadow = true;
    const fr = new THREE.Shape(); fr.moveTo(-.26, .04); fr.lineTo(.26, .04); fr.lineTo(0, .56); fr.lineTo(-.26, .04); const f = new THREE.Mesh(new THREE.ShapeGeometry(fr), M(C.win)); f.position.z = .285; return grp(r, f, at(box(.1, .18, .02, C.wood, 0), 0, .09, .3)); },
  castlehouse: () => grp(box(.5, .5, .5, 0xd8d0c4), at(cyl(.12, .12, .8, 0xd0c8bc, 10, 0), -.25, .4, -.2), roof(.38, .22, 0x6a7ab0, .61), at(roof(.14, .25, 0x6a7ab0, 0, 10), -.25, .92, -.2), at(box(.12, .2, .02, C.wood, 0), 0, .1, .26), at(box(.1, .1, .02, C.win, 0), .14, .32, .26)),
  modern: () => grp(box(.7, .3, .55, 0xf4f4f4), at(box(.5, .26, .45, 0x4a4e5a, 0), .08, .43, -.04), at(box(.3, .2, .02, C.win, 0), -.15, .15, .28), at(box(.36, .16, .02, C.win, 0), .1, .44, .19), at(box(.12, .22, .02, 0xc99a6a, 0), .22, .11, .28)),
  roundhut: () => { const g = grp(at(cyl(.3, .3, .35, 0xe8c89a, 14, 0), 0, .175, 0), roof(.4, .35, 0xc8a050, .52, 14), at(box(.12, .2, .02, 0x6a4a2a, 0), 0, .1, .3)); return g; },
  houseboat: () => { const g = grp(at(box(.7, .1, .38, 0x7a5a40, 0), 0, .05, 0), at(box(.42, .26, .3, 0xf0e2c8, 0), -.05, .23, 0), roof(.3, .16, 0x3a6aa0, .44), at(box(.12, .08, .02, C.win, 0), -.05, .25, .16)); g.children[3].scale.set(1.5, 1, 1.1); g.children[3].position.x = -.05; return g; },
  cottage2: () => grp(box(.6, .42, .5, 0xffffff), roof(.5, .38, 0x5a8a5a, .6), at(box(.12, .2, .02, 0x5a8a5a, 0), 0, .1, .26), at(box(.12, .12, .02, C.win, 0), -.18, .26, .26), at(box(.12, .12, .02, C.win, 0), .18, .26, .26), ...[-.2, 0, .2].map(x => ball(.05, [C.pink, C.red, C.yellow][Math.round(x * 5 + 1)], x, .05, .32))),
  wall: () => linkModel("wall", []),
  gate: () => linkModel("gate", []),
  stairs: () => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) g.add(at(box(.8, .225 * (k + 1), .25, k % 2 ? 0xd9cfc2 : C.stone, 0), 0, .1125 * (k + 1), .375 - k * .25)); g.add(at(box(.06, .5, 1, 0xc49a6c, 0), -.43, .25, 0), at(box(.06, .5, 1, 0xc49a6c, 0), .43, .25, 0)); g.children.forEach(m => m.position.y = m.geometry.parameters.height / 2); return g; },
  ladder: () => { const g = new THREE.Group(); [-.2, .2].forEach(x => { const r = box(.05, 1.1, .05, C.wood, 0); r.position.set(x, .5, -.3); r.rotation.x = -.35; g.add(r); });
    for (let k = 0; k < 5; k++) { const r = box(.42, .035, .04, 0xb08a5a, 0); r.position.set(0, .12 + k * .19, -.18 - k * .065); g.add(r); } return g; },
  riverbridge: () => { const g = new THREE.Group(); for (let k = 0; k < 7; k++) { const z = -.5 + k / 6, y = .1 + Math.sin(k / 6 * Math.PI) * .16; g.add(at(box(.62, .05, .15, 0xb0875a, 0), 0, y, z)); }
    [-1, 1].forEach(x => { for (let k = 0; k < 4; k++) { const z = -.45 + k * .3, y = .1 + Math.sin((z + .5) * Math.PI) * .16; g.add(at(box(.04, .2, .04, 0x8a5a3a, 0), x * .3, y + .1, z)); }
      const r = new THREE.Mesh(new THREE.TorusGeometry(.55, .02, 4, 12, Math.PI * .7), M(0x8a5a3a)); r.rotation.y = Math.PI / 2; r.position.set(x * .3, -.22, 0); r.rotation.z = Math.PI * .15; g.add(r); }); return g; },
  t_up: () => grp(box(.8, .45, .8, 0xc49a6c), box(.82, .06, .82, C.grass, .46), at(roof(.12, .18, C.white, 0, 3), 0, .62, 0)),
  t_down: () => grp(box(.9, .06, .9, C.grass, .03), at(cyl(.28, .2, .065, C.dirt2, 10), 0, .04, 0)),
  // ---------- neue Häuser ----------
  townhouse: () => grp(box(.5, .82, .55, 0xf3c6a5), roof(.42, .3, 0x7a5a8a, .97), at(box(.12, .22, .02, C.wood, 0), 0, .11, .28), at(box(.12, .12, .02, C.win, 0), -.12, .45, .28), at(box(.12, .12, .02, C.win, 0), .12, .45, .28), at(box(.12, .12, .02, C.win, 0), -.12, .68, .28), at(box(.12, .12, .02, C.win, 0), .12, .68, .28), at(box(.3, .04, .1, C.white, 0), 0, .34, .31)),
  mushhouse: () => { const g = grp(cyl(.24, .3, .5, C.cream, 12), at(box(.12, .22, .02, C.wood, 0), 0, .11, .27), at(cyl(.06, .06, .02, C.win, 10, 0), .12, .32, .24));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.46, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(C.red)); cap.position.y = .45; cap.scale.y = .75; g.add(cap);
    [[.2, .62, .2], [-.25, .58, .1], [0, .78, -.1], [.1, .6, -.3], [-.15, .66, -.25]].forEach(([x, y, z]) => g.add(ball(.05, C.white, x, y, z))); return g; },
  beachhut: () => { const g = grp(at(box(.6, .45, .5, C.mint), 0, .45, 0), at(box(.66, .05, .56, C.white, 0), 0, .7, 0), at(box(.12, .22, .02, C.coral, 0), 0, .33, .26), at(box(.6, .03, .2, C.wood, 0), 0, .22, .33));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => g.add(at(box(.05, .23, .05, C.wood, 0), x * .26, .11, z * .22))); return g; },
  chalet: () => grp(box(.7, .5, .6, 0xb07a4a), roof(.62, .5, 0x6a4a3a, .75), at(box(.72, .04, .14, C.wood, 0), 0, .32, .36), at(box(.14, .24, .02, 0x6a4a3a, 0), 0, .12, .31), at(box(.14, .12, .02, C.win, 0), -.2, .26, .31), at(box(.14, .12, .02, C.win, 0), .2, .26, .31), at(box(.08, .26, .08, C.stone, 0), .2, .85, -.1)),
  // ---------- neue Läden ----------
  library: () => { const g = grp(box(.86, .5, .62, 0xeae3d6), at(box(.94, .06, .7, 0xd9d3ca, 0), 0, .53, 0), roof(.66, .25, 0x8a9ab8, .68), at(box(.16, .26, .02, C.wood, 0), 0, .13, .32));
    [-.33, -.17, .17, .33].forEach(x => g.add(at(cyl(.035, .035, .48, C.white, 8, 0), x, .25, .36))); g.add(at(sign("BIBLIOTHEK", 0x6a5a8a, "#fff", .5), 0, .44, .32), at(box(.2, .02, .05, C.wood, 0), -.28, .17, .33), bookRow(-.28, .18, .33, 6), at(box(.2, .02, .05, C.wood, 0), .28, .17, .33), bookRow(.28, .18, .33, 6)); return g; },
  post: () => { const g = grp(shop(0xffe08a, 0x3a5a9a, C.yellow), at(box(.16, .16, .03, 0x3a5a9a, 0), .28, .48, .37), at(cyl(.05, .05, .02, C.yellow, 10, 0), .28, .48, .39)); g.add(at(sign("POST", 0x3a5a9a, "#ffd66b"), 0, .54, .357)); [-.1, .04].forEach(x => g.add(at(box(.09, .06, .006, C.white, 0), x, .25, .372), at(roof(.04, .03, 0xe0e0ea, 0, 3), x, .265, .376))); return g; },
  foodtruck: () => { const g = grp(at(box(.75, .4, .4, C.white), 0, .26, 0), at(box(.25, .28, .4, C.coral, 0), .5, .2, 0), at(box(.4, .14, .02, 0x3a3a48, 0), -.05, .34, .21), at(box(.5, .04, .1, C.yellow, 0), -.05, .25, .24), at(box(.6, .06, .12, C.pink, 0), -.05, .5, .26));
    [[-.25, .2], [.25, .2], [-.25, -.2], [.4, -.2], [.4, .2], [-.25, -.2]].forEach(([x, z]) => { const w = cyl(.08, .08, .05, 0x2a2a35, 10, 0); w.rotation.x = Math.PI / 2; w.position.set(x, .08, z); g.add(w); }); g.add(at(box(.03, .1, .03, 0x3a3a48, 0), -.05, .58, .05), at(sign("SNACKS", 0xe86f3a, "#fff", .42), -.05, .67, .05), grp(ball(.03, 0xd89a52, -.15, .3, .27, 1), at(cyl(.032, .032, .01, 0x6a3a1a, 8, 0), -.15, .29, .27)), at(cyl(.02, .02, .05, C.red, 8, 0), .02, .29, .27)); return g; },
  music: () => { const g = grp(shop(0xe8dcff, C.purple, C.pink), at(cyl(.06, .06, .03, 0x2a2a35, 10, 0), .3, .78, .25), at(box(.025, .22, .025, 0x2a2a35, 0), .35, .88, .25)); g.add(at(sign("MUSIK", 0x6a3aa8), 0, .54, .357), at(box(.52, .02, .07, C.wood, 0), 0, .2, .395)); { const gt = grp(ball(.035, 0xc87a3a, 0, .24, .4, 1), ball(.026, 0xc87a3a, 0, .285, .4, 1), at(box(.012, .09, .008, 0x5a3a20, 0), 0, .34, .4)); gt.position.x = -.12; g.add(gt); } [.05, .15].forEach((x, k) => g.add(ball(.014, 0x2a2a35, x, .24 + k * .03, .4), at(box(.004, .05, .004, 0x2a2a35, 0), x + .012, .26 + k * .03, .4))); return g; },
  // ---------- neue Pflanzen ----------
  lavender: () => { const g = new THREE.Group(); for (let k = 0; k < 7; k++) { const a = k * 2.4, r = .1 + (k % 3) * .1; g.add(at(cyl(.012, .012, .3, C.leaf, 4, 0), Math.cos(a) * r, .15, Math.sin(a) * r)); const f = ball(.04, 0x9b7fd4, Math.cos(a) * r, .34, Math.sin(a) * r); f.scale.y = 2; g.add(f); } return g; },
  fern: () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const l = box(.08, .02, .45, 0x5fae66, 0); l.position.set(0, .12, 0); l.rotation.set(-.6, k / 6 * Math.PI * 2, 0); const p = new THREE.Group(); p.rotation.y = k / 6 * Math.PI * 2; l.rotation.set(-.5, 0, 0); l.position.set(0, .12, .18); p.add(l); g.add(p); } return g; },
  birch: () => grp(cyl(.05, .07, .7, 0xf4f1ea, 6), at(box(.06, .04, .06, 0x3a3a48, 0), .02, .3, .04), at(box(.06, .04, .06, 0x3a3a48, 0), -.02, .5, -.03), ball(.26, 0x9fd46a, 0, .82, 0), ball(.17, 0xb8e07a, .1, 1.0, .05)),
  rosebush: () => grp(ball(.28, 0x4f9a5a, 0, .24, 0), ball(.05, C.red, .15, .4, .15), ball(.05, C.red, -.18, .3, .14), ball(.05, C.pink, 0, .48, -.1), ball(.05, C.red, .2, .25, -.12), ball(.05, C.pink, -.1, .38, .2)),
  bamboo: () => { const g = new THREE.Group(); [[-.12, 0, 1], [.1, .08, .85], [0, -.12, 1.05], [.15, -.1, .7]].forEach(([x, z, h]) => { g.add(at(cyl(.035, .035, h, 0x8cc06a, 6, 0), x, h / 2, z)); for (let k = 1; k < 4; k++) g.add(at(cyl(.042, .042, .025, 0x6f9f55, 6, 0), x, h * k / 4, z)); const l = box(.15, .01, .05, 0x7fcf5f, 0); l.position.set(x + .07, h * .8, z); l.rotation.z = .4; g.add(l); }); return g; },
  oak: () => grp(cyl(.12, .17, .55, C.wood, 7), ball(.5, 0x5fae5a, 0, .85, 0, 1), ball(.33, 0x74c162, .25, 1.05, .1, 1), ball(.3, 0x6bb85f, -.28, .95, -.1, 1)),
  // ---------- neue Deko ----------
  birdhouse: () => grp(cyl(.025, .025, .55, C.wood, 6), at(box(.2, .2, .18, C.coral, 0), 0, .62, 0), roof(.18, .13, C.wood, .79), at(cyl(.035, .035, .02, 0x3a3a48, 8, 0), 0, .64, .09)),
  planter: () => grp(cyl(.24, .19, .26, 0xc9825a, 8), ball(.2, C.leaf, 0, .3, 0), ball(.06, C.pink, .1, .45, .05), ball(.06, C.yellow, -.1, .42, .08), ball(.06, C.white, 0, .48, -.1)),
  signpost: () => grp(cyl(.03, .03, .8, C.wood, 6), at(box(.4, .1, .03, 0xe0c08a, 0), .1, .7, 0), at(box(.36, .1, .03, 0xe0c08a, 0), -.1, .52, .01)),
  beehive: () => grp(cyl(.03, .03, .2, C.wood, 6), at(cyl(.2, .22, .12, 0xf2c14e, 10, 0), 0, .26, 0), at(cyl(.18, .2, .12, 0xe8b23e, 10, 0), 0, .38, 0), at(cyl(.12, .17, .12, 0xf2c14e, 10, 0), 0, .5, 0), ball(.05, 0x3a3a48, 0, .28, .19), ball(.03, C.yellow, .3, .5, .1)),
  scarecrow: () => grp(cyl(.03, .03, .75, C.wood, 6), at(box(.6, .04, .04, C.wood, 0), 0, .55, 0), at(box(.3, .3, .16, 0x7aa0d4, 0), 0, .52, 0), ball(.11, 0xf2e2b0, 0, .8, 0), at(cyl(.2, .2, .02, 0xd9b26a, 10, 0), 0, .86, 0), at(cyl(.09, .11, .12, 0xd9b26a, 10, 0), 0, .92, 0)),
  rocks: () => { const g = new THREE.Group(); [[0, 0, .25], [.25, .1, .15], [-.2, .15, .12]].forEach(([x, z, r]) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M(C.rock)); m.position.set(x, r * .55, z); m.scale.y = .7; g.add(m); }); return g; },
  stump: () => grp(cyl(.22, .26, .2, C.wood, 10), at(cyl(.2, .2, .01, 0xe8c99a, 10, 0), 0, .205, 0), ball(.05, C.red, .12, .22, .1)),
  hay: () => { const g = new THREE.Group(); const h = cyl(.22, .22, .42, 0xe8cc7a, 12, 0); h.rotation.z = Math.PI / 2; h.position.y = .22; g.add(h); const h2 = h.clone(); h2.position.set(0, .22, -.42); g.add(h2); return g; },
  rosearch: () => { const g = grp(at(box(.04, .7, .04, C.white, 0), -.3, .35, 0), at(box(.04, .7, .04, C.white, 0), .3, .35, 0)); const a = new THREE.Mesh(new THREE.TorusGeometry(.3, .025, 6, 16, Math.PI), M(C.white)); a.position.y = .7; g.add(a);
    for (let k = 0; k < 9; k++) { const t = k / 8 * Math.PI; g.add(ball(.05, k % 2 ? C.pink : C.red, Math.cos(t) * .3, .7 + Math.sin(t) * .3, 0)); g.add(ball(.05, C.leaf, -.3 + (k % 2) * .6, .1 + k * .07, .03)); } return g; },
  gardentable: () => grp(cyl(.25, .25, .03, C.white, 12, .38), cyl(.03, .03, .38, C.white, 6), at(cyl(.12, .12, .03, C.coral, 10, 0), -.38, .22, 0), at(box(.03, .22, .03, C.white, 0), -.38, .11, 0), at(cyl(.12, .12, .03, C.coral, 10, 0), .38, .22, 0), at(box(.03, .22, .03, C.white, 0), .38, .11, 0), ball(.05, C.yellow, .05, .43, 0)),
  // ---------- neues Besonderes ----------
  gazebo: () => { const g = grp(cyl(.46, .48, .08, C.stone, 8), roof(.55, .32, C.white, .85, 8), at(ball(.05, C.yellow, 0, 0, 0), 0, 1.03, 0));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(at(cyl(.025, .025, .62, C.white, 6, 0), Math.cos(a) * .4, .39, Math.sin(a) * .4)); } return g; },
  carousel: () => { const g = grp(cyl(.46, .48, .08, C.pink, 12), at(cyl(.05, .05, .7, C.yellow, 8, 0), 0, .4, 0)); const top = roof(.52, .3, C.white, .88, 12); g.add(top);
    const ring = new THREE.Group(); ring.userData.spinY = 1; g.add(ring);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, x = Math.cos(a) * .33, z = Math.sin(a) * .33; ring.add(at(cyl(.012, .012, .62, C.yellow, 4, 0), x, .42, z)); const h = grp(box(.08, .1, .2, [C.white, C.mint, C.yellow][k % 3], 0), at(box(.06, .1, .06, [C.white, C.mint, C.yellow][k % 3], 0), 0, .08, .08)); h.position.set(x, .3, z); h.rotation.y = -a; ring.add(h); }
    return g; },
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
  lilypond: () => pond(true),
  // ---- neue Gebäude ----
  watermill: () => { const g = grp(box(.62, .5, .55, 0xd9c9a8), roof(.55, .34, 0x9a5a3a, .67), rbox(.14, .22, .02, C.wood, -.1, .11, .28), rbox(.12, .1, .02, C.win, .14, .3, .28), rbox(.1, .3, .1, 0x9a8a80, -.18, .72, -.1));
    const ch = new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .55), waterMat); ch.position.set(.44, .03, 0); g.add(ch);
    const wh = new THREE.Group(); wh.position.set(.42, .26, 0); wh.rotation.y = Math.PI / 2; wh.userData.spin = true; wh.add(new THREE.Mesh(new THREE.TorusGeometry(.22, .025, 6, 18), M(C.wood)));
    for (let k = 0; k < 8; k++) { const p = rbox(.06, .44, .1, 0x8a5f40, 0, 0, 0); p.rotation.z = k * Math.PI / 8; wh.add(p); } g.add(wh); return g; },
  zenhouse: () => { const g = grp(box(.72, .06, .6, 0x8a6a4a, .03), at(box(.62, .32, .5, 0xf4ecd8, 0), 0, .22, 0)); for (let k = 0; k < 4; k++) g.add(rbox(.02, .32, .02, 0x6a4a30, -.27 + k * .18, .22, .255), rbox(.14, .2, .005, 0xfffaf0, -.18 + k * .18 - .09 + .09, .24, .253));
    g.add(at(box(.86, .05, .74, 0x3a3a48, 0), 0, .41, 0), roof(.5, .22, 0x4a4e5a, .55), rbox(.3, .015, .14, 0xe8e0c8, -.2, .015, .4));
    for (let k = 0; k < 3; k++) g.add(at(ball(.05, C.rock, 0, 0, 0), -.32 + k * .08, .03, .45)); for (let k = 0; k < 4; k++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(.04 + k * .025, .004, 4, 18, Math.PI), M(0xd9d0b8)), -.2, .016, .4)); g.children.slice(-4).forEach(o => o.rotation.x = -Math.PI / 2); return g; },
  ruin: () => { const g = new THREE.Group(); [[-.3, -.25, .7], [.3, -.25, .45], [-.3, .25, .35], [.05, -.25, .55]].forEach(([x, z, h], k) => { g.add(rbox(.16, h, .16, 0xb8b0a0, x, h / 2, z)); g.add(rbox(.2, .05, .2, 0xa8a090, x, h + .025, z)); });
    g.add(rbox(.6, .25, .08, 0xb8b0a0, 0, .125, -.25), rbox(.2, .3, .09, 0xb8b0a0, -.18, .4, -.25)); const arch = new THREE.Mesh(new THREE.TorusGeometry(.13, .04, 6, 12, Math.PI), M(0xb8b0a0)); arch.position.set(.17, .45, -.25); g.add(arch);
    for (let k = 0; k < 14; k++) { const lf = ball(.035, k % 3 ? 0x4a8a3a : 0x6aa85a, -.36 + rnd(k) * .1, .1 + rnd(k + 3) * .55, -.18 + rnd(k + 5) * .1); lf.scale.set(1, 1, .5); g.add(lf); }
    for (let k = 0; k < 5; k++) g.add(at(new THREE.Mesh(new THREE.DodecahedronGeometry(.05 + rnd(k) * .03, 0), M(0xa8a090)), (rnd(k + 9) - .5) * .7, .03, (rnd(k + 2) - .2) * .5)); return g; },
  glassdome: () => { const g = grp(cyl(.46, .48, .06, C.stone, 16)); const d = new THREE.Mesh(new THREE.SphereGeometry(.44, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcfeaf5, transparent: true, opacity: .35, roughness: .1, metalness: .2, side: THREE.DoubleSide })); d.position.y = .06; g.add(d);
    const fr = new THREE.Mesh(new THREE.SphereGeometry(.445, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })); fr.position.y = .06; g.add(fr);
    [[-.18, 0, .3], [.15, .1, .38], [0, -.18, .26], [.2, -.12, .2]].forEach(([x, z, h], k) => { g.add(at(cyl(.015, .02, h, 0x7a5a3a, 5, 0), x, .06 + h / 2, z), ball(.1, [C.leaf, 0x5aa86a, C.pink, 0x6aa85a][k], x, .06 + h + .04, z)); });
    g.add(rbox(.12, .2, .02, C.wood, 0, .16, .43)); return g; },
  stilthouse: () => { const g = new THREE.Group(); [[-.25, -.2], [.25, -.2], [-.25, .2], [.25, .2]].forEach(([x, z]) => g.add(at(cyl(.025, .025, .35, 0x7a5a3a, 6, 0), x, .175, z)));
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, .04, 20), waterMat); w.position.y = .02; g.add(w);
    g.add(rbox(.7, .04, .55, C.wood, 0, .37, 0), rbox(.55, .3, .42, 0xc9a37a, 0, .54, 0), roof(.48, .3, 0xd9b45a, .84), rbox(.1, .18, .02, 0x6a4a30, 0, .48, .215), rbox(.1, .08, .02, C.win, -.18, .58, .215));
    for (let k = 0; k < 4; k++) g.add(rbox(.12, .02, .06, C.wood, 0, .08 + k * .085, .32 + k * .035)); return g; },
  smithy: () => { const g = front(shop(0xd8c8b0, 0x5a5a68, 0x8a8a98), "SCHMIEDE", 0x4a4a58); const fire = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), glowMat(0xff7a2a)); fire.position.set(-.18, .12, .45); fire.userData.flame = 1; g.add(fire);
    g.add(rbox(.18, .08, .14, 0x6a6a78, -.18, .04, .45), rbox(.12, .05, .06, 0x3a3a48, .16, .12, .45), rbox(.05, .1, .05, 0x3a3a48, .16, .05, .45), rbox(.03, .14, .03, 0x9a9aa8, .25, .16, .48)); return g; },
  booktower: () => { const g = new THREE.Group(); const cols = [C.coral, C.blue, C.mint, C.yellow, C.purple, 0x8a5a3a, C.pink];
    for (let k = 0; k < 9; k++) { const b = rbox(.5 - k * .03, .1, .36 - k * .015, cols[k % cols.length], (rnd(k) - .5) * .05, .05 + k * .1, (rnd(k + 2) - .5) * .04); b.rotation.y = (rnd(k + 5) - .5) * .4; g.add(b); g.add(rbox(.48 - k * .03, .07, .005, 0xfffaf0, b.position.x, b.position.y, b.position.z + .18 - k * .007)); }
    g.add(rbox(.12, .2, .02, C.wood, 0, .1, .19), rbox(.1, .08, .02, C.win, -.14, .45, .16), rbox(.1, .08, .02, C.win, .1, .65, .14), roof(.2, .2, C.coral, 1.0, 6)); return g; },
  firestation: () => { const g = grp(box(.86, .45, .55, 0xd94a3a), at(box(.9, .05, .6, 0xf4f4f4, 0), 0, .47, 0), rbox(.3, .32, .02, 0xf4f4f4, -.2, .16, .28), rbox(.26, .28, .02, 0x6a6a78, -.2, .14, .285));
    for (let k = 0; k < 4; k++) g.add(rbox(.26, .006, .025, 0xb8b8c8, -.2, .04 + k * .07, .3)); g.add(rbox(.12, .2, .02, C.wood, .24, .1, .28), rbox(.12, .08, .02, C.win, .24, .34, .28), rbox(.12, .22, .12, 0xd94a3a, .3, .6, -.15), rbox(.06, .06, .02, 0xffffff, .3, .64, -.08));
    const car = makeCar(0xd94a3a); car.scale.setScalar(1.3); car.position.set(-.2, 0, .55); car.rotation.y = 0; g.add(car); const bl = ball(.025, 0x6ab0ff, -.2, .22, .55); bl.material = glowMat(0x6ab0ff); bl.userData.blink = 1; g.add(bl); return g; },
  chapel: () => { const g = grp(box(.42, .42, .62, 0xf4ecd8), at(box(.48, .03, .7, 0xe0d6c0, 0), 0, .43, 0)); const r = roof(.42, .3, 0x6a5a5a, .58); r.scale.z = 1.5; g.add(r);
    g.add(rbox(.2, .5, .2, 0xf4ecd8, 0, .25, .38), roof(.17, .3, 0x6a5a5a, .65), rbox(.1, .18, .02, C.wood, 0, .09, .485), rbox(.1, .14, .02, 0x9ad8f2, 0, .4, .485), rbox(.02, .12, .02, 0xd9c27a, 0, .86, .38), rbox(.07, .02, .02, 0xd9c27a, 0, .89, .38));
    const bell = new THREE.Group(); bell.position.set(0, .56, .38); bell.add(at(new THREE.Mesh(new THREE.ConeGeometry(.05, .07, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xd9b84a, metalness: .6, roughness: .3, side: THREE.DoubleSide })), 0, -.03, 0)); bell.userData.bell = 1; g.add(bell);
    [-.15, 0, .15].forEach(z => [-.215, .215].forEach(x => g.add(rbox(.005, .14, .07, 0x9ad8f2, x, .26, z)))); return g; },
  apiary: () => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const x = -.3 + (k % 2) * .5, z = -.2 + Math.floor(k / 2) * .4; g.add(rbox(.18, .2, .16, [0xf2c14e, 0xffffff, 0x9ad8c0, 0xf4a6b8][k], x, .14, z), rbox(.21, .03, .19, 0xb8743a, x, .255, z), rbox(.03, .04, .14, C.wood, x - .06, .02, z), rbox(.03, .04, .14, C.wood, x + .06, .02, z), rbox(.05, .015, .005, 0x3a3a48, x, .07, z + .082)); }
    for (let k = 0; k < 10; k++) g.add(at(ball(.03, [C.purple, C.yellow, C.pink][k % 3], 0, 0, 0), (rnd(k) - .5) * .9, .03, .38 + rnd(k + 1) * .05));
    for (let k = 0; k < 8; k++) { const b = grp(ball(.018, C.yellow, 0, 0, 0, 1), rbox(.006, .03, .006, 0x3a3a48, 0, 0, 0)); b.userData.bee = k; g.add(b); } return g; },
  // ---- neue Pflanzen ----
  bonsai: () => { const g = grp(rbox(.26, .08, .18, 0x5a7aa8, 0, .04, 0)); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.015, .03, .2, 6), M(0x7a5a3a)); tr.position.set(.02, .17, 0); tr.rotation.z = -.4; g.add(tr);
    g.add(at(ball(.08, 0x4a8a3a, 0, 0, 0), .07, .27, 0), at(ball(.06, 0x5a9a4a, 0, 0, 0), -.06, .23, .02), at(ball(.05, 0x4a8a3a, 0, 0, 0), .0, .32, -.03)); g.children.slice(-3).forEach(o => o.scale.y = .55); return g; },
  pricklypear: () => { const g = new THREE.Group(); const pad = (x, y, z, r, s = 1) => { const p = ball(.07 * s, 0x6aa85a, x, y, z); p.scale.set(1, 1.3, .35); p.rotation.z = r; return p; };
    g.add(pad(0, .09, 0, 0, 1.2), pad(-.07, .22, 0, .5), pad(.07, .23, 0, -.5), pad(-.1, .34, .01, .3, .8), pad(.0, .34, 0, 0, .9)); [[-.1, .43], [0, .45], [.1, .32]].forEach(([x, y], k) => g.add(ball(.025, [C.yellow, C.pink, 0xff8a5a][k], x, y, .02)));
    return g; },
  vinewall: () => { const g = grp(rbox(.86, .5, .08, 0xd9c9a8, 0, .25, 0)); for (let k = 0; k < 40; k++) { const x = (rnd(k) - .5) * .8, y = .03 + rnd(k + 9) * (.25 + (.5 - Math.abs(x)) * .55); const lf = ball(.04, SEASON === "autumn" ? [0xd9603a, 0xe8903a, 0xb8402a][k % 3] : [0x4a8a3a, 0x5aa04a, 0x3a7a3a][k % 3], x, y, .05); lf.scale.set(1, 1, .4); g.add(lf); }
    for (let k = 0; k < 6; k++) g.add(ball(.02, 0x5a3a7a, (rnd(k + 30) - .5) * .5, .1 + rnd(k + 31) * .2, .07)); return g; },
  frogpond: () => { const g = pond(true); for (let k = 0; k < 3; k++) { const f = grp(ball(.04, 0x6ab84a, 0, .04, 0, 1), ball(.015, 0xffffff, -.018, .07, .025, 1), ball(.015, 0xffffff, .018, .07, .025, 1)); f.position.set(Math.cos(k * 2.1) * .2, .03, Math.sin(k * 2.1) * .16); f.userData.frog = k; g.add(f); } return g; },
  bamboogrove: () => { const g = new THREE.Group(); for (let k = 0; k < 9; k++) { const x = (rnd(k) - .5) * .7, z = (rnd(k + 4) - .5) * .7, h = .45 + rnd(k + 8) * .6; g.add(at(cyl(.018, .022, h, 0x8ab84a, 6, 0), x, h / 2, z));
    for (let j = 1; j < 4; j++) g.add(at(cyl(.024, .024, .012, 0x6a9a3a, 6, 0), x, h * j / 4, z)); for (let j = 0; j < 3; j++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(.025, .14, 3), M(0x5a9a3a)); lf.position.set(x + (j - 1) * .05, h - j * .06, z); lf.rotation.z = (j - 1) * 1.1; g.add(lf); } } return g; },
  cypress: () => { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .03, 16), waterMat); w.position.y = .015; g.add(w);
    for (let k = 0; k < 5; k++) { const a = k * 1.25; g.add(at(new THREE.Mesh(new THREE.ConeGeometry(.025, .08, 5), M(0x7a5a3a)), Math.cos(a) * .2, .04, Math.sin(a) * .2)); }
    g.add(at(cyl(.035, .07, .3, 0x7a5a3a, 6, 0), 0, .15, 0)); [[.3, .2], [.22, .45], [.15, .65]].forEach(([r, y]) => g.add(at(new THREE.Mesh(new THREE.ConeGeometry(r, .32, 7), M(SEASON === "autumn" ? 0xc8703a : 0x4a7a4a)), 0, y, 0))); return g; },
  wildhill: () => { const g = new THREE.Group(); const h = ball(.42, 0x8ac85a, 0, -.12, 0); h.scale.set(1, .5, 1); g.add(h); const cols = [C.yellow, C.pink, C.white, C.purple, 0xff7a5a, 0x7ab0ff];
    for (let k = 0; k < 34; k++) { const a = rnd(k) * Math.PI * 2, r = rnd(k + 3) * .36, y = Math.sqrt(Math.max(0, .42 * .42 - r * r)) * .5 - .12; g.add(at(cyl(.004, .004, .06, C.leaf, 3, 0), Math.cos(a) * r, y + .03, Math.sin(a) * r), ball(.022, cols[k % 6], Math.cos(a) * r, y + .065, Math.sin(a) * r)); } return g; },
  // ---- neue Deko ----
  pingpong: () => { const g = grp(rbox(.5, .03, .3, 0x3a8a5a, 0, .2, 0), rbox(.5, .004, .005, 0xffffff, 0, .216, 0), rbox(.005, .05, .3, 0xffffff, 0, .24, 0)); [[-.2, -.12], [.2, -.12], [-.2, .12], [.2, .12]].forEach(([x, z]) => g.add(rbox(.02, .2, .02, 0x3a3a48, x, .1, z)));
    g.add(ball(.012, 0xffffff, .1, .3, .05), at(cyl(.035, .035, .01, C.red, 10, 0), -.27, .22, .05)); return g; },
  hoop: () => { const g = grp(rbox(.03, .6, .03, 0x6a6a78, 0, .3, -.1), rbox(.2, .14, .01, 0xffffff, 0, .6, -.08)); const ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .006, 5, 14), M(0xff7a2a)); ring.rotation.x = Math.PI / 2; ring.position.set(0, .55, -.02); g.add(ring);
    g.add(ball(.04, 0xff8a3a, .12, .04, .12)); return g; },
  boatdock: () => { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, .03, 20), waterMat); w.position.y = .015; w.scale.z = .9; g.add(w);
    g.add(rbox(.14, .025, .6, C.wood, -.2, .07, 0)); for (let k = 0; k < 3; k++) g.add(at(cyl(.015, .015, .12, 0x7a5a3a, 5, 0), -.27, .05, -.25 + k * .25), at(cyl(.015, .015, .12, 0x7a5a3a, 5, 0), -.13, .05, -.25 + k * .25));
    const boat = new THREE.Group(); boat.add(rbox(.12, .05, .3, 0xd9603a, 0, .05, 0), rbox(.1, .015, .02, C.wood, 0, .08, 0)); const oar = rbox(.3, .01, .02, C.wood, 0, .085, .05); oar.rotation.y = .3; boat.add(oar); boat.position.set(.12, 0, .05); boat.userData.bob = 1; g.add(boat); return g; },
  lightpavilion: () => { const g = grp(cyl(.42, .44, .05, 0xd9c9a8, 8)); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.add(at(cyl(.018, .018, .5, 0xffffff, 6, 0), Math.cos(a) * .36, .3, Math.sin(a) * .36)); }
    const r = roof(.48, .25, 0xf4f4f4, .67, 6); g.add(r); for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 4), glowMat([0xffe08a, 0xffb0c8, 0xa8e0ff][k % 3])); b.position.set(Math.cos(a) * .38, .5 - Math.abs(Math.sin(k * 1.7)) * .03, Math.sin(a) * .38); b.userData.glow = 1; g.add(b); }
    g.add(rbox(.24, .05, .1, C.wood, 0, .14, 0), rbox(.04, .14, .1, C.wood, -.1, .07, 0), rbox(.04, .14, .1, C.wood, .1, .07, 0)); return g; },
  phonebooth: () => { const g = grp(rbox(.2, .5, .2, 0xd93a3a, 0, .25, 0), rbox(.22, .04, .22, 0xc02a2a, 0, .52, 0), rbox(.15, .32, .005, 0xcfeaf5, 0, .27, .101), rbox(.15, .04, .005, 0xffffff, 0, .47, .102));
    for (let k = 0; k < 3; k++) g.add(rbox(.15, .006, .006, 0xc02a2a, 0, .16 + k * .09, .104)); return g; },
  xmashut: () => { const g = grp(box(.5, .3, .35, 0x9a6a43), at(box(.52, .04, .2, 0xf4f4f4, 0), 0, .2, .2)); const r = roof(.42, .22, 0x6a3a2a, .42); r.scale.z = .9; g.add(r); g.add(rbox(.5, .02, .4, 0xffffff, 0, .54, 0));
    for (let k = 0; k < 12; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.012, 5, 4), glowMat([0xffd66b, 0xff6a5a, 0x6ad86a][k % 3])); b.position.set(-.24 + k * .044, .31 - Math.sin(k * .52) * .02, .19); b.userData.glow = 1; g.add(b); }
    g.add(rbox(.42, .04, .1, 0x7a5a3a, 0, .15, .2), at(cyl(.025, .02, .05, 0xc02a2a, 8, 0), -.12, .19, .2), at(cyl(.025, .02, .05, 0xc02a2a, 8, 0), .02, .19, .2), at(ball(.03, 0xb8743a, 0, 0, 0), .14, .19, .2));
    const tr = new THREE.Mesh(new THREE.ConeGeometry(.08, .22, 7), M(0x3a7a4a)); tr.position.set(.32, .11, .1); g.add(tr); g.add(ball(.02, C.yellow, .32, .24, .1)); return g; },

  willow: () => { const g = grp(cyl(.07, .1, .5, C.wood, 6)); const top = ball(.36, 0x9fd07a, 0, .68, 0, 1); top.scale.y = .8; g.add(top); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(at(box(.05, .35, .05, 0x8cc46a, 0), Math.cos(a) * .3, .45, Math.sin(a) * .3)); } return g; },
  snowpine: () => grp(cyl(.06, .08, .25, C.wood, 6), roof(.34, .42, 0x4f9a5a, .42, 7), roof(.3, .12, C.white, .58, 7), roof(.25, .36, 0x5fae66, .7, 7), roof(.19, .16, C.white, .86, 7)),
  // ---------- Häuser ----------
  cottage: () => grp(box(.6, .4, .55, 0xc89f72), roof(.5, .32, 0x8a5a3a, .56), at(box(.08, .25, .08, 0x9a8a80, 0), .16, .68, -.08), at(box(.12, .2, .02, 0x6a4a2a, 0), 0, .1, .28)),
  villa: () => grp(box(.8, .75, .6, 0xdbe6ff), roof(.64, .35, C.blue, .93), at(box(.16, .26, .02, C.wood, 0), 0, .13, .31), at(box(.16, .14, .02, C.win, 0), -.22, .52, .31), at(box(.16, .14, .02, C.win, 0), .22, .52, .31), at(box(.16, .14, .02, C.win, 0), .22, .22, .31)),
  barn: () => grp(box(.8, .55, .6, 0xd65f5f), roof(.62, .4, 0x8a3a3a, .75), at(box(.3, .32, .02, C.white, 0), 0, .16, .31), at(box(.05, .32, .025, 0xd65f5f, 0), 0, .16, .32)),
  apartment: () => { const g = grp(box(.62, 1.25, .62, 0xffd9c4), box(.66, .06, .66, 0xe8b89e, 1.28)); for (let r = 0; r < 4; r++) for (let c = -1; c <= 1; c += 2) g.add(at(box(.14, .14, .02, C.win, 0), c * .14, .25 + r * .27, .32)); return g; },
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
  pizza: () => { const y = shelfY(); const pz = at(cyl(.08, .08, .012, 0xf0b060, 12, 0), 0, y + .01, .4); const t = grp(pz); [[-.03, .02], [.03, -.01], [0, .04], [.04, .03], [-.02, -.03]].forEach(([a, b]) => t.add(at(cyl(.014, .014, .006, C.red, 6, 0), a, y + .019, .4 + b)));
    return front(grp(shop(C.cream, C.red, C.leaf), at(cyl(.08, .08, .02, 0xf0b060, 10, 0), 0, .85, .2)), "PIZZA", 0xc84a3a, [t]); },
  toys: () => { const y = shelfY(); const teddy = grp(ball(.03, 0xc08a50, -.14, y + .03, .395), ball(.022, 0xc08a50, -.14, y + .07, .395), ball(.009, 0xc08a50, -.155, y + .088, .395), ball(.009, 0xc08a50, -.125, y + .088, .395));
    const blocks = grp(at(box(.03, .03, .03, C.red, 0), .02, y + .015, .395), at(box(.03, .03, .03, C.blue, 0), .055, y + .015, .395), at(box(.03, .03, .03, C.yellow, 0), .037, y + .045, .395));
    return front(grp(shop(0xfff3b0, C.purple, C.blue), ball(.07, C.red, -.28, .07, .5), ball(.06, C.blue, .28, .06, .5)), "SPIELZEUG", 0x8a5ac8, [teddy, blocks, ball(.025, C.mint, .17, y + .025, .395)]); },
  teahouse: () => { const g = grp(box(.7, .45, .6, 0xf6efe0), roof(.6, .2, 0x4f9a5a, .55, 4), roof(.42, .2, 0x4f9a5a, .72, 4), at(box(.2, .26, .02, C.wood, 0), 0, .13, .31), at(sign("TEEHAUS", 0x3f7a4a), 0, .37, .305));
    [-.26, .26].forEach(x => { const l = ball(.04, 0xe8503a, x, .32, .34, 1); l.scale.y = 1.3; l.material = glowMat(0xe8603a); l.userData.glow = 1; g.add(l); });
    g.add(grp(ball(.035, 0xe8eef0, .2, .06, .4, 1), at(cyl(.008, .008, .03, 0xe8eef0, 5, 0), .24, .07, .4))); return g; },
  greenhouse: () => { const glass = new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: .55, flatShading: true }); const b = new THREE.Mesh(new THREE.BoxGeometry(.8, .45, .6), glass); b.position.y = .225; const r = new THREE.Mesh(new THREE.ConeGeometry(.56, .25, 4), glass); r.position.y = .57; r.rotation.y = Math.PI / 4; return grp(b, r, ball(.1, C.leaf, -.2, .12, 0), ball(.12, C.leaf2, .15, .14, .05), ball(.05, C.pink, .15, .26, .1)); },
  market: () => { const g = grp(box(.8, .3, .45, C.wood), at(box(.05, .45, .05, C.wood, 0), -.37, .52, -.2), at(box(.05, .45, .05, C.wood, 0), .37, .52, -.2)); const a = box(.9, .04, .55, C.coral, .78); a.rotation.x = -.2; g.add(a); [C.red, C.yellow, 0xf09a3a, C.leaf].forEach((c, k) => g.add(ball(.06, c, -.27 + k * .18, .34, .1))); g.add(at(sign("MARKT", 0x3f8a4a), 0, .6, .12)); g.add(at(box(.03, .3, .03, C.wood, 0), .36, .15, .42), at(sign("PFLANZEN", 0x3f8a4a, "#fff", .32), .36, .34, .44), at(potM(), -.3, .05, .42), ball(.06, C.leaf, -.3, .14, .42), at(potM(0xa86a4a), -.15, .05, .44), ball(.05, C.pink, -.15, .13, .44)); return g; },
  // ---------- Deko ----------
  lantern: () => { const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(.08, 1), new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xffc94a, emissiveIntensity: .8 })); lamp.position.y = .62; lamp.userData.glow = 1; return grp(cyl(.025, .035, .6, 0x4a4a5a, 6), lamp, roof(.09, .08, 0x4a4a5a, .72, 6)); },
  fence: () => { const g = grp(at(box(.9, .04, .03, C.white, 0), 0, .2, 0), at(box(.9, .04, .03, C.white, 0), 0, .1, 0)); for (let k = 0; k < 5; k++) g.add(at(box(.05, .3, .04, C.white, 0), -.4 + k * .2, .15, 0)); return g; },
  campfire: () => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const l = cyl(.035, .035, .4, C.wood, 6, 0); l.rotation.z = Math.PI / 2; l.rotation.y = k * Math.PI / 3; l.position.y = .04; g.add(l); } const f = new THREE.Mesh(new THREE.ConeGeometry(.1, .25, 6), new THREE.MeshStandardMaterial({ color: 0xff9a3a, emissive: 0xff6a00, emissiveIntensity: .7, flatShading: true })); f.position.y = .17; f.userData.glow = 1; f.userData.flame = 1; g.add(f); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.add(ball(.05, C.rock, Math.cos(a) * .25, .03, Math.sin(a) * .25)); } return g; },
  umbrella: () => { const top = roof(.4, .15, C.red, .55, 8); return grp(cyl(.02, .02, .55, C.white, 6), top, at(box(.4, .03, .22, C.blue, 0), .15, .02, .2)); },
  snowman: () => grp(ball(.2, C.white, 0, .18, 0, 1), ball(.15, C.white, 0, .45, 0, 1), ball(.11, C.white, 0, .65, 0, 1), at(roof(.025, .12, 0xf09a3a, 0, 6), 0, .66, .14), cyl(.1, .1, .12, 0x333344, 8, .8), ball(.02, 0x333344, -.04, .69, .1), ball(.02, 0x333344, .04, .69, .1)),
  picnic: () => grp(box(.7, .02, .55, C.red, .01), at(box(.12, .02, .55, C.white, 0), -.12, .02, 0), at(box(.12, .02, .55, C.white, 0), .2, .02, 0), at(box(.2, .12, .15, 0xc89f72, 0), .1, .08, .05), ball(.05, C.red, -.18, .05, .12)),
  swing: () => { const g = grp(at(box(.05, .6, .05, C.wood, 0), -.3, .3, 0), at(box(.05, .6, .05, C.wood, 0), .3, .3, 0), at(box(.7, .05, .05, C.wood, 0), 0, .6, 0), at(box(.25, .03, .12, C.coral, 0), 0, .18, 0)); [-.1, .1].forEach(x => g.add(at(box(.01, .42, .01, 0x888888, 0), x, .39, 0))); return g; },
  mailbox: () => grp(cyl(.025, .025, .35, C.wood, 6), at(box(.14, .12, .22, C.blue, 0), 0, .4, 0), at(box(.02, .08, .04, C.red, 0), .08, .45, -.06)),
  statue: () => grp(box(.3, .25, .3, C.stone, .125), ball(.11, 0xd9d3ca, 0, .55, 0, 1), cyl(.1, .13, .25, 0xd9d3ca, 8, .37)),
  well: () => grp(cyl(.22, .24, .25, C.stone, 10), cyl(.18, .18, .02, C.win, 10, .25), at(box(.04, .45, .04, C.wood, 0), -.2, .45, 0), at(box(.04, .45, .04, C.wood, 0), .2, .45, 0), roof(.3, .2, C.coral, .76)),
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
const TOPS = { coral: C.coral, blue: C.blue, mint: C.mint, yellow: C.yellow, purple: C.purple, pink: C.pink, black: 0x3a3a48, white: 0xf7f7f7, green: 0x6fbf5a,
  denim: 0x4a6a9a, navy: 0x2f3a6a, khaki: 0xc9b48a, grey: 0x9aa0ad, brown: 0x8a5a3e, red: 0xd9545f, beige: 0xeadcc4, lilac: 0xcbb6ea, sage: 0x9fbf98, cream: 0xf6ecd8 };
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
const sm = (c) => mats["s" + c] || (mats["s" + c] = new THREE.MeshStandardMaterial({ color: c, roughness: .8 })); // weich schattiert für Figuren
const sball = (r, c, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), sm(c)); m.position.set(x, y, z); return m; };
const scyl = (rt, rb, h, c, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 14), sm(c)); m.position.set(x, y, z); return m; };
const HAIRSTYLES = {
  short: (c) => [at(cap(.136, c, 2.2), 0, .51, 0)],
  long: (c) => { const b = scyl(.13, .14, .26, c, 0, .4, -.05); b.scale.z = .65; return [at(cap(.137, c, 2.1), 0, .51, 0), b]; },
  bob: (c) => { const b = scyl(.145, .15, .14, c, 0, .47, -.01); b.scale.z = .95; return [at(cap(.14, c, 2.1), 0, .51, 0), b]; },
  bun: (c) => [at(cap(.136, c, 2.2), 0, .51, 0), sball(.065, c, 0, .66, -.05)],
  pony: (c) => { const t = scyl(.045, .02, .22, c, 0, .44, -.16); t.rotation.x = .35; return [at(cap(.136, c, 2.2), 0, .51, 0), sball(.04, c, 0, .56, -.14), t]; },
  curly: (c) => { const out = [at(cap(.14, c, 2.3), 0, .51, 0)]; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; out.push(sball(.05, c, Math.cos(a) * .12, .56 + Math.sin(k * 1.7) * .03, Math.sin(a) * .12 - .02)); } return out; },
  buzz: (c) => [at(cap(.133, c, 2.6), 0, .5, 0)],
  braids: (c) => { const out = [at(cap(.137, c, 2.2), 0, .51, 0)]; [-1, 1].forEach(x => { for (let k = 0; k < 4; k++) out.push(sball(.032, c, x * .1, .44 - k * .055, -.04)); }); return out; },
};
function cap(r, c, cut) { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / cut), sm(c)); h.rotation.x = -.3; return h; }
const AVS = new Set();
function makeAvatar(av = {}) {
  const g = new THREE.Group(), skin = SKIN[av.skin] || SKIN.s1, topC = TOPS[av.top] || C.coral;
  const dress = av.bottom === "dress", botC = TOPS[av.bcol] || (dress ? topC : TOPS.denim), shoeC = TOPS[av.shoes] || 0xf7f7f7;
  // Beine (Gelenk an der Hüfte, damit sie laufen und sitzen können)
  const legs = []; [-1, 1].forEach(sd => { const hip = new THREE.Group(); hip.position.set(sd * .052, .19, 0);
    const bare = dress || av.bottom === "skirt", shorts = av.bottom === "shorts";
    if (bare || shorts) { hip.add(scyl(.04, .036, shorts ? .1 : .17, skin, 0, shorts ? -.13 : -.09, 0)); if (shorts) hip.add(scyl(.05, .048, .09, botC, 0, -.04, 0)); }
    else hip.add(scyl(.048, .042, .17, botC, 0, -.085, 0));
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), sm(shoeC)); shoe.scale.set(.9, .6, 1.4); shoe.position.set(0, -.17, .02); hip.add(shoe);
    g.add(hip); legs.push(hip); });
  // Oberkörper (bewegt sich beim Gehen leicht mit)
  const body = new THREE.Group(); body.position.y = .22; const up = new THREE.Group(); up.position.y = -.22; body.add(up);
  const style = av.topStyle || "tee";
  const torso = scyl(.095, .112, .2, dress ? botC : topC, 0, .28, 0); torso.scale.z = .8; up.add(torso);
  if (dress) { const sk = scyl(.1, .17, .16, botC, 0, .16, 0); sk.scale.z = .85; up.add(sk); }
  else if (av.bottom === "skirt") { const sk = scyl(.11, .155, .11, botC, 0, .16, 0); sk.scale.z = .85; up.add(sk); }
  else up.add(at(scyl(.112, .108, .06, botC, 0, 0, 0), 0, .19, 0));
  if (style === "hoodie") { const hood = new THREE.Mesh(new THREE.TorusGeometry(.08, .03, 8, 16), sm(topC)); hood.position.set(0, .38, -.06); hood.rotation.x = 1.2; up.add(hood, at(scyl(.008, .008, .07, 0xf7f7f7, 0, 0, 0), -.03, .33, .085), at(scyl(.008, .008, .07, 0xf7f7f7, 0, 0, 0), .03, .33, .085)); }
  if (style === "sweater") up.add(at(new THREE.Mesh(new THREE.TorusGeometry(.055, .018, 6, 16), sm(topC)), 0, .375, 0)), up.children[up.children.length - 1].rotation.x = Math.PI / 2;
  if (style === "shirt") { up.add(at(scyl(.006, .006, .16, 0xf7f7f7, 0, 0, 0), 0, .29, .09)); [-1, 1].forEach(x => { const col = rbox(.05, .03, .04, 0xf7f7f7, x * .03, .37, .06); col.rotation.z = x * .5; up.add(col); }); }
  up.add(scyl(.035, .04, .05, skin, 0, .385, 0));
  // Arme
  [-1, 1].forEach(sd => { const sh = new THREE.Group(); sh.position.set(sd * .118, .355, 0); sh.rotation.z = sd * .18;
    const sleeveC = dress ? botC : topC, longS = style === "hoodie" || style === "sweater" || style === "shirt", tank = style === "tank" || (dress && !av.top);
    if (tank) sh.add(scyl(.032, .03, .17, skin, 0, -.085, 0));
    else if (longS) sh.add(scyl(.036, .033, .16, sleeveC, 0, -.08, 0));
    else { sh.add(scyl(.038, .036, .07, sleeveC, 0, -.035, 0), scyl(.03, .028, .1, skin, 0, -.11, 0)); }
    sh.add(sball(.032, skin, 0, -.175, 0)); up.add(sh); });
  // Kopf
  up.add(sball(.13, skin, 0, .5, 0));
  [-1, 1].forEach(x => up.add(sball(.019, 0x333344, x * .048, .505, .118), sball(.024, 0xf6a6b8, x * .085, .465, .1), sball(.022, skin, x * .128, .49, 0)));
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.018, .005, 4, 10, Math.PI), sm(0x7a3a3a)); mouth.position.set(0, .455, .124); mouth.rotation.z = Math.PI; up.add(mouth);
  (HAIRSTYLES[av.style] || HAIRSTYLES.short)(HAIR[av.hair] || HAIR.brown).forEach(m => up.add(m));
  if (av.hat && HATS[av.hat]) up.add(HATS[av.hat]());
  if (av.acc && ACCS[av.acc]) up.add(ACCS[av.acc]());
  g.add(body);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.body = body; body.userData.legs = legs; body.userData.ly = .22; AVS.add(body);
  return g;
}
function sitPose(a) { const b = a.userData.body; if (b && b.userData.legs) { b.userData.sit = true; b.userData.legs.forEach(l => { l.rotation.x = -Math.PI / 2; l.position.z = .02; }); } }
function animateLegs(t) { // Beine schwingen, wenn die Figur hüpft (= läuft)
  AVS.forEach(b => { if (!b.parent) { AVS.delete(b); return; } if (b.userData.sit) return; const dy = b.position.y - .22, moving = Math.abs(dy) > .012 || Math.abs(b.userData.ly - b.position.y) > .004;
    b.userData.ly = b.position.y; b.userData.legs.forEach((l, k) => { const target = moving ? Math.sin(t * 12 + (k ? Math.PI : 0)) * .55 : 0; l.rotation.x += (target - l.rotation.x) * .35; }); });
}
// ---------- Fahrzeuge ----------
function wheel(r, col = 0x3a3a48) { const w = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * .28, 6, 14), M(col)); t.rotation.y = Math.PI / 2; w.add(t); w.userData.wheel = 1; return w; }
const RIDES = {
  bike: { lift: .14, speed: 2.3, make: () => { const g = new THREE.Group(); [-.2, .2].forEach(z => g.add(at(wheel(.1), 0, .1, z)));
    g.add(at(box(.03, .03, .42, C.coral, 0), 0, .2, 0), at(box(.03, .16, .03, C.coral, 0), 0, .27, .18), at(box(.26, .025, .025, 0x3a3a48, 0), 0, .35, .18), at(box(.1, .03, .12, 0x3a3a48, 0), 0, .23, -.06), at(box(.1, .06, .08, 0xb0875a, 0), 0, .16, -.24)); return g; } },
  scooter: { lift: .08, speed: 1.9, make: () => { const g = new THREE.Group(); [-.19, .19].forEach(z => g.add(at(wheel(.05), 0, .05, z)));
    g.add(at(box(.12, .03, .42, 0x5ec8c8, 0), 0, .07, 0), at(box(.025, .42, .025, 0xcccccc, 0), 0, .27, .2), at(box(.24, .025, .025, 0x3a3a48, 0), 0, .47, .2)); return g; } },
  skate: { lift: .07, speed: 2.1, make: () => { const g = new THREE.Group(); [[-.06, -.15], [.06, -.15], [-.06, .15], [.06, .15]].forEach(([x, z]) => g.add(at(wheel(.03, 0xffe27a), x, .03, z)));
    const d = box(.16, .025, .46, C.pink, 0); d.position.y = .07; g.add(d); return g; } },
  kart: { lift: .1, speed: 2.5, make: () => { const g = new THREE.Group(); [[-.19, -.17], [.19, -.17], [-.19, .17], [.19, .17]].forEach(([x, z]) => g.add(at(wheel(.075), x, .075, z)));
    g.add(at(box(.34, .12, .5, C.red, 0), 0, .14, 0), at(box(.3, .08, .12, 0xf2f2f2, 0), 0, .22, .2), at(box(.26, .14, .06, C.red, 0), 0, .25, -.2), ball(.04, 0xffe27a, -.12, .17, .26), ball(.04, 0xffe27a, .12, .17, .26)); return g; } },
  unicorn: { lift: .34, speed: 2.7, bob: 1, make: () => { const g = new THREE.Group(); const b = ball(.17, 0xffffff, 0, .34, 0, 1); b.scale.set(.85, .8, 1.5); g.add(b);
    [[-.08, -.16], [.08, -.16], [-.08, .16], [.08, .16]].forEach(([x, z]) => g.add(at(box(.05, .26, .05, 0xffffff, 0), x, .13, z)));
    const n = box(.09, .22, .09, 0xffffff, 0); n.position.set(0, .48, .24); n.rotation.x = .5; g.add(n); const h = ball(.08, 0xffffff, 0, .58, .32, 1); h.scale.z = 1.4; g.add(h);
    const horn = roof(.025, .14, 0xffd54a, 0, 6); horn.position.set(0, .7, .34); horn.rotation.x = .35; g.add(horn);
    [0xff9ec2, 0xb59be0, 0x9ad8f2].forEach((c, k) => g.add(ball(.045, c, 0, .52 - k * .06, .17 - k * .05, 0)));
    const tail = ball(.06, 0xb59be0, 0, .38, -.27, 0); tail.scale.y = 1.6; g.add(tail); return g; } },
  boat: { lift: .06, speed: 1.4, make: () => { const g = new THREE.Group(); g.add(at(box(.36, .1, .56, 0xb0875a, 0), 0, .03, 0), at(box(.3, .02, .5, 0x8a5a3a, 0), 0, .085, 0));
    const r = box(.5, .02, .03, 0xe0cfae, 0); r.position.set(0, .12, 0); r.rotation.y = .3; g.add(r); return g; } },
  swan: { lift: .06, speed: 1.6, make: () => { const g = new THREE.Group(); const b = ball(.22, 0xffffff, 0, .04, -.02, 1); b.scale.set(1, .5, 1.4); g.add(b);
    const n = box(.06, .32, .06, 0xffffff, 0); n.position.set(0, .2, .26); n.rotation.x = -.2; g.add(n); g.add(ball(.06, 0xffffff, 0, .37, .3, 1), at(roof(.025, .07, 0xf09a3a, 0, 5), 0, .36, .37));
    g.children[g.children.length - 1].rotation.x = Math.PI / 2; return g; } },
};
let rideId = "", boatId = "", onWater = false, waterCells = new Set();
const rideG = new THREE.Group();
function setVehicle() {
  rideG.clear(); const id = onWater && boatId ? boatId : rideId; const R = RIDES[id];
  if (R) rideG.add(R.make()); rideG.userData.R = R || null;
  const a = walker.children.find(c => c !== rideG); if (a) a.position.y = R ? R.lift : 0;
  rideG.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
function animateRide(dt, t) {
  if (!walkMode) return;
  const cx = Math.floor((walker.position.x + HALF) / CS), cz = Math.floor((walker.position.z + HALF) / CS), w = waterCells.has(cz * SIZE + cx);
  if (w !== onWater) { onWater = w; setVehicle(); }
  const R = rideG.userData.R; if (!R) return;
  if (walking || crossing) rideG.traverse(o => { if (o.userData.wheel) o.rotation.x += dt * 14; });
  if (walker.userData.body) walker.userData.body.position.y = .22;
  if (R.bob && (walking || crossing)) { rideG.position.y = Math.abs(Math.sin(t * 9)) * .05; const a = walker.children.find(c => c !== rideG); if (a) a.position.y = R.lift + rideG.position.y; }
  if (onWater) rideG.rotation.z = Math.sin(t * 2) * .05;
}
const walker = new THREE.Group(), resident = new THREE.Group();
let walkerKey = "", residentKey = "";
function dress(holder, av, keyName) {
  const k = JSON.stringify(av || {});
  if ((keyName === "w" ? walkerKey : residentKey) === k) return;
  if (keyName === "w") walkerKey = k; else residentKey = k;
  holder.clear(); const a = makeAvatar(av || {}); a.scale.setScalar(WS); holder.add(a); holder.userData.body = a.userData.body;
  if (keyName === "w") { rideId = (av || {}).ride || ""; boatId = (av || {}).boat || ""; holder.add(rideG); setVehicle(); }
}
dress(walker, {}, "w"); dress(resident, {}, "r");
resident.position.set(.4, TOP, HALF + .35); resident.rotation.y = .3; root.add(resident);
const walkTarget = new THREE.Vector3(); let walking = false, walkMode = false;
walker.visible = false; root.add(walker);

// ---------- Zustand ----------
let mountEl = null, isMini = false, cityKey = "", opts = {};
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function nbr(i, d) { const x = i % SIZE + d[0], z = Math.floor(i / SIZE) + d[1]; return x < 0 || z < 0 || x >= SIZE || z >= SIZE ? -1 : z * SIZE + x; }
const GROUND_COL = { sand: 0xf0d9a0, meadow: 0xa6dc7a, soil: 0x8f6440, path: C.path, cobble: 0xcac3b8, sidewalk: 0xdcdad6, boardwalk: 0xb07a4a, flowerpath: 0xe8d6b0, street: 0x5a5c66, rail: 0x9a9086 };
const WALKG = new Set(["path", "cobble", "sidewalk", "boardwalk", "flowerpath", "steps"]);
const groupOf = t => t === "street" || t === "rail" ? t : WALKG.has(t) ? "walk" : t;
// weiche, runde Uferböschung: Querschnitt steigt vom Wasser sanft an und läuft flach in den Boden aus
const bankMats = {};
function bankMat() { const T = THEMES[curTheme] || THEMES[0], k = T.top; return bankMats[k] || (bankMats[k] = MT(T.top, curTheme === 2 || curTheme === 7 ? TEX_STONE : TEX_GRASS)); }
function bankShape() { const sh = new THREE.Shape(); sh.moveTo(-.16, -.002); // innen (Wasserseite)
  sh.bezierCurveTo(-.15, .05, -.1, .085, -.04, .085); sh.bezierCurveTo(.03, .085, .09, .03, .2, -.002); sh.lineTo(-.16, -.002); return sh; }
function bankMound(len) { const g = new THREE.Group(); const geo = new THREE.ExtrudeGeometry(bankShape(), { depth: len, bevelEnabled: false, curveSegments: 10 }); geo.translate(0, 0, -len / 2);
  const m = new THREE.Mesh(geo, bankMat()); m.rotation.y = Math.PI / 2; m.receiveShadow = true; g.add(m);
  const mud = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const sh = new THREE.Shape(); sh.moveTo(-.16, -.002); sh.bezierCurveTo(-.155, .03, -.14, .05, -.12, .06); sh.lineTo(-.12, -.002); return sh; })(), { depth: len, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -len / 2), M(0xa88a5a)); mud.rotation.y = Math.PI / 2; mud.position.y = .001; g.add(mud);
  return g; }
function bankCap() { const m = new THREE.Mesh(new THREE.SphereGeometry(.18, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), bankMat()); m.scale.y = .47; m.receiveShadow = true; return m; }
function makeGround(type, i, isRoad) {
  const g = new THREE.Group(); const [x, z] = cell(i); g.position.set(x, TOP, z);
  const col = GROUND_COL[type] || C.path;
  if (type === "river") {
    const w = .8;
    const bank = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 + .07, w / 2 + .07, .03, 18), M(0xd9c79a)); bank.position.y = .012; g.add(bank);
    const wt = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, .045, 18), waterMat); wt.position.y = .022; g.add(wt);
    DIRS.forEach(d => { if (isRoad(nbr(i, d))) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? .52 : w + .14, .03, d[0] ? w + .14 : .52), M(0xd9c79a)); b.position.set(d[0] * .25, .012, d[1] * .25); g.add(b);
      const a = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? .52 : w, .045, d[0] ? w : .52), waterMat); a.position.set(d[0] * .25, .022, d[1] * .25); g.add(a); } });
    // 3D-Ufer: an Seiten ohne Fluss-Nachbarn eine erhöhte Böschung mit Steinen, Gras und Schilf
    const deep = new THREE.Mesh(new THREE.CylinderGeometry(w * .28, w * .28, .047, 14), waterMat2); deep.position.y = .023; g.add(deep);
    DIRS.forEach(d => { if (!isRoad(nbr(i, d))) return; const dp = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? .5 : w * .56, .047, d[0] ? w * .56 : .5), waterMat2); dp.position.set(d[0] * .25, .023, d[1] * .25); g.add(dp); });
    DIRS.forEach((d, di) => { if (isRoad(nbr(i, d))) return; const across = d[0] ? [0, 1] : [1, 0];
      const len = 1 + (isRoad(nbr(i, [across[0], across[1]])) ? 0 : 0) , bk = bankMound(len); bk.rotation.y = Math.atan2(-d[0], -d[1]); bk.position.set(d[0] * .5, 0, d[1] * .5); g.add(bk);
      // runde Ecke, wenn auch die Nachbarseite Ufer hat
      DIRS.forEach(e => { if (e[0] === d[0] && e[1] === d[1]) return; if (Math.abs(e[0]) === Math.abs(d[0])) return; if (isRoad(nbr(i, e))) return; const cap = bankCap(); cap.position.set(d[0] * .5 + e[0] * .5, 0, d[1] * .5 + e[1] * .5); g.add(cap); });
      for (let k = 0; k < 3; k++) { const t = (rnd(i * 7 + di * 3 + k) - .5) * .8, r = .05 + rnd(i + k + di) * .04; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M(k % 2 ? 0x9a9488 : 0xb8b2a6)); st.position.set(d[0] * .38 + across[0] * t, .05, d[1] * .38 + across[1] * t); st.scale.y = .7; st.rotation.y = k; g.add(st);
        const foam = new THREE.Mesh(new THREE.RingGeometry(r * .9, r * 1.4, 10), foamRingMat); foam.rotation.x = -Math.PI / 2; foam.position.set(st.position.x, .048, st.position.z); foam.userData.foamRing = k + i; g.add(foam); }
      if (rnd(i * 5 + di) < .45) for (let k = 0; k < 4; k++) { const t = (rnd(i * 11 + di + k) - .5) * .7, hh = .12 + rnd(i + k * 3) * .1; g.add(at(cyl(.006, .008, hh, 0x7fae5a, 4, 0), d[0] * .43 + across[0] * t, hh / 2 + .04, d[1] * .43 + across[1] * t)); if (k % 2 === 0) g.add(at(cyl(.014, .014, .05, 0x8a5a3a, 6, 0), d[0] * .43 + across[0] * t, hh + .04, d[1] * .43 + across[1] * t)); } });
  } else if (type === "street") { // Autostraße mit Mittelstreifen
    g.add(box(1, .03, 1, col, .015)); const conn = DIRS.filter(d => isRoad(nbr(i, d)));
    if (!conn.length || conn.length > 2 || (conn.length === 2 && conn[0][0] !== -conn[1][0])) { if (conn.length > 2) g.add(at(box(.5, .002, .5, 0x666874, 0), 0, .032, 0)); }
    conn.forEach(d => { for (let k = 0; k < 2; k++) { const dash = box(d[0] ? .14 : .04, .004, d[0] ? .04 : .14, 0xffe27a, 0); dash.position.set(d[0] * (.12 + k * .24), .033, d[1] * (.12 + k * .24)); g.add(dash); } });
    DIRS.forEach(d => { if (conn.some(c => c[0] === d[0] && c[1] === d[1])) return; const kb = box(d[0] ? .06 : 1, .05, d[0] ? 1 : .06, 0xc8c6c2, 0); kb.position.set(d[0] * .47, .025, d[1] * .47); g.add(kb); });
  } else if (type === "rail") { // Gleis: Schotterbett, Schwellen, zwei Schienen; verbindet sich mit Nachbar-Gleisen
    const conn = DIRS.filter(d => isRoad(nbr(i, d))), dirs = conn.length ? conn : [[0, -1], [0, 1]];
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(.24, .26, .03, 10), M(col)); bed.position.y = .015; g.add(bed);
    dirs.forEach(d => { const L = .5, arm = box(d[0] ? L : .46, .03, d[0] ? .46 : L, col, 0); arm.position.set(d[0] * .25, .015, d[1] * .25); g.add(arm);
      for (let k = 0; k < 3; k++) { const t0 = .06 + k * .16, sl = box(d[0] ? .06 : .42, .02, d[0] ? .42 : .06, 0x7a5a40, 0); sl.position.set(d[0] * t0, .035, d[1] * t0); g.add(sl); }
      [-.11, .11].forEach(o => { const r = box(d[0] ? .5 : .025, .03, d[0] ? .025 : .5, 0x8a8a98, 0); r.position.set(d[0] * .25 + (d[0] ? 0 : o), .05, d[1] * .25 + (d[1] ? 0 : o)); g.add(r); }); });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .03, 12), M(0x8a8a98)); hub.position.y = .05; hub.scale.set(1, 1, 1); if (conn.length > 1 && !(conn.length === 2 && conn[0][0] === -conn[1][0])) g.add(hub);
  } else if (type === "steps") { // Trittsteine
    [[-.2, -.22], [.18, -.05], [-.12, .2], [.22, .28]].forEach(([a, b], k) => { const st = new THREE.Mesh(new THREE.CylinderGeometry(.15 + rnd(i + k) * .04, .17, .04, 9), M(0xbdb6aa)); st.position.set(a, .02, b); g.add(st); });
  } else if (type === "path" || type === "sidewalk" || type === "boardwalk" || type === "flowerpath") {
    const w = .62, conn = DIRS.filter(d => isRoad(nbr(i, d))), bend = conn.length === 2 && conn[0][0] !== -conn[1][0];
    if (bend) { const [d1, d2] = conn, cx = (d1[0] + d2[0]) * .5, cz = (d1[1] + d2[1]) * .5, th = v => Math.atan2(-v[1], v[0]); let a1 = th([-d1[0], -d1[1]]), a2 = th([-d2[0], -d2[1]]); if (a2 < a1) [a1, a2] = [a2, a1]; if (a2 - a1 > Math.PI) { a1 += Math.PI * 2; [a1, a2] = [a2, a1]; }
      const sh = new THREE.Shape(); sh.absarc(0, 0, .5 + w / 2, a1, a2, false); sh.absarc(0, 0, .5 - w / 2, a2, a1, true); const rg = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false, curveSegments: 16 }), M(col)); rg.rotation.x = -Math.PI / 2; rg.position.set(cx, 0, cz); g.add(rg); }
    const c = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, .03, 12), M(col)); c.position.y = .015; if (!bend) g.add(c);
    DIRS.forEach(d => { if (!bend && isRoad(nbr(i, d))) { const arm = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? .52 : w, .03, d[0] ? w : .52), M(col)); arm.position.set(d[0] * .25, .015, d[1] * .25); g.add(arm); } });
    if (type === "cobble") for (let k = 0; k < 6; k++) { const st = ball(.06, 0xb3aa9c, (rnd(i * 7 + k) - .5) * .4, .03, (rnd(i * 11 + k) - .5) * .4); st.scale.y = .3; g.add(st); }
    if (type === "sidewalk") for (let k = -1; k <= 1; k++) { g.add(at(box(.64, .004, .012, 0xb8b6b2, 0), 0, .032, k * .2)); }
    if (type === "boardwalk") g.children.forEach(o => { o.material = M(0xb07a4a); }), [-.2, 0, .2].forEach(k => g.add(at(box(.012, .004, .64, 0x7a5232, 0), k, .032, 0)));
    if (type === "flowerpath") for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(ball(.035, [C.pink, C.yellow, C.white, C.purple][k % 4], Math.cos(a) * .42, .05, Math.sin(a) * .42)); }
  } else {
    const same = d => isRoad(nbr(i, d)), mt = M(col), hgt = .025;
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, hgt, 20), mt); disk.position.y = hgt / 2; g.add(disk);
    DIRS.forEach(d => { if (same(d)) { const a = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? .5 : 1, hgt, d[0] ? 1 : .5), mt); a.position.set(d[0] * .25, hgt / 2, d[1] * .25); g.add(a); } });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dx, dz]) => { if (same([dx, 0]) && same([0, dz]) && isRoad(nbr(i, [dx, dz]))) { const q = new THREE.Mesh(new THREE.BoxGeometry(.5, hgt, .5), mt); q.position.set(dx * .25, hgt / 2, dz * .25); g.add(q); } });
    if (type === "cobble") for (let k = 0; k < 7; k++) { const st = ball(.06, 0xb3aa9c, (rnd(i * 7 + k) - .5) * .7, .03, (rnd(i * 11 + k) - .5) * .7); st.scale.y = .3; g.add(st); }
    if (type === "meadow") for (let k = 0; k < 7; k++) g.add(ball(.035, [C.pink, C.yellow, C.white, C.purple][k % 4], (rnd(i + k * 3) - .5) * .8, .05, (rnd(i * 5 + k) - .5) * .8));
    if (type === "soil") for (let k = 0; k < 3; k++) g.add(at(box(.86, .04, .1, 0x7a5232, 0), 0, .03, (k - 1) * .28));
    if (type === "sand") for (let k = 0; k < 3; k++) { const p = ball(.04, [0xfff4e6, 0xf7c59f, 0xffffff][k], (rnd(i + k) - .5) * .7, .03, (rnd(i * 3 + k) - .5) * .7); p.scale.y = .5; g.add(p); }
  }
  g.scale.set(CS, 1, CS);
  g.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); return g;
}
const SMOKE = { cottage2: [.15, .85, -.05], castlehouse: [.1, .7, -.05], farmhouse: [.17, .9, -.1], hobbit: [.2, .7, -.1], house: [.17, .8, -.1], cottage: [.16, .8, -.08], bakery: [0, .95, 0], pizza: [0, .95, 0], barn: [0, 1, 0], teahouse: [0, .85, 0] };
const NOCAP = new Set(["floatlanterns", "cloudswing", "auroratower", "fairylights", "hammock", "water", "lilypond", "rainbow", "balloon", "snowman", "igloo", "campfire", "dragon", "rocket", "space", "lantern", "xlights", "sschnee"]);
function snowCap(g, m) { // Schnee liegt direkt auf Dächern, Flachdächern und Baumkronen
  m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m), top = bb.max.y; if (top - bb.min.y < .2) return;
  const snow = M(0xffffff), adds = [], v = new THREE.Vector3();
  m.traverse(o => { if (!o.isMesh || o.userData.cap || !o.geometry.parameters) return; const t = o.geometry.type, P = o.geometry.parameters;
    if (Math.abs(o.rotation.x) > .1 || Math.abs(o.rotation.z) > .1) return;
    const ob = new THREE.Box3().setFromObject(o), w = ob.max.x - ob.min.x;
    if (t === "ConeGeometry" && P.radius >= .1 && P.height > .08) { const k = .55, c = new THREE.Mesh(new THREE.ConeGeometry(P.radius * k * 1.05, P.height * k * 1.03, P.radialSegments), snow);
      c.position.y = P.height / 2 - P.height * k * 1.03 / 2 + .006; adds.push([o, c]); }
    else if (t === "BoxGeometry" && w > .25 && top - ob.max.y < .06) { const c = new THREE.Mesh(new THREE.BoxGeometry(P.width * 1.02, .03, P.depth * 1.02), snow); c.position.y = P.height / 2 + .012; adds.push([o, c]); }
    else if ((t === "IcosahedronGeometry" || t === "SphereGeometry" || t === "DodecahedronGeometry") && P.radius >= .12 && ob.max.y > bb.min.y + (top - bb.min.y) * .55 && !P.phiLength) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(P.radius * .82, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), snow); c.scale.y = .45; c.position.y = P.radius * .5; adds.push([o, c]); } });
  adds.forEach(([o, c]) => { c.userData.cap = 1; c.castShadow = true; o.add(c); });
}
const SEASON_DOTS = { autumn: [0xe8903a, 0xd9603a, 0xf2b84b], spring: [0xffb3cf, 0xffffff, 0xffe27a], winter: [0xffffff, 0xf2f7ff], summer: [0xffe27a, 0xffffff, 0xff9ec2] };
const slabCache = {};
const SIDE_TOP = new THREE.MeshStandardMaterial({ color: 0xc49a6c, flatShading: true, roughness: .85, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
function slabGeo(sw, se, ne, nw, N, S, E, Wd, top) { // Feld mit runden Außenecken; oberste Stufe mit runder Oberkante
  const key = [sw, se, ne, nw, N, S, E, Wd, top].map(Number).join(""); if (slabCache[key]) return slabCache[key];
  const b = top ? .07 : 0, c = CS / 2 + .001;
  const x0 = -c + (Wd ? b : 0), x1 = c - (E ? b : 0), y0 = -c + (S ? b : 0), y1 = c - (N ? b : 0);
  const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], R = [sw, se, ne, nw], r = c * .95 - b, sh = new THREE.Shape();
  for (let k = 0; k < 4; k++) { const p = P[k], a = P[(k + 3) % 4], q = P[(k + 1) % 4];
    if (R[k]) { const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lq = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const p1 = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], p2 = [p[0] + (q[0] - p[0]) / lq * r, p[1] + (q[1] - p[1]) / lq * r];
      if (k === 0) sh.moveTo(p1[0], p1[1]); else sh.lineTo(p1[0], p1[1]); sh.quadraticCurveTo(p[0], p[1], p2[0], p2[1]); }
    else if (k === 0) sh.moveTo(p[0], p[1]); else sh.lineTo(p[0], p[1]); }
  sh.closePath();
  const geo = top ? new THREE.ExtrudeGeometry(sh, { depth: HH - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 8 })
                  : new THREE.ExtrudeGeometry(sh, { depth: HH + .07, bevelEnabled: false, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2); if (top) geo.translate(0, b, 0);
  return slabCache[key] = geo;
}
function addRiverFall(g, i, d) {
  const [x, z] = cell(i), R = HALF * 1.3, ax = d[0] ? 0 : 1; // ax: Querachse
  const q = d[0] ? z : x, far = Math.sqrt(Math.max(R * R - q * q, (HALF + .1) ** 2)), sx = d[0] * HALF, sz = d[1] * HALF, ex = d[0] ? d[0] * far : x, ez = d[1] ? d[1] * far : z;
  const len = Math.hypot(ex - (d[0] ? sx : x), ez - (d[1] ? sz : z)), mx = d[0] ? (sx + ex) / 2 : x, mz = d[1] ? (sz + ez) / 2 : z;
  const ch = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? len : CS * .8, .045, d[0] ? CS * .8 : len), waterMat); ch.position.set(mx, TOP + .022, mz); g.add(ch);
  { const dp = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? len : CS * .45, .047, d[0] ? CS * .45 : len), waterMat2); dp.position.set(mx, TOP + .023, mz); g.add(dp);
    [-1, 1].forEach(sd => { const ox = d[0] ? 0 : sd * CS * .46, oz = d[0] ? sd * CS * .46 : 0;
      const bk2 = bankMound(len / CS); bk2.scale.set(CS, 1, CS); bk2.rotation.y = d[0] ? Math.atan2(0, -sd) : Math.atan2(-sd, 0); bk2.position.set(mx + (d[0] ? 0 : sd * CS * .5), TOP, mz + (d[0] ? sd * CS * .5 : 0)); g.add(bk2); }); }
  // gebogene Kante: das Wasser fließt sichtbar über den Rand
  const rot = Math.atan2(d[0], d[1]), lipG = new THREE.Group(); lipG.position.set(ex, TOP + .045, ez); lipG.rotation.y = rot; g.add(lipG);
  const curve = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, CS * .8, 12, 1, true, 0, Math.PI / 2), fallMat); curve.rotation.z = Math.PI / 2; curve.rotation.y = 0; curve.position.set(0, -.09, -.0); curve.rotation.set(0, 0, Math.PI / 2); lipG.add(curve);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(CS * .8, .12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(0, .004, -.05); lipG.add(glow);
  [-1, 1].forEach(sd => { for (let k = 0; k < 2; k++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.07 + k * .03, 0), M(k ? 0x9a9488 : 0xb8b2a6)); st.position.set(sd * (CS * .45 + k * .05), .02 - k * .06, -.04 - k * .05); st.scale.y = .8; lipG.add(st); } });
  for (let k = 0; k < 10; k++) { const dr = new THREE.Mesh(new THREE.SphereGeometry(.018 + rnd(k) * .015, 5, 4), mistMat); dr.userData.drop = { k, x: (rnd(k * 3) - .5) * CS * .7 }; lipG.add(dr); }
  const bk = new THREE.Mesh(new THREE.BoxGeometry(d[0] ? len : CS * .9, .03, d[0] ? CS * .9 : len), M(0xd9c79a)); bk.position.set(mx, TOP + .012, mz); g.add(bk);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(CS * .8, 7.5, 1, 12), fallMat); { const P = sheet.geometry.attributes.position; for (let v = 0; v < P.count; v++) { const yy = P.getY(v), u = (3.75 - yy) / 7.5; P.setX(v, P.getX(v) * (1 + u * .9)); P.setZ(v, Math.sqrt(u) * .5); } P.needsUpdate = true; }
  sheet.position.set(ex + d[0] * .1, TOP - 3.75 - .03, ez + d[1] * .1); sheet.rotation.y = Math.atan2(d[0], d[1]); g.add(sheet);
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.25 + k * .06, 0), mistMat); m.position.set(ex + (ax ? (k - 1.5) * .18 : 0), TOP - 7.4 + (k % 2) * .2, ez + (ax ? 0 : (k - 1.5) * .18)); m.userData.mist = k; g.add(m); }
}
// Pflanzen passen sich der Jahreszeit an
const DECID = new Set(["tree", "apple", "cherry", "birch", "oak", "willow", "bush", "maple", "hydrangea"]);
const BLOOMS = new Set(["daisies", "poppies", "bluebells", "dandelions", "flower", "tulips", "sunflower", "lavender", "rosebush", "berrybush", "hedge", "planter", "cactus", "rosearch"]);
const BROWNS = new Set([0x8a5a3a, 0x7a4a2a, 0xc9825a, 0xd98b5f]);
function greenish(hex) { const h = {}; new THREE.Color(hex).getHSL(h); return h.h > .18 && h.h < .45 && h.s > .2; }
const radOf = o => { const p = o.geometry && o.geometry.parameters; return p ? (p.radius ?? p.radiusTop ?? 1) : 1; };
function seasonize(m, id) {
  if (SEASON === "summer") return;
  const rm = [];
  if (DECID.has(id)) {
    const canopy = [];
    m.traverse(o => { if (!o.isMesh) return; const t = o.geometry.type, r = radOf(o);
      const isCan = ((t === "IcosahedronGeometry" || t === "SphereGeometry") && r >= .15) || (id === "willow" && t === "BoxGeometry");
      const fruit = t === "IcosahedronGeometry" && r < .1;
      if (isCan) canopy.push(o);
      if (SEASON === "winter" && id !== "bush" && (isCan || fruit)) rm.push(o); });
    if (SEASON === "autumn") canopy.forEach((o, k) => o.material = M([0xe8903a, 0xd9603a, 0xf2b84b, 0xc98a3a][k % 4]));
    if (SEASON === "winter" && id === "bush") canopy.forEach(o => o.material = M(0x8a7a5a));
    if (SEASON === "spring" && id !== "cherry") { canopy.forEach((o, k) => o.material = M([0x9edb72, 0xb3e48c][k % 2]));
      if (["tree", "apple", "oak"].includes(id)) canopy.slice(0, 1).forEach(o => { const r = radOf(o) * o.scale.x; for (let k = 0; k < 7; k++) { const a = k * 2.3, e = .3 + (k % 3) * .25;
        m.add(ball(.035, k % 2 ? C.white : 0xffd0e0, o.position.x + Math.cos(a) * Math.cos(e) * r, o.position.y + Math.sin(e) * r, o.position.z + Math.sin(a) * Math.cos(e) * r)); } }); }
  }
  if (BLOOMS.has(id)) m.traverse(o => { if (!o.isMesh) return; const t = o.geometry.type, hex = o.material.color.getHex();
    if (!["IcosahedronGeometry", "ConeGeometry", "CylinderGeometry"].includes(t) || radOf(o) > .1 || greenish(hex) || BROWNS.has(hex)) return;
    if (SEASON === "winter") rm.push(o);
    else if (SEASON === "autumn" && id !== "berrybush") o.material = M(new THREE.Color(hex).lerp(new THREE.Color(0xb0703a), .5).getHex()); });
  rm.forEach(o => o.parent && o.parent.remove(o));
  if (SEASON === "winter" && DECID.has(id) && id !== "bush") { // kahle Äste
    const b = new THREE.Box3().setFromObject(m), top = b.max.y;
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + .4, br = cyl(.012, .022, .3, C.wood, 4, 0);
      br.position.set(Math.cos(a) * .08, top + .08, Math.sin(a) * .08); br.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); m.add(br); }
    m.add(at(cyl(.012, .02, .28, C.wood, 4, 0), 0, top + .14, 0));
  }
}
const WIN_MATS = [0, 1, 2].map(j => { const m = new THREE.MeshStandardMaterial({ color: 0x9ad8f2, emissive: 0xffc56a, emissiveIntensity: 0, flatShading: true, roughness: .5 }); m.userData.th = .3 + j * .18; return m; });
function lightWindows(m, seed) { let k = 0; m.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x9ad8f2) o.material = WIN_MATS[(seed + k++) % 3]; }); }
function cropModel(id, st) {
  const g = new THREE.Group(); g.add(at(box(.8, .05, .8, 0x7a5232, 0), 0, .025, 0));
  if (st === 0) { [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].forEach(([x, z]) => { g.add(ball(.04, 0x9a6a42, x, .06, z)); g.add(at(cyl(.008, .008, .08, C.leaf, 4, 0), x, .1, z)); }); return g; }
  const grown = st === 2, P = [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]];
  P.forEach(([x, z]) => {
    if (id === "crop_carrot") { for (let k = 0; k < 3; k++) { const l = cyl(.01, .01, grown ? .22 : .12, 0x5fae55, 4, 0); l.position.set(x + (k - 1) * .03, grown ? .16 : .1, z); l.rotation.z = (k - 1) * .3; g.add(l); } if (grown) g.add(at(flip(roof(.05, .08, 0xf08a3a, 0, 6)), x, .07, z)); }
    if (id === "crop_tomato") { g.add(at(cyl(.012, .012, grown ? .45 : .2, 0x5f8a45, 4, 0), x, grown ? .25 : .12, z)); g.add(ball(grown ? .1 : .07, 0x5fae55, x, grown ? .4 : .2, z)); if (grown) { g.add(ball(.045, C.red, x + .07, .32, z + .05), ball(.04, C.red, x - .06, .4, z + .06)); } }
    if (id === "crop_strawberry") { g.add(ball(grown ? .09 : .06, 0x5fae55, x, .07, z)); if (grown) g.add(ball(.035, 0xe84a5a, x + .06, .06, z + .06), ball(.03, 0xe84a5a, x - .05, .05, z + .05), ball(.02, C.white, x, .13, z)); }
  });
  if (id === "crop_pumpkin") { g.add(ball(grown ? .1 : .07, 0x5fae55, -.18, .08, -.15)); if (grown) { const p = ball(.24, 0xf09a3a, .05, .17, .05, 1); p.scale.y = .72; g.add(p, at(cyl(.02, .025, .08, 0x5f8a45, 5, 0), .05, .34, .05)); } else g.add(ball(.06, 0xa8c45a, .1, .06, .1)); }
  if (grown) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(.05), new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffd04a, emissiveIntensity: .8 })); sp.position.y = .65; sp.userData.float = 1; sp.userData.ready = 1; g.add(sp); }
  return g;
}
const CROP_MIN = { crop_carrot: 30, crop_tomato: 60, crop_strawberry: 90, crop_pumpkin: 150 };
function linkModel(id, links) { // Zaun/Hecke: verbinden sich mit Nachbarn (in Weltmaßen)
  const g = new THREE.Group(), fence = id === "fence", dirs = links.length ? links : [[1, 0], [-1, 0]], h = CS / 2;
  if (id === "wall" || id === "gate") { const ax = dirs.some(d => d[0]) && !dirs.some(d => d[1]) ? 1 : dirs.some(d => d[1]) && !dirs.some(d => d[0]) ? 2 : 0;
    if (id === "gate") { const along = ax === 2 ? [0, 1] : [1, 0]; [-1, 1].forEach(sd => g.add(at(box(.07, .32, .07, 0xb8afa2, 0), along[0] * sd * .2, .16, along[1] * sd * .2)));
      const top = box(along[0] ? .5 : .08, .05, along[0] ? .08 : .5, 0xb8afa2, 0); top.position.y = .34; g.add(top); const arch = new THREE.Mesh(new THREE.TorusGeometry(.16, .025, 5, 12, Math.PI), M(0xb8afa2)); arch.position.y = .3; if (along[1]) arch.rotation.y = Math.PI / 2; g.add(arch);
      [-1, 1].forEach(sd => { const dr = box(along[0] ? .15 : .02, .22, along[0] ? .02 : .15, C.wood, 0); dr.position.set(along[0] * sd * .09, .12, along[1] * sd * .09); g.add(dr); });
      dirs.forEach(d => { if (Math.abs(d[0]) === along[0] && Math.abs(d[1]) === along[1]) { const w = box(d[0] ? .03 : .1, .2, d[0] ? .1 : .03, 0xd2c8b8, 0); w.position.set(d[0] * .235, .1, d[1] * .235); g.add(w); } }); }
    else { g.add(at(box(.12, .24, .12, 0xd2c8b8, 0), 0, .12, 0), at(box(.14, .03, .14, 0xb8afa2, 0), 0, .255, 0));
      dirs.forEach(d => { const w = box(d[0] ? h : .1, .2, d[0] ? .1 : h, 0xd2c8b8, 0); w.position.set(d[0] * h / 2, .1, d[1] * h / 2); g.add(w); const cp = box(d[0] ? h : .12, .025, d[0] ? .12 : h, 0xb8afa2, 0); cp.position.set(d[0] * h / 2, .21, d[1] * h / 2); g.add(cp);
        for (let k = 0; k < 2; k++) { const st = box(.05, .03, .002, 0xbcb2a2, 0); st.position.set(d[0] * (.07 + k * .1) + (d[1] ? .051 : 0), .07 + k * .06, d[1] * (.07 + k * .1) + (d[0] ? .051 : 0)); if (d[1]) st.rotation.y = Math.PI / 2; g.add(st); } }); }
    return g; }
  if (fence) { g.add(at(box(.05, .2, .05, C.white, 0), 0, .1, 0));
    dirs.forEach(d => { const len = h; [.07, .14].forEach(y => { const r = box(d[0] ? len : .025, .025, d[0] ? .025 : len, C.white, 0); r.position.set(d[0] * len / 2, y, d[1] * len / 2); g.add(r); });
      const p = box(.04, .17, .04, C.white, 0); p.position.set(d[0] * len * .55, .085, d[1] * len * .55); g.add(p); }); }
  else { g.add(at(box(.17, .18, .17, 0x5fae55, 0), 0, .09, 0)); dirs.forEach(d => { const b = box(d[0] ? h : .16, .18, d[0] ? .16 : h, 0x5fae55, 0); b.position.set(d[0] * h / 2, .09, d[1] * h / 2); g.add(b); });
    if (SEASON !== "winter" && !links.length) g.add(ball(.03, C.pink, .05, .19, .08)); }
  return g;
}
function paintModel(m, pt) { // Wand- und Dachfarbe
  let wall = null, wv = 0, roofC = null, rv = 0;
  m.traverse(o => { if (!o.isMesh) return; const b = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()), v = b.x * b.y * b.z;
    if (o.geometry.type === "BoxGeometry" && v > wv) { wv = v; wall = o.material.color.getHex(); }
    if (o.geometry.type === "ConeGeometry" && v > rv) { rv = v; roofC = o.material.color.getHex(); } });
  m.traverse(o => { if (!o.isMesh) return; const hx = o.material.color.getHex();
    if (pt.wall && hx === wall && o.geometry.type === "BoxGeometry") o.material = M(new THREE.Color(pt.wall).getHex());
    if (pt.roof && roofC != null && hx === roofC && o.geometry.type === "ConeGeometry") o.material = M(new THREE.Color(pt.roof).getHex()); });
}

// ---------- Blick durchs Fenster: nachts sieht man Möbel und Leute drinnen ----------
const peekCache = {}, PEEK_MATS = [], GLOW_PADS = [];
const padTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, "rgba(255,214,140,1)"); g.addColorStop(1, "rgba(255,214,140,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
function addGlowPad(g, x, y, z, rotY, w) { const mat = new THREE.MeshBasicMaterial({ map: padTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .7), mat); m.rotation.x = -Math.PI / 2;
  const p = new THREE.Group(); p.add(m); m.position.set(0, .02, w * .55); p.position.set(x, y, z); p.rotation.y = rotY; g.add(p); GLOW_PADS.push(mat); }
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x3a2f4a, side: THREE.BackSide });
const OUTLINE = () => { try { return localStorage.getItem("huss_outline") !== "0"; } catch (e) { return true; } };
function addOutline(m) { const list = []; m.traverse(o => { if (o.isMesh && !o.userData.peek && o.material && !o.material.transparent && o.material.type !== "MeshBasicMaterial" && o.geometry.boundingSphere !== undefined) list.push(o); });
  list.forEach(o => { o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius; if (r < .03) return; const ol = new THREE.Mesh(o.geometry, outlineMat); const k = 1 + Math.min(.08, .012 / r); ol.scale.setScalar(k); ol.position.copy(o.geometry.boundingSphere.center).multiplyScalar(1 - k); ol.userData.outline = 1; o.add(ol); }); }
const hx = c => "#" + (c >>> 0).toString(16).padStart(6, "0");
function peekTex(seed, av) { const k = seed % 6 + "|" + (av ? JSON.stringify(av) : ""); if (peekCache[k]) return peekCache[k];
  const cv = document.createElement("canvas"); cv.width = 96; cv.height = 64; const x = cv.getContext("2d");
  const g0 = x.createRadialGradient(40, 24, 4, 48, 32, 60); g0.addColorStop(0, "#ffe9b0"); g0.addColorStop(1, "#e6a65a"); x.fillStyle = g0; x.fillRect(0, 0, 96, 64);
  x.fillStyle = "#c98a4a"; x.fillRect(0, 50, 96, 14); // Boden
  const v = seed % 6, dk = "rgba(90,50,30,.75)";
  x.fillStyle = dk; if (v === 0 || v === 3) { x.fillRect(6, 18, 18, 34); for (let r = 0; r < 3; r++) x.fillRect(6, 22 + r * 10, 18, 2); } // Regal
  if (v === 1 || v === 4) { x.fillRect(56, 38, 34, 12); x.fillRect(56, 30, 6, 20); x.fillRect(84, 30, 6, 20); } // Sofa
  if (v === 2 || v === 5) { x.fillRect(64, 36, 22, 3); x.fillRect(66, 39, 3, 11); x.fillRect(81, 39, 3, 11); } // Tisch
  x.fillRect(80, 14, 2, 36); x.beginPath(); x.moveTo(74, 16); x.lineTo(88, 16); x.lineTo(84, 8); x.lineTo(78, 8); x.fill(); // Stehlampe
  x.fillStyle = "rgba(255,240,180,.9)"; x.beginPath(); x.arc(81, 14, 5, 0, Math.PI * 2); x.fill();
  if (av || seed % 2 === 0) { const sk = hx(SKIN[(av || {}).skin] || 0xf1c27d), hr = hx(HAIR[(av || {}).hair] || [0x6b4423, 0x2b2b33, 0xf2d16b][seed % 3]), tp = hx(TOPS[(av || {}).top] || [C.coral, C.blue, C.mint, C.purple][seed % 4]);
    const px = av ? 42 : 34 + (seed % 3) * 8; x.fillStyle = tp; x.beginPath(); x.roundRect(px - 9, 32, 18, 22, 6); x.fill(); x.fillStyle = sk; x.beginPath(); x.arc(px, 24, 8, 0, Math.PI * 2); x.fill();
    x.fillStyle = hr; x.beginPath(); x.arc(px, 21, 8.5, Math.PI, 0); x.fill(); }
  if (av) { x.fillStyle = "rgba(255,255,255,.85)"; x.font = "bold 9px sans-serif"; x.textAlign = "center"; x.fillText("Zuhause", 48, 61); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return peekCache[k] = t; }
function addPeek(m, seed, av) { const wins = []; m.updateMatrixWorld(true); m.traverse(o => { if (o.isMesh && WIN_MATS.includes(o.material) && o.geometry.parameters && o.geometry.parameters.depth !== undefined && o.geometry.parameters.depth < .05) wins.push(o); });
  wins.forEach((o, k) => { const P = o.geometry.parameters, mat = new THREE.MeshBasicMaterial({ map: peekTex(seed + k, k === 0 ? av : null), transparent: true, opacity: 0, depthWrite: false });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(P.width * .92, P.height * .9), mat); pl.position.z = P.depth / 2 + .004; pl.userData.peek = 1; o.add(pl); PEEK_MATS.push(mat); }); }

// ---------- weiche Kontaktschatten unter Gebäuden ----------
const aoMat = new THREE.MeshBasicMaterial({ map: shadowTex0(), transparent: true, opacity: .42, depthWrite: false });
function shadowTex0() { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 6, 32, 32, 31); g.addColorStop(0, "rgba(30,30,60,1)"); g.addColorStop(.55, "rgba(30,30,60,.55)"); g.addColorStop(1, "rgba(30,30,60,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function addAO(g, x, y, z, size) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), aoMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .014, z); m.renderOrder = 1; g.add(m); }
// ---------- kleine Details rund um bewohnte Häuser ----------
function houseDetails(g, x, y, z, i, rotY) { const d = new THREE.Group(), pick = k => rnd(i * 3.7 + k);
  for (let k = 0; k < 4; k++) { const fx = -.36 + k * .24 + (pick(k) - .5) * .05; if (Math.abs(fx) < .12) continue; d.add(ball(.035, [C.pink, C.yellow, C.purple, C.red, C.white][(i + k) % 5], fx, .04, .4), at(cyl(.006, .006, .04, C.leaf, 4, 0), fx, .02, .4)); }
  if (pick(1) < .7) d.add(grp(at(cyl(.008, .008, .16, 0x6a6a78, 5, 0), 0, .08, 0), rbox(.06, .045, .08, [C.red, C.blue, C.yellow][i % 3], 0, .18, 0)).translateX(-.42).translateZ(.42));
  if (pick(2) < .55) { const l = new THREE.Group(); l.add(at(cyl(.008, .008, .28, 0x8a6a4a, 4, 0), -.2, .14, 0), at(cyl(.008, .008, .28, 0x8a6a4a, 4, 0), .2, .14, 0), at(box(.4, .004, .004, 0xffffff, 0), 0, .26, 0));
    [[-.12, C.pink], [-.02, C.blue], [.1, C.yellow]].forEach(([lx, c]) => { const w = at(box(.07, .08, .005, c, 0), lx, .21, 0); w.geometry.translate(0, -.04, 0); w.position.y = .25; w.userData.flutter = 0; l.add(w); }); l.position.set(.45, 0, -.1); l.rotation.y = Math.PI / 2; d.add(l); }
  if (pick(3) < .4) { const b = bike([C.coral, C.mint, C.blue][i % 3], 1.3); b.position.set(-.45, 0, -.15); b.rotation.y = Math.PI / 2; d.add(b); }
  if (pick(4) < .4) d.add(grp(at(cyl(.035, .03, .06, 0x6a9ac8, 8, 0), 0, .03, 0), at(cyl(.006, .006, .07, 0x6a9ac8, 4, 0), .05, .06, 0)).translateX(.3).translateZ(.42));
  d.position.set(x, y, z); d.rotation.y = rotY; d.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(d); }
// ---------- Bau-Animation ----------
let prevBuilt = null; const popping = [];
function popIn(m, g) { const s0 = m.scale.x; m.userData.pop = { t: 0, s0 }; m.scale.setScalar(.01); popping.push(m);
  for (let k = 0; k < 10; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.06 + rnd(k) * .05, 0), new THREE.MeshBasicMaterial({ color: k % 3 ? 0xf2ead8 : 0xffe9a0, transparent: true })); p.position.copy(m.position); p.position.y += .05; p.userData.v = new THREE.Vector3(Math.cos(k * .63) * .7, .4 + rnd(k) * .6, Math.sin(k * .63) * .7); p.userData.dust = 0; g.add(p); popping.push(p); }
  if (window.HUSS_SFX) window.HUSS_SFX("pop"); }
function animatePop(dt) { for (let k = popping.length - 1; k >= 0; k--) { const o = popping[k];
  if (o.userData.pop) { const P = o.userData.pop; P.t += dt; const u = Math.min(1, P.t / .55), e = 1 + Math.sin(u * Math.PI) * .25 * (1 - u); o.scale.setScalar(P.s0 * Math.max(.01, u < 1 ? (1 - Math.pow(1 - u, 3)) * e : 1)); if (u >= 1) { o.scale.setScalar(P.s0); delete o.userData.pop; popping.splice(k, 1); } }
  else if (o.userData.dust !== undefined) { o.userData.dust += dt; o.position.addScaledVector(o.userData.v, dt); o.userData.v.multiplyScalar(.93); o.material.opacity = Math.max(0, 1 - o.userData.dust / .9); o.scale.setScalar(1 + o.userData.dust * 1.5); if (o.userData.dust > .9) { o.parent && o.parent.remove(o); popping.splice(k, 1); } } } }
// ---------- lebendiger Fluss: Strömung mit Schaum, Blättern und Glitzer ----------
let rivCells = [], rivFx = [], rivIsRiv = null, rivH = {}, rivDist = {};
const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false });
function setupRiverFx(g, isRiv) { rivIsRiv = isRiv; const set = new Set(rivCells);
  let src = rivCells.filter(c => DIRS.some(d => nbr(c, d) === -1)); if (!src.length) src = rivCells.filter(c => DIRS.filter(d => set.has(nbr(c, d))).length <= 1).slice(0, 1); if (!src.length) src = [rivCells[0]];
  rivDist = {}; const q = [...src]; src.forEach(c => rivDist[c] = 0); while (q.length) { const c = q.shift(); DIRS.forEach(d => { const j = nbr(c, d); if (set.has(j) && rivDist[j] === undefined) { rivDist[j] = rivDist[c] + 1; q.push(j); } }); }
  const n = Math.min(110, rivCells.length * 6);
  for (let k = 0; k < n; k++) { const kind = k % 7 === 0 ? "leaf" : k % 3 === 0 ? "spark" : "foam"; let m;
    if (kind === "leaf") { m = new THREE.Mesh(new THREE.CircleGeometry(.035, 5), new THREE.MeshStandardMaterial({ color: SEASON === "autumn" ? [0xe8903a, 0xd9603a][k % 2] : [0x6aa85a, 0x8ac85a][k % 2], side: THREE.DoubleSide })); m.scale.y = .6; }
    else if (kind === "spark") m = new THREE.Mesh(new THREE.PlaneGeometry(.03, .03), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    else { m = new THREE.Mesh(new THREE.PlaneGeometry(.012 + rnd(k) * .01, .07 + rnd(k + 1) * .09), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthWrite: false })); }
    m.rotation.x = -Math.PI / 2; g.add(m); const f = { m, kind, k }; rivSpawn(f, true); rivFx.push(f); } }
function rivSpawn(f, anywhere) { const maxD = Math.max(...rivCells.map(c => rivDist[c] || 0)); const pool = anywhere ? rivCells : rivCells.filter(c => (rivDist[c] || 0) >= maxD - 1); const c = pool[Math.floor(Math.random() * pool.length)]; f.cell = c; f.prev = -1; f.u = anywhere ? Math.random() : 0; f.side = (Math.random() - .5) * .28; f.t = 0; rivPickNext(f); }
function rivPickNext(f) { const here = rivDist[f.cell] ?? 0; const opts = DIRS.map(d => nbr(f.cell, d)).filter(j => j >= 0 && rivDist[j] !== undefined && rivDist[j] < here); f.next = opts.length ? opts[Math.floor(Math.random() * opts.length)] : -1; }
function animateRiver(dt, t) { if (!rivFx.length) return; rivFx = rivFx.filter(f => f.m.parent);
  rivFx.forEach(f => { const sp = f.kind === "leaf" ? .45 : f.kind === "spark" ? .6 : .8 + (f.k % 4) * .08; f.u += dt * sp; f.t += dt;
    if (f.u >= 1) { if (f.next < 0) { rivSpawn(f, false); } else { f.prev = f.cell; f.cell = f.next; f.u -= 1; rivPickNext(f); } }
    const [ax, az] = cell(f.cell), ed = DIRS.find(d => nbr(f.cell, d) === -1), [bx, bz] = f.next >= 0 ? cell(f.next) : ed ? [ax + ed[0] * CS * .9, az + ed[1] * CS * .9] : [ax + (ax - (f.prev >= 0 ? cell(f.prev)[0] : ax)), az + (az - (f.prev >= 0 ? cell(f.prev)[1] : az))];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, wob = Math.sin(t * 2 + f.k) * .03;
    f.m.position.set(ax + dx * f.u - dz / L * (f.side + wob), TOP + (rivH[f.cell] || 0) * HH + .052, az + dz * f.u + dx / L * (f.side + wob));
    if (f.kind === "leaf") f.m.rotation.z = t * .8 + f.k; else if (f.kind === "spark") { const s = Math.max(0, Math.sin(t * 5 + f.k * 1.7)); f.m.material.opacity = (1 - env.dark * .7) * s * s; f.m.rotation.z = t; }
    else { f.m.rotation.z = Math.atan2(dx, dz); f.m.material.opacity = (.35 + .35 * Math.sin(Math.min(1, f.u) * Math.PI)) * (1 - env.dark * .5); } }); }
// ---------- Bau-Vorschau ----------
const buildG = new THREE.Group(); root.add(buildG); let ghostHL = () => 0;
const ghostPad = new THREE.MeshBasicMaterial({ color: 0x5ad18a, transparent: true, opacity: .45, depthWrite: false });
function ghost(i, id, rot = 0) { buildG.clear(); if (i == null || !MODELS[id]) return; const m = MODELS[id](); seasonize(m, id);
  m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .62; o.material.depthWrite = false; o.castShadow = false; } });
  const [x, z] = cen(i, id), y = TOP + ghostHL(i) * HH, F = FPF(id); m.position.set(x, y + .06, z); m.scale.setScalar(VSF(id)); m.rotation.y = rot * Math.PI / 2; m.userData.y0 = y + .06; m.userData.id = id; buildG.add(m);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(F * CS * .96, F * CS * .96), ghostPad); pad.rotation.x = -Math.PI / 2; pad.position.set(x, y + .03, z); buildG.add(pad); }
function fillCity(g, city, isl = 0, user = {}, full = true) {
  if (full) ghostHL = j => (user.height || {})[isl + ":" + j] || 0;
  if (full) { rivCells = []; rivFx = []; }
  const built = new Set(), prev = full ? prevBuilt : null; if (full) prevBuilt = { isl, set: built };
  const ownHome = city.findIndex(id => id && catOf(id) === "house");
  const rot = user.rot || {}, ground = user.ground || {}; city = city || [];
  const gOf = i => ground[isl + ":" + i] || (city[i] === "road" ? "path" : null);
  const isRoadFor = t0 => i => { if (i < 0) return false; const t = gOf(i); return !!t && t !== "steps" && groupOf(t) === groupOf(t0); }, isRoad = isRoadFor("path");
  const occ0 = covered(city), hs = heightsOf(user, isl), hl = i => hs[i] || 0;
  const isRiv = j => j === -1 || (j >= 0 && (gOf(j) === "river" || ["water", "lilypond"].includes(city[occ0.get(j)])));
  const T = THEMES[isl] || THEMES[0], topM = M(T.top), sideM = M(0xc49a6c), sideTopM = SIDE_TOP;
  for (let i = 0; i < SIZE * SIZE; i++) { const h = hl(i); if (!h) continue; const [x, z] = cell(i);
    const xi = i % SIZE, zi = Math.floor(i / SIZE), nh = (dx, dz) => { const X = xi + dx, Z = zi + dz; return X < 0 || Z < 0 || X >= SIZE || Z >= SIZE ? 0 : hl(Z * SIZE + X); };
    for (let L = 1; L <= h; L++) { // Stufe für Stufe, außen abgerundet
      const N = nh(0, -1) < L, S = nh(0, 1) < L, E = nh(1, 0) < L, Wd = nh(-1, 0) < L;
      const b = new THREE.Mesh(slabGeo(Wd && S, E && S, E && N, Wd && N, N, S, E, Wd, L === h), [topM, L === h ? sideTopM : sideM]); b.position.set(x, TOP + (L - 1) * HH, z); b.castShadow = b.receiveShadow = true; g.add(b); }
    if (rnd(i * 2.3 + isl) < .25) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.05, 0), M(C.rock)); st.position.set(x + (rnd(i) - .5) * CS * .9, TOP + h * HH * .4, z + CS / 2); g.add(st); } }
  for (let i = 0; i < SIZE * SIZE; i++) { const t = gOf(i); if (!t) continue; const gr = makeGround(t, i, t === "river" ? isRiv : isRoadFor(t)); gr.position.y += hl(i) * HH; g.add(gr);
    if (t === "river") { const rn = DIRS.filter(d => { const j = nbr(i, d); return j >= 0 && isRiv(j); }).length;
      DIRS.forEach(d => { if (nbr(i, d) !== -1) return; const inw = nbr(i, [-d[0], -d[1]]); if (rn <= 1 || (inw >= 0 && isRiv(inw))) addRiverFall(g, i, d); }); if (full) rivCells.push(i);
      DIRS.forEach(d => { const j = nbr(i, d); if (j < 0 || gOf(j) !== "river" || hl(j) >= hl(i)) return; const [x0, z0] = cell(i), dh = (hl(i) - hl(j)) * HH, ex = x0 + d[0] * CS * .5, ez = z0 + d[1] * CS * .5;
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(CS * .78, dh + .05), fallMat); sh.position.set(ex + d[0] * .01, TOP + hl(j) * HH + dh / 2 + .03, ez + d[1] * .01); sh.rotation.y = Math.atan2(d[0], d[1]); g.add(sh);
        for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.07 + k * .02, 0), mistMat); m.position.set(ex + d[0] * .08 + (d[0] ? 0 : (k - 1) * .1), TOP + hl(j) * HH + .06, ez + d[1] * .08 + (d[1] ? 0 : (k - 1) * .1)); m.userData.mist = k; g.add(m); } }); } }
  if (full) { const tm = user.totalMin || 0, dens = Math.min(.35, .06 + tm / 6000), T0 = THEMES[isl] || THEMES[0];
    for (let i = 0; i < SIZE * SIZE; i++) { if (occ0.has(i) || gOf(i) || hl(i)) continue; const [x, z] = cell(i), y = TOP + .012;
      if (rnd(i * 1.7 + isl) < .045) { const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), bankMat()); b.scale.set(1, .1, 1); b.position.set(x + (rnd(i) - .5) * .1, TOP - .005, z + (rnd(i + 2) - .5) * .1); b.receiveShadow = true; g.add(b); }
      if (isl !== 3 && isl !== 7 && SEASON !== "winter" && rnd(i * 2.3 + 5) < dens) for (let k = 0; k < 3; k++) { const fx = x + (rnd(i * 3 + k) - .5) * .4, fz = z + (rnd(i * 5 + k) - .5) * .4; g.add(at(cyl(.003, .003, .04, C.leaf, 3, 0), fx, y + .02, fz), ball(.016, [C.pink, C.yellow, C.white, C.purple, 0xff8a5a][(i + k) % 5], fx, y + .045, fz)); } } }
  if (full && rivCells.length) { rivH = {}; rivCells.forEach(c => rivH[c] = hl(c)); setupRiverFx(g, isRiv); }
  city.forEach((id, i) => {
    if (!id || id === "road" || !MODELS[id]) return;
    const LINKS = { fence: ["fence"], hedge: ["hedge"], wall: ["wall", "gate"], gate: ["wall", "gate"] };
    const key = isl + ":" + i, links = LINKS[id] ? DIRS.filter(d => { const j = nbr(i, d); return j >= 0 && LINKS[id].includes(city[occ0.get(j)]); }) : null;
    const cr = id.startsWith("crop_") ? Math.max(0, (user.totalMin || 0) - ((user.crops || {})[key] ?? (user.totalMin || 0))) : 0;
    const m = links ? linkModel(id, links) : id.startsWith("crop_") ? cropModel(id, cr >= CROP_MIN[id] ? 2 : cr >= CROP_MIN[id] / 2 ? 1 : 0) : MODELS[id](); seasonize(m, id); if ((user.paint || {})[key]) paintModel(m, user.paint[key]); lightWindows(m, i); if (full && catOf(id) === "house") addPeek(m, i + isl * 7, isl === 0 && i === ownHome ? (user.avatar || {}) : null);
    const off = (user.off || {})[key] || [0, 0]; const [x0, z0] = cen(i, id), x = x0 + off[0] * CS, z = z0 + off[1] * CS; const r = links ? 0 : rot[key];
    m.position.set(x, TOP + hl(i) * HH, z); m.scale.setScalar(links ? 1 : VSF(id)); m.rotation.y = r != null ? r * Math.PI / 2 : (id === "water" || id === "lilypond" ? 0 : ((i * 13) % 3 - 1) * .15);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    m.userData.i = i; m.userData.id = id; g.add(m);
    if (full) { const cat0 = catOf(id), F0 = FPF(id); built.add(key + id); if (F0 === 2 || cat0 === "house" || cat0 === "shop" || cat0 === "special") addAO(g, x, TOP + hl(i) * HH, z, F0 * CS * 1.15); else if (cat0 === "deco" || cat0 === "plant") addAO(g, x, TOP + hl(i) * HH, z, CS * .7);
      if (cat0 === "house") houseDetails(g, x, TOP + hl(i) * HH, z, i, m.rotation.y);
      if (cat0 === "plant" && !/^(water|lilypond|mossstone|reeds)$/.test(id)) { m.userData.wind = i * 1.7; m.userData.windH = DECID.has(id) || /pine|palm|birch|oak|willow|maple|cherry|apple|tree|bamboo/.test(id) ? 1 : .6; }
      if (prev && prev.isl === isl && !prev.set.has(key + id)) popIn(m, g); }
    if (full) { const c1 = catOf(id); if ((c1 === "house" || c1 === "shop") && FPF(id) === 2) addGlowPad(g, x, TOP + hl(i) * HH, z, m.rotation.y, .9); }
    if (catOf(id) === "shop" && full) { const cs = closedSign(); cs.visible = !isOpen(id); m.add(cs); }
    if (SEASON === "winter" && !NOCAP.has(id)) snowCap(g, m);
  });
  let nl = 0; Object.entries(user.lamps || {}).forEach(([key, o]) => { const [li, ci] = key.split(":").map(Number); if (li !== isl || !(ci >= 0 && ci < SIZE * SIZE)) return;
    const [cx, cz] = cell(ci), x = cx + o[0] * CS, z = cz + o[1] * CS, y = TOP + hl(ci) * HH; g.add(makeLamp(x, y, z, nl++ < 6)); });
  const occ = covered(city);
  if (full) for (let i = 0; i < SIZE * SIZE; i++) { // Gras-Büschel und Kiesel auf leeren Feldern
    if (occ.has(i) || gOf(i) || rnd(i * 3.7 + isl) > .14) continue;
    const [x, z] = cell(i), ox = (rnd(i + 1.3) - .5) * .3, oz = (rnd(i + 2.9) - .5) * .3, y0 = hl(i) * HH;
    if (rnd(i * 1.9) < .7) { for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.035, .16 + rnd(i + k) * .1, 4), M(SEASON_COL.tuft)); c.position.set(x + ox + (k - 1) * .05, TOP + y0 + .08, z + oz + (k % 2) * .04); c.rotation.z = (k - 1) * .3; g.add(c); } }
    else { const p = new THREE.Mesh(new THREE.DodecahedronGeometry(.07, 0), M(C.rock)); p.scale.y = .55; p.position.set(x + ox, TOP + y0 + .02, z + oz); g.add(p); }
    if (rnd(i * 5.3 + isl) < .5) { const cols = SEASON_DOTS[SEASON]; for (let k = 0; k < 4; k++) { // Laub, Blüten oder Schneehäufchen
      const d = new THREE.Mesh(SEASON === "winter" ? new THREE.SphereGeometry(.06, 6, 4) : new THREE.CircleGeometry(.04, 5), M(cols[k % cols.length]));
      if (SEASON === "winter") d.scale.y = .35; else d.rotation.x = -Math.PI / 2;
      d.position.set(x - ox * .8 + (rnd(i + k * 7.1) - .5) * .5, TOP + y0 + .012, z - oz * .8 + (rnd(i + k * 3.3) - .5) * .5); g.add(d); } }
  }
  return g;
}
let curTheme = -1, curLobes = -1;
let lampTex = null;
function glowTexture() { if (lampTex) return lampTex; const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,226,150,1)"); gr.addColorStop(.35, "rgba(255,200,110,.45)"); gr.addColorStop(1, "rgba(255,190,90,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return lampTex = new THREE.CanvasTexture(c); }
function makeLamp(x, y, z, real) {
  const m = MODELS.lantern(); m.scale.setScalar(.75); m.position.set(x, y, z); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.userData.lamp = 1;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  halo.scale.setScalar(.7); halo.position.y = .62; halo.userData.lampGlow = .95; m.add(halo);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(.95, 24), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffcf7a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = .02 / .75; pool.userData.lampGlow = .55; m.add(pool);
  if (real) { const l = new THREE.PointLight(0xffc870, 0, 2.6, 1.6); l.position.y = .7; l.userData.lampLight = 1; m.add(l); }
  return m;
}
function buildCity(city, theme, user = {}) {
  const k = JSON.stringify([city || [], theme, user.rot || {}, user.ground || {}, user.wishText || "", user.height || {}, user.paint || {}, user.off || {}, user.crops || {}, user.totalMin || 0, user.lamps || {}]);
  if (k === cityKey) return; cityKey = k;
  waterCells = new Set(); covered(city).forEach((a, i) => { const id = city[a]; if (id === "water" || id === "lilypond") waterCells.add(i); });
  hMap = heightsOf(user, theme); stairInfo = {}; riverCells = new Set(); curCity = city || [];
  const gr = user.ground || {}; for (const k in gr) { const [a, i] = k.split(":"); if (+a === theme && gr[k] === "river") { riverCells.add(+i); waterCells.add(+i); } }
  (city || []).forEach((id, i) => { if (id === "riverbridge") waterCells.delete(i); });
  (city || []).forEach((id, i) => { if (id === "stairs" || id === "ladder") stairInfo[i] = { d: ROT_DIR[((user.rot || {})[theme + ":" + i] || 0) % 4], h: hOf(i) }; });
  gridG.children.forEach(t => { t.position.y = TOP + .012 + hOf(t.userData.i) * HH; });
  const lobes = Math.min(6, Math.floor((user.totalMin || 0) / 600));
  if (theme !== curTheme || lobes !== curLobes) { curTheme = theme; curLobes = lobes; baseG.clear(); makeBase(baseG, theme, lobes); }
  navSetup(city || [], theme, user); PEEK_MATS.length = 0; GLOW_PADS.length = 0; cityG.clear(); fillCity(cityG, city, theme, user); spawnLife(city || [], theme, user); collectFx(); spawnRiverFlies(); buildFest(theme);
}
// andere Inseln rund um die aktive verteilen
let ghostKey = "";
function slot(d) { const s = Math.sign(d), n = Math.abs(d); return [s * (13 + (n - 1) * 11), -1.2 * n, -3 - n * 4]; }
function buildGhosts(list, active, user = {}) {
  const k = JSON.stringify([list, active, user.rot || {}, user.ground || {}, user.height || {}, user.paint || {}, user.off || {}, user.lamps || {}]);
  if (k === ghostKey) return; ghostKey = k;
  ghostG.clear();
  list.forEach((city, j) => {
    if (j === active || !city) return;
    const g = new THREE.Group(); makeBase(g, j); fillCity(g, city, j, user, false);
    const [x, y, z] = slot(j - active); g.position.set(x, y, z); g.userData.phase = j * 1.7;
    ghostG.add(g);
  });
}


// ---------- Nachbarinseln der Freunde am Himmel ----------
const nbG = new THREE.Group(); scene.add(nbG); let nbKey = "";
function buildNeighbors(list) { const k = JSON.stringify((list || []).map(u => [u.id, u.name, u.city])); if (k === nbKey) return; nbKey = k; nbG.clear();
  (list || []).slice(0, 3).forEach((u, j, a) => { const g = new THREE.Group(); makeBase(g, 0); fillCity(g, u.city || [], 0, u, false);
    const x = (j - (a.length - 1) / 2) * 10, y = -2.6 + (j % 2) * .8, z = -17 - (j % 2) * 3; g.position.set(x, y, z); g.scale.setScalar(.55); g.userData.nb = u.id; g.userData.phase = j * 2.1 + 1;
    const tag = nameTag(u.name, false); tag.scale.multiplyScalar(3.2); tag.position.set(0, TOP + 3.4, 0); g.add(tag); nbG.add(g);
    // lange Hängebrücke von der eigenen Insel zur Nachbarinsel
    const A = new THREE.Vector3(x * .12, TOP - .05, -HALF * 1.3), B = new THREE.Vector3(x, y + TOP * .55, z + HALF * 1.3 * .55), n = 40, dir = B.clone().sub(A);
    const rope = [], plank = new THREE.BoxGeometry(.5, .04, .16), pm = M(0xb08458);
    for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().addScaledVector(dir, t); p.y -= Math.sin(t * Math.PI) * 1.6; rope.push(p);
      if (i % 2 === 0) { const pl = new THREE.Mesh(plank, pm); pl.position.copy(p); pl.lookAt(p.x + dir.x, p.y, p.z + dir.z); nbG.add(pl); } }
    [-.25, .25].forEach(o => { const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(o), pts = rope.map(p => p.clone().add(side).add(new THREE.Vector3(0, .3, 0)));
      nbG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x7a5a40 }))); }); });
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
  walkPath = []; walkTarget.set(start.x * .97, TOP, start.z * .97); walking = true; if (walker.userData.sitting) { standUp(walker); setSitBtn(); }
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
  leaveRoom();
  opts = o;
  if (mountEl !== el) {
    mountEl = el; el.prepend(renderer.domElement);
    isMini = !!o.mini; controls.enabled = !isMini; controls.autoRotate = isMini; controls.autoRotateSpeed = .8;
    if (isMini) setWalk(false);
    resetView(isMini); resize();
  }
  const list = [user.city || []]; const ex = user.islands || {};
  for (let j = 1; j <= 7; j++) list[j] = ex[j] || null;
  const act = Math.min(o.island || 0, list.length - 1);
  buildCity(list[act] || [], act, user);
  curAct = act; curList = list; bridgeStyle = user.bridge || "wood";
  const bk = list.map(c => c ? 1 : 0).join("") + "|" + act + "|" + bridgeStyle;
  if (bk !== bridgeKey) { bridgeKey = bk; buildBridges(); }
  bridgeG.visible = !isMini;
  if (shiftBy) { // nach Brückenüberquerung: Welt neu angeordnet, Kamera und Figur nahtlos mitnehmen
    camera.position.sub(shiftBy); controls.target.sub(shiftBy);
    walker.position.set(endLocal.x, TOP, endLocal.z);
    walkPath = []; walkTarget.set(endLocal.x * .8, TOP, endLocal.z * .8); walking = true; if (walker.userData.sitting) { standUp(walker); setSitBtn(); }
    shiftBy = null; endLocal = null;
    if (goalIsland !== null) { if (goalIsland === act) goalIsland = null; else { const g = goalIsland; setTimeout(() => walkToIsland(g), 300); } }
  }
  dress(walker, o.myAvatar, "w"); dress(resident, user.avatar, "r"); setPet(o.pet);
  resident.visible = !isMini && !(walkMode && o.editable);
  ghostG.visible = !isMini; if (!isMini) buildGhosts(list, act, user);
  nbG.visible = !isMini; if (!isMini) buildNeighbors(o.neighbors);
  gridG.visible = !!(o.editable && o.highlight) && !walkMode;
  gridG.children.forEach(t => { t.material.opacity = t.userData.i === o.moveFrom ? .55 : .14; });
}

function setWalk(on) {
  walkMode = on; walker.visible = on; walking = false; crossing = null; pendingBridge = null; resident.visible = !isMini && !(on && opts.editable);
  document.getElementById("wWalk")?.classList.toggle("on", on);
  if (!on) standUp(walker); setSitBtn();
  ["wWave", "wSit"].forEach(id => document.getElementById(id)?.classList.toggle("hidden", !on));
  if (on) { walker.position.set(0, TOP, HALF - .5); controls.target.set(0, 0, HALF - .5); camera.position.set(3, 4, HALF + 5); }
  else resetView(isMini);
  gridG.visible = !on && !!(opts.editable && opts.highlight);
}
document.getElementById("wWalk").onclick = () => setWalk(!walkMode);
document.getElementById("wReset").onclick = () => { setWalk(false); };

// Tippen vs. Ziehen unterscheiden
let down = null, gDrag = null;
function planeHit(e) { const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
  const hit = new THREE.Vector3(); for (let h = 2; h >= 0; h--) { if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TOP + h * HH) - root.position.y), hit)) continue; const ci = cellAt(hit.x, hit.z); if (h === 0 || (ci >= 0 && hOf(ci) >= h)) return hit; } return null; }
renderer.domElement.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY };
  if (buildG.children.length && !inRoom && !walkMode) { const m = buildG.children[0]; const hit = planeHit(e); const near = hit && Math.hypot(hit.x - m.position.x, hit.z - m.position.z) < Math.max(.45, FPF(m.userData.id || "") * CS * .75);
    const onModel = ray.intersectObjects(buildG.children, true).length > 0; if (near || onModel) { gDrag = { last: -1 }; controls.enabled = false; } } });
renderer.domElement.addEventListener("pointermove", e => { if (!gDrag) return; const hit = planeHit(e); if (!hit) return;
  const cx = Math.floor((hit.x + HALF) / CS), cz = Math.floor((hit.z + HALF) / CS); if (cx < 0 || cz < 0 || cx >= SIZE || cz >= SIZE) return; const ci = cz * SIZE + cx;
  if (ci !== gDrag.last) { gDrag.last = ci; window.onGhostDrag && window.onGhostDrag(ci, (hit.x + HALF) / CS - cx, (hit.z + HALF) / CS - cz); } });
const endDrag = () => { if (gDrag) { gDrag = null; controls.enabled = true; return true; } return false; };
renderer.domElement.addEventListener("pointercancel", endDrag);
renderer.domElement.addEventListener("pointerup", e => {
  if (endDrag()) { down = null; return; }
  if (!down || isMini) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 6) return;
  if (inRoom) return roomPick(e);
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = new THREE.Vector3();
  { const gh = ray.intersectObjects(giftG.children, true)[0]; if (gh) { let o = gh.object; while (o && !o.userData.gift) o = o.parent; if (o && window.onGiftTap) { window.onGiftTap(o.userData.gift); return; } } }
  { const rh = ray.intersectObjects(lifeG.children, true)[0]; if (rh) { let o = rh.object; while (o && !o.userData.res && !o.userData.visitor) o = o.parent; if (o && o.userData.visitor) { visitorTalk(o); return; } if (o && talkTo(o)) return; } }
  if (nbG.visible) { const nh = ray.intersectObjects(nbG.children.filter(g => g.userData.nb), true)[0]; if (nh) { let o = nh.object; while (o && !o.userData.nb) o = o.parent; if (o && window.onNeighborTap) { window.onNeighborTap(o.userData.nb); return; } } }
  { const th = ray.intersectObjects(cityG.children, true)[0]; if (th) { let o = th.object; while (o && o.parent !== cityG && o.parent) o = o.parent; if (o && o.userData.id === "telescope" && !scope && (!opts.editable || !window.HUSS_SEL || !window.HUSS_SEL())) { if (env.dark < .45) { if (window.onScope) window.onScope(null); } else { const n = showConstellation(); if (window.onScope) window.onScope(n); } return; } } }
  { const sh = ray.intersectObjects(cityG.children, true)[0]; if (sh && window.onShopTap) { let o = sh.object; while (o && o.parent !== cityG && o.parent) o = o.parent; const id = o && o.userData.id; if (id && catOf(id) === "shop" && window.onShopTap(id, o.userData.i)) return; } }
  if (walkMode && !crossing && bridgeG.visible) {
    const bh = ray.intersectObjects(bridgeG.children, false).find(x => x.object.userData.br !== undefined);
    if (bh) { const br = bridges[bh.object.userData.br]; if (br && (br.a === curAct || br.b === curAct)) { goalIsland = null; startBridge(br); return; } }
  }
  let found = false;
  for (let h = 2; h >= 0; h--) {
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TOP + h * HH) - root.position.y), hit)) continue;
    const ci = cellAt(hit.x, hit.z); if (h === 0 || (ci >= 0 && hOf(ci) >= h)) { found = true; break; }
  }
  if (!found) return;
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
    const lim = HALF - .15; walkPath = findPath(walker.position.x, walker.position.z, Math.max(-lim, Math.min(lim, lx)), Math.max(-lim, Math.min(lim, lz)), !!boatId); const p0 = walkPath.shift(); walkTarget.set(p0[0], TOP, p0[1]); walking = true; if (walker.userData.sitting) { standUp(walker); setSitBtn(); } return;
  }
  if (walkMode) return;
  const cx = Math.floor((lx + HALF) / CS), cz = Math.floor((lz + HALF) / CS);
  if (cx < 0 || cz < 0 || cx >= SIZE || cz >= SIZE) return;
  if (opts.editable && window.tileClick) window.tileClick(cz * SIZE + cx, (lx + HALF) / CS - cx, (lz + HALF) / CS - cz);
});

// ---------- Boden-Vorschaubilder für den Laden ----------
["path", "cobble", "sand", "meadow", "soil", "river", "street", "rail", "sidewalk", "boardwalk", "steps", "flowerpath"].forEach(t => { MODELS["g_" + t] = () => { const g = makeGround(t, 27, () => false); g.position.set(0, 0, 0); return g; }; });
MODELS.g_grass = () => grp(box(.98, .02, .98, C.grass, .01));

// ---------- Tageszeit, Jahreszeit & Wetter (Graz) ----------
const env = { phase: "day", dark: 0, season: SEASON, weather: null, sunrise: null, sunset: null, sky: ["#68aee6", "#9ea0db", "#c4a3d4"] };
function approxSun(d) {
  const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const len = 12.2 + 3.7 * Math.cos(2 * Math.PI * (doy - 172) / 365);
  const dst = d.getTimezoneOffset() < new Date(d.getFullYear(), 0, 1).getTimezoneOffset() ? 1 : 0;
  const noon = 11.95 + dst; return [noon - len / 2, noon + len / 2];
}
const PAL = {
  night: { sky: ["#151c40", "#272b5e", "#3f316e"], hemi: .5, hc: 0x8a9ad8, hg: 0x2a2350, sc: 0xa8c0ff, si: .5, dark: 1 },
  dawn:  { sky: ["#7f9be0", "#e3a6bd", "#f7c49a"], hemi: 1.2, hc: 0xffe6d6, hg: 0xb8a6e0, sc: 0xffc89a, si: 1.6, dark: .3 },
  day:   { sky: ["#68aee6", "#9ea0db", "#c4a3d4"], hemi: 1.6, hc: 0xffffff, hg: 0xb8a6e0, sc: 0xfff4e0, si: 2.2, dark: 0 },
  dusk:  { sky: ["#5a6bc4", "#c48bb8", "#f2a07a"], hemi: 1.1, hc: 0xffd9c4, hg: 0x8a78c8, sc: 0xffa070, si: 1.5, dark: .45 },
};
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
function mixPal(a, b, t) {
  return { sky: a.sky.map((c, k) => "#" + lerpC(c, b.sky[k], t).getHexString()), hemi: a.hemi + (b.hemi - a.hemi) * t, hc: lerpC(a.hc, b.hc, t), hg: lerpC(a.hg, b.hg, t),
    sc: lerpC(a.sc, b.sc, t), si: a.si + (b.si - a.si) * t, dark: a.dark + (b.dark - a.dark) * t };
}
function timePal(now) {
  const h = now.getHours() + now.getMinutes() / 60;
  const [sr, ss] = env.sunrise != null ? [env.sunrise, env.sunset] : approxSun(now);
  const K = [[sr - 1, "night"], [sr, "dawn"], [sr + 1.5, "day"], [ss - 1.5, "day"], [ss, "dusk"], [ss + 1, "night"]];
  if (h <= K[0][0] || h >= K[5][0]) { env.phase = "night"; return mixPal(PAL.night, PAL.night, 0); }
  for (let k = 0; k < K.length - 1; k++) if (h >= K[k][0] && h < K[k + 1][0]) {
    const t = (h - K[k][0]) / (K[k + 1][0] - K[k][0]);
    env.phase = t < .5 ? K[k][1] : K[k + 1][1];
    env.sunT = (h - sr) / (ss - sr);
    return mixPal(PAL[K[k][1]], PAL[K[k + 1][1]], t);
  }
  return mixPal(PAL.day, PAL.day, 0);
}
function kindOf(c) { return c <= 1 ? "clear" : c <= 3 ? "cloudy" : c === 45 || c === 48 ? "fog" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : c >= 95 ? "storm" : c >= 51 ? "rain" : "cloudy"; }
const WLABEL = { clear: "klar", cloudy: "bewölkt", fog: "Nebel", rain: "Regen", snow: "Schnee", storm: "Gewitter" };
// Sterne
const stars = (() => { const n = 400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * .9 + .05, r = 90;
  p[i * 3] = Math.cos(a) * Math.cos(e) * r; p[i * 3 + 1] = Math.sin(e) * r - 10; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .5, transparent: true, opacity: 0, depthWrite: false, fog: false })); scene.add(m); return m; })();
// Regen & Schnee
const RAIN_N = 700, rainPos = new Float32Array(RAIN_N * 6);
for (let i = 0; i < RAIN_N; i++) { const x = (Math.random() - .5) * 24, y = Math.random() * 14 - 4, z = (Math.random() - .5) * 24; rainPos.set([x, y, z, x - .05, y - .45, z], i * 6); }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: .55 })); rain.visible = false; scene.add(rain);
const SNOW_N = 500, snowPos = new Float32Array(SNOW_N * 3);
for (let i = 0; i < SNOW_N; i++) snowPos.set([(Math.random() - .5) * 24, Math.random() * 14 - 4, (Math.random() - .5) * 24], i * 3);
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: .12, transparent: true, opacity: .9, depthWrite: false })); snow.visible = false; scene.add(snow);
scene.fog = new THREE.Fog(0xc4a3d4, 40, 120);
function glowTex(inner, outer) { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const x = cv.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(.22, inner); g.addColorStop(.3, outer); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
const sunSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("#fff6d8", "rgba(255,214,120,.45)"), fog: false, depthWrite: false, transparent: true }));
const moonSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("#f4f2ff", "rgba(190,200,255,.25)"), fog: false, depthWrite: false, transparent: true }));
sunSp.renderOrder = moonSp.renderOrder = -1; // Sonne & Mond zeichnet die App im Hintergrund (scheint durch die Welt)
function placeOrb(sp, f, size) { const a = Math.PI * (1 - f); sp.position.set(Math.cos(a) * 70, -6 + Math.sin(a) * 38, -60); sp.scale.setScalar(size); }
let flash = 0;
const SFX_N = 90, sPos = new Float32Array(SFX_N * 3), sCol = new Float32Array(SFX_N * 3), sSeed = [];
for (let i = 0; i < SFX_N; i++) { sPos.set([(Math.random() - .5) * 16, Math.random() * 8 - 1, (Math.random() - .5) * 16], i * 3); sSeed.push(Math.random() * 10);
  const c = new THREE.Color({ autumn: [0xe8903a, 0xd9603a, 0xf2c14b], spring: [0xffb3cf, 0xffd6e6, 0xffffff], summer: [0xfff27a, 0xffe27a, 0xd8ff7a], winter: [0xffffff, 0xeaf2ff, 0xffffff] }[SEASON][i % 3]); sCol.set([c.r, c.g, c.b], i * 3); }
const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute("color", new THREE.BufferAttribute(sCol, 3));
const seasonFx = new THREE.Points(sGeo, new THREE.PointsMaterial({ size: SEASON === "summer" ? .09 : .11, vertexColors: true, transparent: true, opacity: .9, depthWrite: false }));
root.add(seasonFx);
function animateSeason(dt, t) {
  const kind = env.weather ? env.weather.kind : "clear", firefly = SEASON === "summer";
  seasonFx.visible = !isMini && (kind === "clear" || kind === "cloudy") && (!firefly || env.dark > .4) && SEASON !== "winter";
  if (!seasonFx.visible) return; const p = sGeo.attributes.position.array;
  for (let i = 0; i < SFX_N; i++) { const o = i * 3, sd = sSeed[i];
    if (firefly) { p[o] += Math.sin(t * .7 + sd) * dt * .3; p[o + 1] = .3 + (sd % 2) + Math.sin(t * 1.3 + sd) * .25; p[o + 2] += Math.cos(t * .6 + sd) * dt * .3; }
    else { p[o + 1] -= dt * (SEASON === "autumn" ? .55 : .35); p[o] += Math.sin(t * 1.4 + sd) * dt * .5 + dt * .15; p[o + 2] += Math.cos(t + sd) * dt * .25;
      if (p[o + 1] < -1) { p[o + 1] = 7; p[o] = (Math.random() - .5) * 16; p[o + 2] = (Math.random() - .5) * 16; } } }
  if (firefly) seasonFx.material.opacity = .55 + Math.sin(t * 3) * .35;
  sGeo.attributes.position.needsUpdate = true;
}
function applyEnv() {
  const P = timePal(new Date()), kind = env.weather ? env.weather.kind : "clear";
  const grey = { clear: 0, cloudy: .35, fog: .45, rain: .5, snow: .3, storm: .65 }[kind];
  env.sky = P.sky.map(c => "#" + lerpC(c, P.dark > .6 ? "#2a2e45" : "#9aa1b8", grey).getHexString());
  env.dark = P.dark;
  hemi.intensity = hemi.userData.base = P.hemi * (1 - grey * .35); hemi.color.copy(P.hc); hemi.groundColor.copy(P.hg);
  sun.color.copy(P.sc); sun.intensity = P.si * (1 - grey * .6);
  const a = env.phase === "night" ? .6 : Math.max(.05, Math.min(.95, env.sunT ?? .5)) * Math.PI;
  sun.position.set(Math.cos(a) * 12, 4 + Math.sin(a) * 9, 5);
  stars.material.opacity = Math.max(0, P.dark - .4) * (1 - grey) * 1.6;
  { const f = env.sunT ?? .5, low = Math.min(1, Math.abs(f - .5) * 2), warm = Math.max(0, (low - .7) / .3);
    sunSp.visible = f > -.06 && f < 1.06 && env.phase !== "night"; placeOrb(sunSp, f, 9 + warm * 7);
    sunSp.material.color.copy(lerpC("#ffffff", "#ff9a5a", warm)); sunSp.material.opacity = 1 - grey * .75;
    const now = new Date(), h = now.getHours() + now.getMinutes() / 60, [sr, ss] = env.sunrise != null ? [env.sunrise, env.sunset] : approxSun(now);
    const nl = 24 - (ss - sr), mf = ((h - ss + 24) % 24) / nl; env.moonT = mf;
    moonSp.visible = mf > 0 && mf < 1 && P.dark > .4; placeOrb(moonSp, mf, 6); moonSp.material.opacity = (1 - grey * .8) * Math.min(1, (P.dark - .4) * 2.5); }
  cloudMat.color.copy(lerpC(P.dark > .6 ? "#5a5f8a" : "#ffffff", "#8e94a8", grey * 1.2));
  clouds.forEach(c => c.visible = !c.userData.extra || grey > .2);
  scene.fog.color.set(env.sky[2]);
  scene.fog.near = kind === "fog" ? 8 : 40; scene.fog.far = kind === "fog" ? 40 : 120;
  rain.visible = kind === "rain" || kind === "storm"; snow.visible = kind === "snow";
  const win = M(C.win); win.emissive.set(0xffcf70); win.emissiveIntensity = P.dark * .9;
  if (window.onEnv) window.onEnv({ ...env });
}
async function fetchWeather() {
  try {
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=15.44&current=weather_code,temperature_2m&daily=sunrise,sunset&timezone=Europe%2FVienna&forecast_days=1");
    const j = await r.json(); const c = j.current.weather_code, kind = kindOf(c);
    env.weather = { code: c, kind, temp: Math.round(j.current.temperature_2m), label: WLABEL[kind] };
    const hh = t => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; };
    env.sunrise = hh(j.daily.sunrise[0]); env.sunset = hh(j.daily.sunset[0]);
  } catch (e) { }
  applyEnv();
}
applyEnv(); fetchWeather(); setInterval(fetchWeather, 15 * 60e3); setInterval(applyEnv, 60e3);

// ---------- Tiere ----------
const lifeG = new THREE.Group(); root.add(lifeG);
const birdG = new THREE.Group(); scene.add(birdG);
let critters = [];
function wingPair(col, w, h) { const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, flatShading: true });
  [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.x = s * w / 2; const piv = new THREE.Group(); piv.add(p); piv.userData.s = s; g.add(piv); }); return g; }
function makeCat(col) { const g = new THREE.Group(); const b = ball(.1, col, 0, .1, 0, 1); b.scale.set(.8, .75, 1.3); const h = ball(.075, col, 0, .19, .14, 1);
  g.add(b, h, at(roof(.03, .06, col, 0, 3), -.04, .26, .14), at(roof(.03, .06, col, 0, 3), .04, .26, .14), ball(.012, 0x333344, -.03, .2, .205), ball(.012, 0x333344, .03, .2, .205));
  const tail = box(.025, .025, .2, col, 0); tail.position.set(0, .16, -.2); tail.rotation.x = .7; g.add(tail); g.userData.tail = tail; g.traverse(o => o.castShadow = true); return g; }
function randAvatar(seed) { const pick = (arr, o = 0) => arr[Math.floor(rnd(seed + o + arr.length) * arr.length)];
  return { skin: pick(["s1", "s2", "s3", "s4"]), hair: pick(Object.keys(HAIR), 1), style: pick(Object.keys(HAIRSTYLES), 6), topStyle: pick(["tee", "tee", "hoodie", "sweater", "shirt", "tank"], 7), bottom: pick(["pants", "pants", "jeans", "shorts", "skirt", "dress"], 8), bcol: pick(["denim", "navy", "khaki", "grey", "black", "beige", "pink", "lilac", "sage", "red"], 9), shoes: pick(["white", "black", "brown", "red", "pink"], 10), top: pick(Object.keys(TOPS), 2), hat: rnd(seed + 2) < .45 ? pick(Object.keys(HATS), 3) : "", acc: rnd(seed + 5) < .25 ? pick(["glasses", "scarf", "backpack", "balloon"], 4) : "" }; }
function bubble(text, w = .9) {
  const cv = document.createElement("canvas"); cv.width = 320; cv.height = 110; const x = cv.getContext("2d"); x.font = "700 30px Nunito, sans-serif";
  let t = text; while (x.measureText(t).width > 280 && t.length > 4) t = t.slice(0, -2); if (t !== text) t += "…"; const tw = Math.min(300, x.measureText(t).width + 36);
  x.fillStyle = "#fff"; x.beginPath(); x.roundRect((320 - tw) / 2, 6, tw, 66, 22); x.fill(); x.beginPath(); x.moveTo(150, 70); x.lineTo(160, 96); x.lineTo(172, 70); x.fill();
  x.fillStyle = "#3b3f78"; x.textAlign = "center"; x.fillText(t, 160, 50);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(w, w * 110 / 320, 1); sp.renderOrder = 5; return sp;
}
function makeDuck() { const g = grp(ball(.08, 0xffffff, 0, .05, 0, 1), ball(.05, 0xffffff, 0, .13, .06, 1), at(roof(.02, .05, 0xf09a3a, 0, 4), 0, .12, .12)); g.children[0].scale.set(.9, .7, 1.2); g.children[2].rotation.x = Math.PI / 2; return g; }
function freeCells(city, user, isl) { const occ = covered(city), gr = user.ground || {}, out = []; for (let i = 0; i < SIZE * SIZE; i++) if ((!occ.has(i) || city[occ.get(i)] === "road") && gr[isl + ":" + i] !== "river") out.push(i); return out; }
const resSeed = (isl, i) => isl * 97 + i * 1.37 + 11;
function resName(isl, i) { const s0 = resSeed(isl, i); return RES_NAMES[Math.floor(rnd(s0 + 3.3) * RES_NAMES.length)] + " " + RES_LAST[Math.floor(rnd(s0 + 8.1) * RES_LAST.length)]; }
const RES_LAST = ["Sonnberg", "Moos", "Klee", "Wiesel", "Birke", "Sternau", "Fink", "Lind", "Hase", "Bach", "Rosental", "Eich", "Wolke", "Teich"];
const RES_NAMES = ["Mila", "Theo", "Lotte", "Finn", "Ida", "Jonas", "Emma", "Paul", "Nele", "Ben", "Frieda", "Oskar", "Lina", "Karl", "Rosa", "Juri", "Malu", "Anton", "Greta", "Levi", "Hanna", "Moritz", "Smilla", "Emil"];
function resLine(city) {
  const has = id => city.includes(id), L = ["Schön, dass du da bist!", "Wie läuft das Lernen?", "Heute ist so ein schöner Tag.", "Du schaffst das!", "Ich mag deine Insel.", "Kleine Pausen sind wichtig!"];
  if (has("bakery")) L.push("Die Brötchen hier sind die besten!"); if (has("cafe")) L.push("Ich hole mir gleich einen Kakao."); if (has("library") || has("books")) L.push("Ich lese gerade ein spannendes Buch.");
  if (city.some(id => id === "water" || id === "lilypond")) L.push("Hast du die Enten gesehen?"); if (has("icecream")) L.push("Eis geht immer!");
  if (env.dark > .6) L.push("Gähn … schon spät, oder?"); if (SEASON === "winter") L.push("Brr, ist das kalt!"); if (SEASON === "spring") L.push("Alles blüht so schön!");
  return L[Math.floor(Math.random() * L.length)];
}
function visitorTalk(o) { const k = o.userData.visitor, txt = { merchant: "Seltene Schätze! Schau mal rein", musician: "Ein Lied für deine Insel!", balloon: "Was für eine schöne Aussicht!" }[k];
  o.children.filter(c => c.userData.talk).forEach(c => o.remove(c)); const b = bubble(txt, .8); b.position.y = .7; b.userData.talk = 1; o.add(b); setTimeout(() => o.remove(b), 4000);
  if (window.onVisitorTap) window.onVisitorTap(k, !!opts.editable); }
function talkTo(o) {
  const r = o.userData.res; if (!r) return false; o.children.filter(c => c.userData.talk).forEach(c => o.remove(c));
  const b = bubble(resLine(curCity), .75); b.scale.multiplyScalar(1 / o.scale.x); b.position.y = 1.35; b.userData.talk = Date.now(); o.add(b);
  setTimeout(() => o.remove(b), 4500); if (window.onResidentTalk) window.onResidentTalk(r, !!opts.editable); return true;
}


// ---------- Wegsuche: Fluss nur über Brücken, Wege bevorzugt, Gebäude umgehen ----------

let navBlock = new Set(), navWalk = new Set();
function navSetup(city, isl, user) { navBlock = new Set(); navWalk = new Set(); const occ = covered(city), gr = user.ground || {};
  occ.forEach((a, i) => { const id = city[a]; if (FPF(id) === 2 && id !== "water" && id !== "lilypond") navBlock.add(i); if (id === "riverbridge") navWalk.add(i); });
  for (const k in gr) { const [a, i] = k.split(":"); if (+a === isl && ["path", "cobble", "sidewalk", "boardwalk", "flowerpath", "steps"].includes(gr[k])) navWalk.add(+i); } }
function navOk(i, boat) { return i >= 0 && !navBlock.has(i) && (boat || !waterCells.has(i)); }
function navStep(a, b) { const ha = hOf(a), hb = hOf(b); return ha === hb || !!stairInfo[a] || !!stairInfo[b]; }
function findPath(sx, sz, tx, tz, boat = false) {
  const s0 = cellAt(sx, sz), t0 = cellAt(tx, tz); if (s0 < 0 || t0 < 0) return [[tx, tz]];
  const N = SIZE * SIZE, dist = new Float32Array(N).fill(1e9), prev = new Int16Array(N).fill(-1), done = new Uint8Array(N); dist[s0] = 0;
  for (;;) { let u = -1, best = 1e9; for (let i = 0; i < N; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; } if (u < 0 || u === t0) break; done[u] = 1;
    for (const d of DIRS) { const v = nbr(u, d); if (v < 0 || done[v] || !(navOk(v, boat) || v === t0) || !navStep(u, v)) continue; if (v === t0 && !navOk(v, boat) && waterCells.has(v) && !boat) continue;
      const c = dist[u] + (navWalk.has(v) ? 1 : 2.6); if (c < dist[v]) { dist[v] = c; prev[v] = u; } } }
  let end = t0; if (dist[t0] >= 1e9) { let bd = 1e9; const [tx0, tz0] = cell(t0); for (let i = 0; i < N; i++) if (dist[i] < 1e9) { const [x, z] = cell(i), dd = Math.hypot(x - tx0, z - tz0); if (dd < bd) { bd = dd; end = i; } } }
  const pts = []; for (let i = end; i >= 0 && i !== s0; i = prev[i]) pts.unshift(cell(i)); if (end === t0) { if (pts.length) pts.pop(); pts.push([tx, tz]); } return pts.length ? pts : [cell(s0)]; }
let walkPath = [];
// ---------- Öffnungszeiten, Tagesablauf ----------
const HOURS = { bakery: [6, 18], cafe: [7, 19], market: [7, 14], cinema: [14, 23], pizza: [11, 22], icecream: [11, 20], foodtruck: [11, 20], school: [7, 16], uni: [8, 18], library: [9, 19], teahouse: [10, 20], smithy: [8, 17] };
const catOf = id => (window.HUSS_CAT ? window.HUSS_CAT(id) : null);
const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function isOpen(id, hr = hourNow()) { const [a, b] = HOURS[id] || [8, 20]; return hr >= a && hr < b; }
function closedSign(fp) { const m = sign("GESCHLOSSEN", 0x8a3a3a, "#ffffff", .3); m.position.set(0, .2, .375); m.userData.closed = 1; return m; }
const MORNING = ["bakery", "cafe", "market"], LUNCH = ["pizza", "foodtruck", "cafe", "market", "teahouse"], EVENING = ["cinema", "pizza", "icecream", "teahouse"];
function routineGoal(hr) { return hr < 6 || hr >= 22 ? "home" : hr < 10 ? MORNING : hr < 14 ? LUNCH : hr < 18 ? null : EVENING; }
// ---------- mehr Tiere ----------
function makeBunny(col) { const g = new THREE.Group(); const b = ball(.07, col, 0, .07, 0, 1); b.scale.set(.9, .85, 1.2); g.add(b, ball(.05, col, 0, .13, .07, 1), ball(.02, C.white, 0, .07, -.09));
  [-1, 1].forEach(s => { const e = box(.018, .09, .012, col, 0); e.position.set(s * .02, .2, .06); e.rotation.z = s * .15; g.add(e); }); return g; }
function makeSquirrel() { const g = new THREE.Group(), col = 0xc0703a; const b = ball(.05, col, 0, .06, 0, 1); b.scale.set(.8, 1, 1.1); g.add(b, ball(.035, col, 0, .11, .04, 1));
  const t = ball(.05, 0xd98a4a, 0, .1, -.07, 1); t.scale.set(.7, 1.4, .7); g.add(t); return g; }
function makeFrog() { const g = new THREE.Group(), col = 0x6fbf5a; const b = ball(.05, col, 0, .035, 0, 1); b.scale.set(1.1, .7, 1); g.add(b); [-1, 1].forEach(s => g.add(ball(.015, C.white, s * .025, .07, .03))); return g; }
function makeChicken() { const g = new THREE.Group(); const b = ball(.06, C.white, 0, .07, 0, 1); b.scale.set(.9, .9, 1.2); g.add(b, ball(.035, C.white, 0, .13, .05, 1), at(roof(.012, .03, 0xf09a3a, 0, 4), 0, .13, .09), ball(.015, C.red, 0, .17, .05)); return g; }
function addAnimals(city, isl, free) {
  const pos = ids => { const out = []; city.forEach((id, i) => { if (ids.includes(id)) out.push(cen(i, id)); }); return out; };
  const fp = () => { const i = free[Math.floor(Math.random() * free.length)]; return cell(i ?? 0); };
  const plants = city.filter(id => ["flower", "tulips", "bush", "berrybush", "lavender", "rosebush", "fern", "hedge", "tree", "apple"].includes(id)).length;
  if (free.length) for (let k = 0; k < Math.min(3, Math.floor(plants / 3)); k++) { const o = makeBunny([0xf4f0ea, 0xc8a27a, 0x9a8a80][k % 3]); const [x, z] = fp(); o.position.set(x, TOP, z); lifeG.add(o); critters.push({ type: "hop", o, pick: fp, tx: x, tz: z, wait: rnd(k + isl) * 3, sp: .9, hh: .08 }); }
  const trees = pos(["tree", "oak", "apple", "birch", "pine", "cherry", "willow"]);
  if (trees.length >= 2) for (let k = 0; k < Math.min(2, Math.floor(trees.length / 2)); k++) { const o = makeSquirrel(); const [x, z] = trees[k]; o.position.set(x + .15, TOP, z); lifeG.add(o);
    critters.push({ type: "hop", o, pick: () => { const [a, b] = trees[Math.floor(Math.random() * trees.length)]; return [a + (Math.random() - .5) * .3, b + .2]; }, tx: x, tz: z, wait: 1 + k, sp: 1.3, hh: .06 }); }
  const wet = [...waterCells]; if (wet.length && SEASON !== "winter") for (let k = 0; k < Math.min(3, Math.ceil(wet.length / 6)); k++) { const [x, z] = cell(wet[Math.floor(rnd(k * 7 + isl) * wet.length)]); const o = makeFrog(); o.position.set(x + .2, TOP + .02, z + .18); lifeG.add(o);
    critters.push({ type: "hop", o, pick: () => [x + (Math.random() - .5) * .5, z + (Math.random() - .5) * .5], tx: x, tz: z, wait: 2 + k, sp: .7, hh: .12, frog: 1 }); }
  pos(["beehive"]).forEach(([x, z], j) => { for (let k = 0; k < 4; k++) { const o = ball(.022, C.yellow, x, .4, z); lifeG.add(o); critters.push({ type: "bee", o, x, z, ph: k * 1.6 + j }); } });
  pos(["barn"]).forEach(([x, z], j) => { for (let k = 0; k < 2; k++) { const o = makeChicken(); o.position.set(x + (k - .5) * .3, TOP, z + .65); lifeG.add(o);
    critters.push({ type: "hop", o, pick: () => [x + (Math.random() - .5) * .9, z + .55 + Math.random() * .4], tx: x, tz: z + .65, wait: k, sp: .5, hh: .02, peck: 1 }); } });
}

// ---------- Verkehr ----------
function makeCar(col) { const g = new THREE.Group(); g.add(rbox(.16, .07, .28, col, 0, .07, 0), rbox(.14, .07, .14, col, 0, .135, -.02), rbox(.142, .05, .1, C.win, 0, .14, .035), rbox(.142, .05, .06, C.win, 0, .14, -.075));
  [[-.08, .09], [.08, .09], [-.08, -.09], [.08, -.09]].forEach(([x, z]) => { const w = cyl(.035, .035, .03, 0x2a2a35, 10, 0); w.rotation.z = Math.PI / 2; w.position.set(x, .035, z); g.add(w); });
  const lights = []; [-.05, .05].forEach(x => { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(.015, 0), new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xffe9a0, emissiveIntensity: .2 })); l.position.set(x, .08, .142); g.add(l); lights.push(l); });
  g.userData.lights = lights; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
function makeRider(seed) { const g = new THREE.Group(); const b = bike(C.mint, 1.4); b.rotation.y = Math.PI / 2; g.add(b); const a = makeAvatar(randAvatar(seed)); a.scale.setScalar(.32); sitPose(a); a.position.set(0, .05, 0); g.add(a); return g; }
function spawnTraffic(city, isl, user) {
  const gr = user.ground || {}, gAt = i => gr[isl + ":" + i], streets = [], walks = [];
  for (let i = 0; i < SIZE * SIZE; i++) { const t = gAt(i); if (t === "street") streets.push(i); if (t === "sidewalk") walks.push(i); }
  const lane = (cells, n, make, sp, off) => { if (cells.length < 2) return; const set = new Set(cells);
    for (let k = 0; k < n; k++) { const i0 = cells[Math.floor(rnd(isl * 13 + k * 5.1 + cells.length) * cells.length)], o = make(k); lifeG.add(o); const c = { type: "veh", o, set, cur: i0, prev: -1, next: i0, prog: 0, sp, off }; vehNext(c); critters.push(c); } };
  const cols = [C.red, C.blue, C.yellow, C.mint, 0xffffff, C.purple, 0xf09a3a];
  lane(streets, Math.min(5, Math.floor(streets.length / 3)), k => makeCar(cols[(k + isl) % cols.length]), .55, .11);
  lane(walks, Math.min(3, Math.floor(walks.length / 3)), k => makeRider(isl * 17 + k * 3.7), .35, .1);
  const rails = []; for (let i = 0; i < SIZE * SIZE; i++) if (gAt(i) === "rail") rails.push(i);
  if (city.includes("station") && rails.length >= 3) { const set = new Set(rails), start = rails[0];
    const mk = () => { const t = new THREE.Group(); [[C.red, 1, .1], [C.yellow, 0, -.12]].forEach(([col, loco, z]) => { const car = grp(rbox(.15, .12, .2, col, 0, .1, z), rbox(.152, .05, .12, C.win, 0, .14, z)); if (loco) car.add(at(cyl(.025, .025, .07, 0x3a3a48, 8, 0), 0, .2, z + .05), at(cyl(.035, .035, .02, 0xffe9a0, 10, 0), 0, .1, z + .1)); t.add(car); }); t.traverse(o => { if (o.isMesh) o.castShadow = true; }); return t; };
    const o = mk(); lifeG.add(o); const c = { type: "veh", o, set, cur: start, prev: -1, next: start, prog: 0, sp: .5, off: 0, rail: 1 }; vehNext(c); critters.push(c); }
  else if (city.includes("station")) { const R = HALF * 1.22; const track = new THREE.Mesh(new THREE.TorusGeometry(R, .025, 4, 96), M(0x8a8a98)); track.rotation.x = Math.PI / 2; track.position.y = TOP + .02; lifeG.add(track);
    const sl = new THREE.Mesh(new THREE.TorusGeometry(R, .07, 3, 96), M(0x7a5a40)); sl.rotation.x = Math.PI / 2; sl.scale.z = .2; sl.position.y = TOP + .005; lifeG.add(sl);
    const train = new THREE.Group(); [[C.red, 1], [C.yellow, 0], [C.blue, 0]].forEach(([col, loco], k) => { const car = new THREE.Group(); car.add(rbox(.16, .14, .3, col, 0, .1, 0), rbox(.162, .05, .2, C.win, 0, .14, 0)); if (loco) car.add(at(cyl(.03, .03, .08, 0x3a3a48, 8, 0), 0, .2, .08)); car.userData.k = k; train.add(car); });
    lifeG.add(train); critters.push({ type: "train", o: train, R }); }
}
function vehNext(c) { const nb = DIRS.map(d => nbr(c.cur, d)).filter(j => j >= 0 && c.set.has(j)); let opt = nb.filter(j => j !== c.prev); if (!opt.length) opt = nb; c.next = opt.length ? opt[Math.floor(Math.random() * opt.length)] : c.cur; }
function animVeh(c, dt, night) { const o = c.o; if (o.userData.lights) o.userData.lights.forEach(l => l.material.emissiveIntensity = .2 + env.dark * 2.2);
  if (c.next === c.cur) { const [x, z] = cell(c.cur); o.position.set(x, TOP + yAt(x, z), z); return; }
  c.prog += dt * c.sp / CS; if (c.prog >= 1) { c.prog -= 1; c.prev = c.cur; c.cur = c.next; vehNext(c); if (c.next === c.cur) return; }
  const [ax, az] = cell(c.cur), [bx, bz] = cell(c.next), dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const x = ax + dx * c.prog - uz * c.off, z = az + dz * c.prog + ux * c.off, want = Math.atan2(ux, uz);
  let dr = want - o.rotation.y; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2; o.rotation.y += dr * Math.min(1, dt * 8);
  o.position.set(x, TOP + yAt(x, z), z); }


// ---------- Insel-Feste ----------
function festToday(d = new Date()) { const m = d.getMonth() + 1, day = d.getDate(), md = m * 100 + day;
  if (md === 101) return { id: "newyear", n: "Neujahr", fw: 1 }; if (md === 1231) return { id: "silvester", n: "Silvester", fw: 1 };
  if (md >= 1224 && md <= 1230) return { id: "lights", n: "Lichterfest" }; if (md >= 320 && md <= 322) return { id: "spring", n: "Frühlingsfest" };
  if (md >= 621 && md <= 623) return { id: "summer", n: "Sommerfest" }; if (md >= 1003 && md <= 1005) return { id: "harvest", n: "Erntefest" }; if (md === 1031) return { id: "halloween", n: "Gruselnacht" }; return null; }
const festG = new THREE.Group(); root.add(festG); let fwT = 0, fwBursts = [];
function buildFest(isl) { festG.clear(); const f = festToday(); if (!f || isMini) return;
  const cols = { lights: [0xffd66b, 0xff9a6a, 0xffffff], spring: [C.pink, C.yellow, C.mint], summer: [C.coral, C.yellow, C.blue], harvest: [0xe8903a, 0xd9603a, 0xf2b84b], halloween: [0xf09a3a, 0x6a4a8a, 0x3a3a48], newyear: [0xffd66b, C.purple, C.blue], silvester: [0xffd66b, C.purple, C.blue] }[f.id];
  for (let r = 0; r < 4; r++) { const a0 = r * Math.PI / 2 + .4, a1 = a0 + Math.PI * .9, p0 = new THREE.Vector3(Math.cos(a0) * HALF * 1.1, TOP + 1.1, Math.sin(a0) * HALF * 1.1), p1 = new THREE.Vector3(Math.cos(a1) * HALF * 1.1, TOP + 1.1, Math.sin(a1) * HALF * 1.1);
    [p0, p1].forEach(p => festG.add(at(cyl(.025, .03, 1.1, C.wood, 6, 0), p.x, TOP + .55, p.z)));
    for (let k = 1; k < 18; k++) { const u = k / 18, q = p0.clone().lerp(p1, u); q.y -= Math.sin(u * Math.PI) * .45; const fl = f.id === "lights" ? new THREE.Mesh(new THREE.IcosahedronGeometry(.035, 0), glowMat(cols[k % 3])) : new THREE.Mesh(new THREE.ConeGeometry(.05, .1, 3), M(cols[k % 3]));
      if (f.id !== "lights") { fl.rotation.x = Math.PI; } else fl.userData.glow = 1; fl.position.copy(q); fl.position.y -= .05; festG.add(fl); } }
  festG.userData.fw = !!f.fw; }
function animFest(dt, t) { festG.visible = !inRoom && !isMini; festG.children.forEach(o => { if (o.userData.glow) o.material.emissiveIntensity = .4 + env.dark * 1.4; });
  if (!festG.userData.fw || env.dark < .5 || inRoom) { fwBursts.forEach(b => festG.remove(b.g)); fwBursts = []; return; }
  fwT -= dt; if (fwT <= 0) { fwT = .7 + Math.random() * 1.2; const g = new THREE.Group(), c = [0xffd66b, C.pink, C.mint, C.blue, 0xff7a5a][Math.floor(Math.random() * 5)]; g.position.set((Math.random() - .5) * 6, TOP + 3 + Math.random() * 1.5, (Math.random() - .5) * 4 - 1);
    for (let k = 0; k < 18; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.04, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true })); const a = k / 18 * Math.PI * 2, e = (rnd(k) - .5) * 1.4; p.userData.v = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); g.add(p); }
    festG.add(g); fwBursts.push({ g, age: 0 }); }
  fwBursts = fwBursts.filter(b => { b.age += dt; b.g.children.forEach(p => { p.position.copy(p.userData.v).multiplyScalar(b.age * 1.4); p.position.y -= b.age * b.age * .4; p.material.opacity = Math.max(0, 1 - b.age / 1.6); }); if (b.age > 1.6) { festG.remove(b.g); return false; } return true; }); }
// ---------- Besondere Besucher ----------
const VISITORS = ["merchant", "musician", "balloon"];
function todaysVisitor() { const d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); return VISITORS[Math.floor(rnd(k * 1.7) * VISITORS.length)]; }
function spawnVisitor(city, isl, user, free) {
  const hr = hourNow(); if (hr < 9 || hr >= 21 || isl !== 0 || !free.length) return;
  const kind = todaysVisitor(), [x, z] = cell(free[Math.floor(rnd(new Date().getDate() * 3.1) * free.length)]);
  const g = new THREE.Group(); g.position.set(x, TOP + yAt(x, z), z); g.userData.visitor = kind;
  if (kind === "merchant") { const cart = grp(rbox(.36, .12, .22, 0x9b6b43, 0, .14, 0), at(tyre(-.14, .08, .12, .07, 0x6a4a30), 0, 0, 0), at(tyre(.14, .08, -.12, .07, 0x6a4a30), 0, 0, 0)); cart.children[1].position.set(-.12, .07, .12); cart.children[2].position.set(.12, .07, .12);
    const roofC = rbox(.42, .02, .28, C.purple, 0, .42, 0); cart.add(roofC, rbox(.02, .28, .02, C.wood, -.18, .28, -.1), rbox(.02, .28, .02, C.wood, .18, .28, -.1)); [C.yellow, C.pink, C.mint].forEach((c2, k) => cart.add(ball(.035, c2, -.1 + k * .1, .23, .03, 1)));
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(.05), glowMat(0xffd66b)); star.position.y = .55; star.userData.spinY = 1; cart.add(star); g.add(cart);
    const p = makeAvatar({ skin: "s2", hair: "white", style: "bun", top: "purple", topStyle: "sweater", bottom: "skirt", bottomCol: "navy", hat: "wizard" }); p.scale.setScalar(WS); p.position.set(.28, 0, .1); g.add(p); }
  if (kind === "musician") { const p = makeAvatar(randAvatar(77 + new Date().getDate())); p.scale.setScalar(WS); g.add(p); const gt = grp(ball(.05, 0xc87a3a, 0, 0, 0, 1), ball(.038, 0xc87a3a, 0, .06, 0, 1), at(box(.015, .14, .01, 0x5a3a20, 0), 0, .14, 0)); gt.position.set(.05, .18, .08); gt.scale.setScalar(.7); gt.rotation.z = -.9; g.add(gt);
    const notes = new THREE.Group(); for (let k = 0; k < 3; k++) { const n = grp(ball(.025, 0x3b3f78, 0, 0, 0), at(box(.006, .07, .006, 0x3b3f78, 0), .02, .035, 0)); n.userData.k = k; notes.add(n); } g.add(notes); g.userData.notes = notes; }
  if (kind === "balloon") { const b = MODELS.balloon ? MODELS.balloon() : ball(.3, C.coral, 0, 1, 0); b.scale.setScalar(1.2); g.add(b); g.userData.land = 1; }
  lifeG.add(g); critters.push({ type: "visitor", o: g, kind, y0: g.position.y, born: performance.now() });
}
function animVisitor(c, dt, t) { const o = c.o;
  if (c.kind === "musician") { o.userData.notes.children.forEach(n => { const p = (t * .4 + n.userData.k / 3) % 1; n.position.set(.15 + p * .2, .5 + p * .5, Math.sin(p * 8) * .06); n.scale.setScalar(1 - p * .6); }); o.children[0].rotation.y = Math.sin(t * 2) * .15; }
  if (c.kind === "balloon") { const age = (performance.now() - c.born) / 1000, land = Math.max(0, 1 - age / 8); o.position.y = c.y0 + land * 2.5 + Math.sin(t) * .03; }
}
function spawnLife(city, isl, user) {
  lifeG.clear(); critters = [];
  const free = freeCells(city, user, isl);
  // Schmetterlinge (nicht im Winter)
  if (SEASON !== "winter") for (let k = 0; k < 4; k++) { const b = wingPair([C.pink, C.yellow, 0xffffff, C.purple][k], .09, .08); b.position.set((rnd(k + isl) - .5) * 6, .6, (rnd(k * 3 + isl) - .5) * 6); lifeG.add(b); critters.push({ type: "fly", o: b, tx: 0, tz: 0, ty: .6, wait: 0 }); }
  // Katze
  const cat = makeCat([0xf0a050, 0x8a8a96, 0x3a3a48, 0xf4f0ea][isl % 4]); const c0 = free.length ? cell(free[Math.floor(rnd(isl + 4) * free.length)]) : [0, 0];
  cat.position.set(c0[0], TOP, c0[1]); lifeG.add(cat); critters.push({ type: "cat", o: cat, free, tx: c0[0], tz: c0[1], wait: 2 });
  // Einwohner: laufen zwischen Läden und Häusern hin und her und gehen hinein
  const isShop = id => catOf(id) === "shop", isHome = id => catOf(id) === "house";
  const doors = [], shopDoors = [], homeDoors = [], nS = city.filter(id => id && isShop(id)).length, nH = city.filter(id => id && isHome(id)).length;
  city.forEach((id, i) => { if (!id || !(isShop(id) || isHome(id) || ["castle", "ferris", "carousel", "gazebo", "fountain"].includes(id))) return; const [x, z] = cen(i, id), d = [x, z + FPF(id) * CS / 2 + .05, id]; doors.push(d); if (isShop(id)) shopDoors.push(d); if (isHome(id)) homeDoors.push(d); });
  const homes = []; city.forEach((id, i) => { if (id && isHome(id)) homes.push(i); });
  const nRes = Math.min(14, homes.length + Math.min(4, Math.ceil(nS / 2)));
  if (doors.length) for (let k = 0; k < nRes; k++) {
    const hi = k < homes.length ? homes[k] : -1, seed = hi >= 0 ? resSeed(isl, hi) : isl * 31 + k * 7.3;
    const av = randAvatar(seed);
    const o = makeAvatar(av); o.scale.setScalar(WS * (.88 + rnd(seed + 9) * .2)); const [x, z] = doors[k % doors.length];
    o.position.set(x, TOP, z); lifeG.add(o); if (k === 0 && user.wishText) { const b = bubble(user.wishText, .65); b.scale.multiplyScalar(1 / o.scale.x); b.position.y = 1.35; o.add(b); }
    o.userData.res = { isl, k: hi >= 0 ? "h" + hi : k, name: hi >= 0 ? resName(isl, hi) : RES_NAMES[Math.floor(rnd(seed + 3.3) * RES_NAMES.length)], home: hi };
    let home = homeDoors.length ? homeDoors[k % homeDoors.length] : null; if (hi >= 0) { const [hx, hz] = cen(hi, city[hi]); home = [hx, hz + FPF(city[hi]) * CS / 2 + .05, city[hi]]; }
    critters.push({ type: "res", o, doors, shopDoors, home, tx: x, tz: z, wait: rnd(seed) * 4, inside: 0, sc: o.scale.x });
  }
  addAnimals(city, isl, free);
  spawnTraffic(city, isl, user);
  spawnVisitor(city, isl, user, free);
  // Enten & Fische auf Wasser
  city.forEach((id, i) => { if (id !== "water" && id !== "lilypond") return; const [x, z] = cen(i, id);
    const d = makeDuck(); lifeG.add(d); critters.push({ type: "duck", o: d, x, z, ph: rnd(i) * 6 });
    const f = ball(.045, 0xf09a3a, x, -1, z); f.scale.z = 1.6; lifeG.add(f); critters.push({ type: "fish", o: f, x, z, t: rnd(i + 9) * 6 }); });
}
for (let k = 0; k < 4; k++) { const b = wingPair(0x4a4a5a, .16, .06); b.userData.r = 7 + k * 1.3; b.userData.h = 4 + k * .5; b.userData.ph = k * 1.7; birdG.add(b); }
function animateLife(dt, t) {
  const night = env.dark > .6, wet = env.weather && ["rain", "storm", "snow"].includes(env.weather.kind);
  birdG.visible = !isMini && !night && !wet && !inRoom;
  birdG.children.forEach(b => { const a = t * .25 + b.userData.ph; b.position.set(Math.cos(a) * b.userData.r, b.userData.h + Math.sin(t + b.userData.ph) * .3, Math.sin(a) * b.userData.r - 2); b.rotation.y = -a;
    b.children.forEach(p => p.rotation.z = p.userData.s * Math.sin(t * 9 + b.userData.ph) * .6); });
  critters.forEach(c => {
    const o = c.o;
    if (c.type === "fly") { o.visible = !night && !wet; o.children.forEach(p => p.rotation.y = p.userData.s * (.3 + Math.abs(Math.sin(t * 18 + o.id)) * 1.1));
      const dx = c.tx - o.position.x, dz = c.tz - o.position.z, d = Math.hypot(dx, dz);
      if (d < .1) { c.tx = (Math.random() - .5) * 7; c.tz = (Math.random() - .5) * 7; c.ty = .4 + Math.random() * .7; }
      else { o.position.x += dx / d * dt * .7; o.position.z += dz / d * dt * .7; o.rotation.y = Math.atan2(dx, dz); }
      o.position.y += (c.ty + Math.sin(t * 3 + o.id) * .08 - o.position.y) * dt * 2; }
    if (c.type === "cat") { c.o.userData.tail.rotation.z = Math.sin(t * 2) * .4;
      if (night) return; // schläft
      if (c.wait > 0) { c.wait -= dt; return; }
      const dx = c.tx - o.position.x, dz = c.tz - o.position.z, d = Math.hypot(dx, dz);
      if (d < .05) { c.wait = 2 + Math.random() * 4; const i = c.free.length ? c.free[Math.floor(Math.random() * c.free.length)] : 0; const [x, z] = cell(i); c.tx = x + (Math.random() - .5) * .4; c.tz = z + (Math.random() - .5) * .4; }
      else { const st = Math.min(d, dt * .55); o.position.x += dx / d * st; o.position.z += dz / d * st; o.rotation.y = Math.atan2(dx, dz); o.position.y = TOP + yAt(o.position.x, o.position.z) + Math.abs(Math.sin(t * 10)) * .015; } }
    if (c.type === "veh") return animVeh(c, dt, night);
    if (c.type === "train") { c.o.children.forEach(car => { const a = t * .12 - car.userData.k * .075; car.position.set(Math.cos(a) * c.R, TOP + .03, Math.sin(a) * c.R); car.rotation.y = -a + Math.PI; }); return; }
    if (c.type === "visitor") return animVisitor(c, dt, t);
    if (c.type === "res") {
      if (c.inside > 0) { c.inside -= dt; o.visible = false; if (c.atHome && routineGoal(hourNow()) === "home") c.inside = Math.max(c.inside, 1); if (c.inside <= 0) { c.atHome = false; o.visible = true; o.scale.setScalar(.01); c.pop = 0; } return; }
      if (c.pop !== undefined) { c.pop += dt * 4; o.scale.setScalar(c.sc * Math.min(1, c.pop)); if (c.pop >= 1) delete c.pop; }
      if (c.wait > 0) { c.wait -= dt; return; }
      if (c.path && c.path.length) { const [px, pz] = c.path[0]; if (Math.hypot(px - o.position.x, pz - o.position.z) < .05) c.path.shift(); }
      const wp = c.path && c.path.length ? c.path[0] : [c.tx, c.tz], dx = wp[0] - o.position.x, dz = wp[1] - o.position.z, d = Math.hypot(dx, dz);
      if (d < .05 && !(c.path && c.path.length)) { // angekommen: hineingehen, später woanders hin
        if (c.goIn) { c.goIn = false; c.inside = c.goHome ? 30 : 3 + Math.random() * 6; c.atHome = c.goHome; }
        const hr = hourNow(), goal = routineGoal(hr); let tgt = null; c.goHome = false;
        if (goal === "home" && c.home) { tgt = c.home; c.goHome = true; }
        else { const open = c.shopDoors.filter(d => isOpen(d[2], hr)), pref = Array.isArray(goal) ? open.filter(d => goal.includes(d[2])) : [];
          const pool = pref.length && Math.random() < .7 ? pref : open.length && Math.random() < .75 ? open : c.doors.filter(d => catOf(d[2]) !== "shop" || isOpen(d[2], hr));
          tgt = pool.length ? pool[Math.floor(Math.random() * pool.length)] : c.doors[Math.floor(Math.random() * c.doors.length)]; }
        const [x, z] = tgt; c.tx = x + (Math.random() - .5) * .2; c.tz = z; c.goIn = true; c.wait = .5 + Math.random(); c.path = findPath(o.position.x, o.position.z, c.tx, c.tz);
      } else { const st = Math.min(d, dt * (night ? .32 : .45)); o.position.x += dx / d * st; o.position.z += dz / d * st; o.rotation.y = Math.atan2(dx, dz); o.position.y = TOP + yAt(o.position.x, o.position.z);
        if (o.userData.body) o.userData.body.position.y = .22 + Math.abs(Math.sin(t * 10 + o.id)) * .04; }
      return; }
    if (c.type === "bee") { o.visible = !night && !wet && SEASON !== "winter"; const a = t * 2.2 + c.ph; o.position.set(c.x + Math.cos(a) * (.25 + Math.sin(t + c.ph) * .08), TOP + yAt(c.x, c.z) + .35 + Math.sin(t * 5 + c.ph) * .08, c.z + Math.sin(a * 1.3) * .25); return; }
    if (c.type === "hop") {
      if (c.frog) o.visible = SEASON !== "winter";
      if (c.wait > 0) { c.wait -= dt; if (c.peck) o.rotation.x = Math.max(0, Math.sin(t * 8)) * .4; o.position.y = TOP + yAt(o.position.x, o.position.z); return; }
      o.rotation.x = 0;
      const dx = c.tx - o.position.x, dz = c.tz - o.position.z, d = Math.hypot(dx, dz);
      if (d < .04) { c.wait = 1.5 + Math.random() * 4; const [x, z] = c.pick(); c.tx = x; c.tz = z; c.ph = 0; }
      else { const st = Math.min(d, dt * c.sp * .5); o.position.x += dx / d * st; o.position.z += dz / d * st; o.rotation.y = Math.atan2(dx, dz); c.ph = (c.ph || 0) + dt * 7;
        o.position.y = TOP + yAt(o.position.x, o.position.z) + Math.abs(Math.sin(c.ph)) * c.hh; }
      return; }
    if (c.type === "duck") { const a = t * .5 + c.ph; o.position.set(c.x + Math.cos(a) * .22, TOP + .03 + Math.sin(t * 2 + c.ph) * .01, c.z + Math.sin(a) * .22); o.rotation.y = -a; }
    if (c.type === "fish") { c.t += dt; const p = c.t % 6; if (p < .8) { const q = p / .8; o.visible = true; o.position.set(c.x - .2 + q * .4, TOP + Math.sin(q * Math.PI) * .35, c.z + .15); o.rotation.z = (q - .5) * -2; } else o.visible = false; }
  });
}

// ---------- Effekte an Gebäuden ----------
let fx = [];
const smokeMat = () => new THREE.MeshStandardMaterial({ color: 0xf2f2f6, transparent: true, opacity: .5, depthWrite: false, flatShading: true });
function collectFx() {
  fx.forEach(f => f.g && root.remove(f.g)); fx = [];
  const up = new THREE.Vector3(0, 1, 0);
  cityG.children.forEach(m => {
    const id = m.userData.id; if (!id) return;
    if (SMOKE[id]) { const p = new THREE.Vector3(...SMOKE[id]).applyAxisAngle(up, m.rotation.y).multiplyScalar(m.scale.x).add(m.position); const g = new THREE.Group(); g.position.copy(p);
      for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), smokeMat()); s.userData.ph = k / 6; g.add(s); } root.add(g); fx.push({ type: "smoke", g }); }
    if (id === "fountain") { const g = new THREE.Group(); g.position.copy(m.position);
      for (let k = 0; k < 12; k++) { const d = ball(.025, C.sky, 0, 0, 0); d.userData.a = k / 12 * Math.PI * 2; d.userData.ph = rnd(k) ; g.add(d); } root.add(g); fx.push({ type: "drops", g }); }
    if (id === "campfire" && fx.filter(f => f.type === "fire").length < 3) { const l = new THREE.PointLight(0xff9a40, 1, 3.5); l.position.copy(m.position).setY(.4); root.add(l); fx.push({ type: "fire", g: l, m }); }
    if (id === "lighthouse") { const g = new THREE.Group(); g.position.copy(m.position).setY(1.07);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(.35, 2.4, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide }));
      beam.rotation.z = Math.PI / 2; beam.position.x = 1.2; g.add(beam); root.add(g); fx.push({ type: "beam", g }); }
  });
}
const flyG = new THREE.Group(); root.add(flyG);
const flyMat = new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, opacity: .9 });
function spawnRiverFlies() { flyG.clear(); const cells = [...riverCells, ...[...waterCells]].filter((v, k, a) => a.indexOf(v) === k);
  for (let k = 0; k < Math.min(18, cells.length * 2); k++) { const [x, z] = cell(cells[Math.floor(rnd(k * 3.3) * cells.length)]); const f = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 4), flyMat); f.userData.base = [x, z, rnd(k) * 6]; flyG.add(f); } }
const shadowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, "rgba(40,40,80,1)"); g.addColorStop(1, "rgba(40,40,80,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const cloudShadows = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(-6 + k * 4.5, TOP + .06, -2 + k * 2); m.userData.v = .25 + k * .07; m.renderOrder = 2; root.add(m); return m; });
const rainbowG = new THREE.Group(); [0xe86f6f, 0xf09a3a, 0xffd66b, 0x6fbf5a, 0x7fa8e8, 0xb59be0].forEach((c, k) => { const t = new THREE.Mesh(new THREE.TorusGeometry(10 - k * .28, .14, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .3, depthWrite: false })); rainbowG.add(t); });
rainbowG.position.set(2, -3, -16); rainbowG.visible = false; scene.add(rainbowG);
let lastWet = 0;

// ---------- Pfützen, Spritzer, Fußspuren ----------
const puddleG = new THREE.Group(); root.add(puddleG); const stepG = new THREE.Group(); root.add(stepG); let puddleKey = "", lastStep = null, splashes = [];
const puddleMat = new THREE.MeshStandardMaterial({ color: 0x7fa8d0, roughness: .05, metalness: .3, transparent: true, opacity: 0, depthWrite: false });
function buildPuddles() { const k = cityKey; if (k === puddleKey) return; puddleKey = k; puddleG.clear(); const free = []; for (let i = 0; i < SIZE * SIZE; i++) if (!covered(curCity).has(i) && !waterCells.has(i) && !hOf(i)) free.push(i);
  for (let n = 0; n < Math.min(14, free.length); n++) { const i = free[Math.floor(rnd(n * 7.7 + 3) * free.length)], [x, z] = cell(i); const m = new THREE.Mesh(new THREE.CircleGeometry(.12 + rnd(n) * .12, 18), puddleMat); m.rotation.x = -Math.PI / 2; m.scale.y = .7 + rnd(n + 1) * .4; m.position.set(x + (rnd(n + 2) - .5) * .2, TOP + .018, z + (rnd(n + 4) - .5) * .2); m.renderOrder = 3; m.userData.r = .12 + rnd(n) * .12; puddleG.add(m); } }
const ringMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, side: THREE.DoubleSide, depthWrite: false });
function splash(x, z) { for (let k = 0; k < 2; k++) { const r = new THREE.Mesh(new THREE.RingGeometry(.03, .045, 20), ringMat.clone()); r.rotation.x = -Math.PI / 2; r.position.set(x, TOP + .03, z); stepG.add(r); splashes.push({ o: r, age: -k * .15, drop: 0 }); }
  for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.015, 5, 4), ringMat.clone()); d.position.set(x, TOP + .05, z); d.userData.v = new THREE.Vector3(Math.cos(k) * .6, 1.2 + rnd(k) * .6, Math.sin(k) * .6); stepG.add(d); splashes.push({ o: d, age: 0, drop: 1 }); }
  if (window.HUSS_SFX) window.HUSS_SFX("splash"); }
const printMat = new THREE.MeshBasicMaterial({ color: 0x7f8aa6, transparent: true, depthWrite: false });
function animateWeatherFx(dt, t) {
  const kind = env.weather ? env.weather.kind : "clear", outside = !inRoom && !isMini, wet = kind === "rain" || kind === "storm", snowy = kind === "snow" || SEASON === "winter";
  if (wet || Date.now() - lastWet < 30 * 60000) buildPuddles();
  const want = outside && (wet || Date.now() - lastWet < 30 * 60000) ? (wet ? .7 : .45) : 0; puddleMat.opacity += (want - puddleMat.opacity) * Math.min(1, dt * .5); puddleG.visible = puddleMat.opacity > .02;
  const movers = [walker, ...Object.values(guests)].filter(o => o && o.visible && o.parent);
  if (walkMode && walking && outside) { const p = walker.position;
    if (puddleG.visible) puddleG.children.forEach(pd => { const d = Math.hypot(pd.position.x - p.x, pd.position.z - p.z), inside = d < pd.userData.r * .9; if (inside && !pd.userData.in) splash(p.x, p.z); pd.userData.in = inside; });
    if (snowy && (!lastStep || Math.hypot(p.x - lastStep.x, p.z - lastStep.z) > .09)) { const side = lastStep && lastStep.s ? -1 : 1, rx = Math.cos(walker.rotation.y) * .025 * side, rz = -Math.sin(walker.rotation.y) * .025 * side;
      const f = new THREE.Mesh(new THREE.CircleGeometry(.026, 8), printMat.clone()); f.scale.y = 1.6; f.rotation.x = -Math.PI / 2; f.rotation.z = walker.rotation.y; f.position.set(p.x + rx, p.y + .015, p.z + rz); f.userData.born = t; f.userData.print = 1; stepG.add(f);
      lastStep = { x: p.x, z: p.z, s: !(lastStep && lastStep.s) }; } }
  stepG.children.forEach(o => { if (o.userData.print) { const a = t - o.userData.born; o.material.opacity = Math.max(0, .55 - a / 40); if (a > 22) o.userData.dead = 1; } });
  splashes = splashes.filter(sp => { sp.age += dt; if (sp.age < 0) return true; const o = sp.o;
    if (sp.drop) { o.position.addScaledVector(o.userData.v, dt); o.userData.v.y -= dt * 6; o.material.opacity = 1 - sp.age / .45; } else { o.scale.setScalar(1 + sp.age * 6); o.material.opacity = Math.max(0, 1 - sp.age / .8); }
    if (sp.age > .8) { o.userData.dead = 1; return false; } return true; });
  stepG.children.filter(o => o.userData.dead).forEach(o => stepG.remove(o));
  stepG.visible = outside;
}

// ---------- Nacht-Insel: Glühwürmchen überall, leuchtende Pilze, Sterne, Teleskop ----------
const glowFlyG = new THREE.Group(); root.add(glowFlyG); const flyMat2 = new THREE.MeshBasicMaterial({ color: 0xfff6a0, transparent: true });
for (let k = 0; k < 26; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 4), flyMat2); f.userData.base = [(rnd(k * 2.1) - .5) * HALF * 2.2, (rnd(k * 5.3) - .5) * HALF * 2.2, rnd(k) * 9]; glowFlyG.add(f); }
const CONST = [ // Sternbilder: Name und Punkte (Azimut, Höhe)
  { n: "Großer Wagen", p: [[.2, .6], [.3, .62], [.4, .6], [.48, .55], [.55, .45], [.66, .44], [.7, .55]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { n: "Kassiopeia", p: [[.1, .7], [.22, .6], [.32, .7], [.44, .6], [.55, .72]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { n: "Orion", p: [[.3, .75], [.55, .76], [.38, .55], [.43, .54], [.48, .53], [.32, .3], [.56, .32]], l: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  { n: "Schwan", p: [[.43, .8], [.43, .6], [.43, .38], [.25, .6], [.62, .6]], l: [[0, 1], [1, 2], [3, 1], [1, 4]] },
  { n: "Löwe", p: [[.2, .5], [.35, .6], [.45, .68], [.58, .62], [.62, .5], [.4, .45]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] }];
const skyG = new THREE.Group(); scene.add(skyG); skyG.visible = false; let scope = null;
function showConstellation() { skyG.clear(); const d = new Date(), C0 = CONST[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % CONST.length], R = 40, base = camera.position.clone();
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const pts = C0.p.map(([a, e]) => base.clone().addScaledVector(fwd, R).addScaledVector(right, (a - .43) * 34).add(new THREE.Vector3(0, 6 + e * 26, 0)));
  pts.forEach(p => { const st = new THREE.Mesh(new THREE.OctahedronGeometry(.45), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, fog: false })); st.position.copy(p); skyG.add(st); });
  C0.l.forEach(([a, b]) => skyG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([pts[a], pts[b]]), new THREE.LineBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: .8, fog: false }))));
  const mid = pts.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
  scope = { from: controls.target.clone(), cam: camera.position.clone(), to: mid, t: 0, name: C0.n }; skyG.visible = true; controls.enabled = false; return C0.n; }
function animateNight(dt, t) { const outside = !inRoom && !isMini, kind = env.weather ? env.weather.kind : "clear", clearSky = kind === "clear" || kind === "cloudy";
  glowFlyG.visible = outside && env.dark > .55 && SEASON !== "winter" && clearSky;
  if (glowFlyG.visible) glowFlyG.children.forEach(f => { const [x, z, ph] = f.userData.base; f.position.set(x + Math.sin(t * .4 + ph) * .5, TOP + .25 + Math.sin(t * .9 + ph * 2) * .18 + Math.max(0, yAt(x, z)), z + Math.cos(t * .35 + ph) * .5); f.material.opacity = .4 + Math.max(0, Math.sin(t * 2.2 + ph * 3)) * .6; });
  stars.material.size = .5 + env.dark * .5;
  if (scope) { scope.t += dt; const u = scope.t < 1.5 ? scope.t / 1.5 : scope.t < 7 ? 1 : Math.max(0, 1 - (scope.t - 7) / 1.5), e = u * u * (3 - 2 * u);
    controls.target.lerpVectors(scope.from, scope.to, e); camera.position.lerpVectors(scope.cam, scope.cam.clone().add(new THREE.Vector3(0, -1.5, 0)), e); camera.lookAt(controls.target);
    skyG.children.forEach(o => { o.material.opacity = Math.min(1, scope.t / 1.5) * (scope.t > 7 ? 1 - (scope.t - 7) / 1.5 : 1) * (o.isLine ? .8 : 1); });
    if (scope.t > 8.5) { controls.target.copy(scope.from); camera.position.copy(scope.cam); scope = null; skyG.visible = false; controls.enabled = true; } } }

// ---------- Wind ----------
const leafG = new THREE.Group(); root.add(leafG); for (let k = 0; k < 18; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.06, .04), new THREE.MeshStandardMaterial({ color: [0xe8903a, 0xd9603a, 0xf2b84b, C.leaf][k % 4], side: THREE.DoubleSide })); l.userData.k = k; leafG.add(l); }
function animateWind(dt, t) { const kind = env.weather ? env.weather.kind : "clear", strong = kind === "storm" ? 3 : kind === "rain" ? 1.8 : 1, amp = .035 * strong;
  cityG.children.forEach(m => { const w = m.userData.wind; if (w === undefined) return; m.rotation.z = Math.sin(t * 1.6 * Math.sqrt(strong) + w) * amp * m.userData.windH; m.rotation.x = Math.cos(t * 1.3 + w * .7) * amp * .6 * m.userData.windH; });
  baseG.traverse(o => { if (o.userData.wind !== undefined) o.rotation.y = Math.sin(t * 1.2 + o.userData.wind) * .06 * strong; });
  leafG.visible = !inRoom && !isMini && (kind === "storm" || (SEASON === "autumn" && kind !== "snow"));
  if (leafG.visible) leafG.children.forEach(l => { const k = l.userData.k, p = (t * (.06 + (k % 5) * .01) * strong + rnd(k)) % 1; l.position.set(-HALF * 1.4 + p * HALF * 2.8, TOP + .3 + Math.sin(t * 2 + k) * .25 + (1 - p) * .6, (rnd(k * 3) - .5) * HALF * 2.2); l.rotation.set(t * 3 + k, t * 2 + k, 0); }); }
// ---------- Sonnenstrahlen morgens und abends ----------
const rayTex = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 256; const x = c.getContext("2d"); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(255,236,190,.9)"); g.addColorStop(1, "rgba(255,236,190,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 256); const h = x.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(.5, "rgba(0,0,0,0)"); h.addColorStop(1, "rgba(0,0,0,1)"); x.globalCompositeOperation = "destination-out"; x.fillStyle = h; x.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
const raysG = new THREE.Group(); scene.add(raysG); for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + rnd(k) * 1.2, 16), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.userData.k = k; raysG.add(m); }
const dustG = new THREE.Group(); root.add(dustG); for (let k = 0; k < 40; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.012, 4, 3), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0 })); d.userData.k = k; dustG.add(d); }
function animateRays(dt, t) { const d = new Date(), hr = d.getHours() + d.getMinutes() / 60, hh = v => v ? (v.getHours ? v.getHours() + v.getMinutes() / 60 : typeof v === "number" ? v : (new Date(v).getHours() + new Date(v).getMinutes() / 60)) : null, sr = hh(env.sunrise) ?? 7, ss = hh(env.sunset) ?? 17.5;
  const near = Math.max(0, 1 - Math.min(Math.abs(hr - sr - .6), Math.abs(hr - ss + .6)) / 1.3), kind = env.weather ? env.weather.kind : "clear", ok = !inRoom && !isMini && (kind === "clear" || kind === "cloudy");
  const op = ok ? near * .22 : 0, morning = Math.abs(hr - sr) < Math.abs(hr - ss), side = morning ? -1 : 1;
  raysG.children.forEach(m => { const k = m.userData.k; m.material.opacity += (op * (.6 + .4 * Math.sin(t * .4 + k)) - m.material.opacity) * Math.min(1, dt); m.position.set(side * (9 - k * 1.6), 6, -6 + k * 1.2); m.rotation.set(0, side * .5, side * .55); m.lookAt(camera.position.x, m.position.y, camera.position.z); m.rotateZ(side * .55); });
  dustG.children.forEach(o => { const k = o.userData.k; o.material.opacity = op * 2.5 * (.5 + .5 * Math.sin(t * 1.5 + k)); o.position.set((rnd(k) - .5) * HALF * 2 + Math.sin(t * .2 + k) * .3, TOP + .3 + rnd(k * 2) * 1.6 + Math.sin(t * .3 + k * 2) * .2, (rnd(k * 5) - .5) * HALF * 2); }); }
// ---------- Wolkenmeer unter den Inseln und Vogelschwärme ----------
const seaG = new THREE.Group(); scene.add(seaG); const seaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, transparent: true, opacity: .92 });
for (let k = 0; k < 70; k++) { const a = rnd(k) * Math.PI * 2, r = 4 + rnd(k * 3) * 26, c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + rnd(k * 7) * 1.8, 1), seaMat); c.scale.y = .45; c.position.set(Math.cos(a) * r, -9 - rnd(k * 9) * 1.5, Math.sin(a) * r - 4); c.userData.k = k; c.userData.y0 = c.position.y; seaG.add(c); }
const flockG = new THREE.Group(); scene.add(flockG); for (let k = 0; k < 9; k++) { const b = wingPair(0x4a4a5a, .12, .05); const row = Math.ceil(k / 2), side = k % 2 ? 1 : -1; b.userData.off = [side * row * .45, -row * .5]; flockG.add(b); } let flockT = -1;
function animateSky(dt, t) { seaG.visible = !inRoom && !isMini; const night = env.dark; seaMat.color.setRGB(1 - night * .55, 1 - night * .5, 1 - night * .3);
  seaG.children.forEach(c => { c.position.y = c.userData.y0 + Math.sin(t * .3 + c.userData.k) * .35; });
  const kind = env.weather ? env.weather.kind : "clear"; if (flockT < 0 && Math.random() < dt / 40 && env.dark < .4 && kind !== "storm") flockT = 0;
  flockG.visible = flockT >= 0 && !inRoom && !isMini; if (flockT >= 0) { flockT += dt; const p = flockT / 14, x = -26 + p * 52, y = 3.5 + Math.sin(p * 3) * .6, z = -6 + Math.sin(p * 2) * 3;
    flockG.children.forEach((b, k) => { b.position.set(x + b.userData.off[1], y + Math.sin(t * 2 + k) * .08, z + b.userData.off[0]); b.rotation.y = Math.PI / 2; b.children.forEach((w, j) => w.rotation.z = (j ? -1 : 1) * Math.sin(t * 9 + k) * .6); }); if (p > 1) flockT = -1; } }
const wispG = new THREE.Group(); root.add(wispG); for (let k = 0; k < 9; k++) { const w = new THREE.Group(); for (let j = 0; j < 3; j++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.16 + rnd(k * 3 + j) * .12, 1), cloudMat); p.position.set(j * .18 - .18, rnd(j + k) * .05, (rnd(j * 7 + k) - .5) * .1); p.scale.y = .6; w.add(p); } w.userData.k = k; wispG.add(w); }
function animateWisps(dt, t) { wispG.visible = !inRoom && !isMini; wispG.children.forEach(w => { const k = w.userData.k, a = t * (.04 + (k % 3) * .012) + k * .7, r = HALF * 1.42 + (k % 2) * .35 + (curLobes > 0 ? .5 : 0);
  w.position.set(Math.cos(a) * r, TOP - .25 - (k % 3) * .22 + Math.sin(t * .5 + k) * .05, Math.sin(a) * r); w.rotation.y = -a; });
  waterMat.emissiveIntensity = .12 + env.dark * .55; waterMat2.emissive.setHex(0x3a6aa8); waterMat2.emissiveIntensity = env.dark * .5;
  for (const m of GLOW_PADS) m.opacity += ((env.dark > .5 ? .55 : 0) - m.opacity) * Math.min(1, dt * 1.2); }
function animateBuilds(dt, t) { const min = new Date().getMinutes(), ring = min === 0 && new Date().getSeconds() < 20;
  cityG.traverse(o => { const u = o.userData;
    if (u.bee !== undefined) { const k = u.bee, a = t * (2 + k * .2) + k; o.position.set(Math.cos(a) * (.15 + (k % 3) * .1) + (k % 2 ? .2 : -.2), .3 + Math.sin(t * 5 + k) * .06, Math.sin(a * 1.3) * (.15 + (k % 3) * .08)); }
    else if (u.frog !== undefined) { const k = u.frog, ph = (t * .5 + k * .37) % 3; o.position.y = .03 + (ph < .4 ? Math.sin(ph / .4 * Math.PI) * .1 : 0); }
    else if (u.bell) o.rotation.z = ring ? Math.sin(t * 6) * .5 : 0;
    else if (u.blink) o.material.emissiveIntensity = Math.sin(t * 8) > 0 ? 1.4 : .1;
    else if (u.bob) { o.position.y = Math.sin(t * 1.4) * .012; o.rotation.z = Math.sin(t * 1.1) * .05; }
    else if (u.flutter !== undefined) { const st = env.weather && env.weather.kind === "storm" ? 3 : env.weather && env.weather.kind === "rain" ? 1.8 : 1; o.rotation.x = u.flutter + Math.sin(t * 4 * Math.sqrt(st) + o.id) * .05 * st; } });
  baseG.parent && cityG.traverse(o => { const u = o.userData; if (u.foamRing !== undefined) { const s = 1 + ((t * .8 + u.foamRing * .37) % 1) * .6; o.scale.set(s, s, 1); }
    else if (u.drop) { const p = (t * .9 + u.drop.k * .1) % 1; o.position.set(u.drop.x * (1 + p * .5), -p * p * 1.6, .05 + p * .35); o.scale.setScalar(1 - p * .5); } }); }
function animateFx(dt, t) {
  const kind = env.weather ? env.weather.kind : "clear", day = env.dark < .45, outside = !inRoom && !isMini;
  if (kind === "rain" || kind === "storm") lastWet = Date.now();
  for (let k = PEEK_MATS.length - 1; k >= 0; k--) { const mt = PEEK_MATS[k]; mt.opacity += ((env.dark > .55 ? .95 : 0) - mt.opacity) * Math.min(1, dt * 1.5); }
  WIN_MATS.forEach(m => { const on = env.dark > m.userData.th; m.emissiveIntensity += ((on ? 1.1 : 0) - m.emissiveIntensity) * Math.min(1, dt * 1.5); });
  flyG.visible = outside && env.dark > .5 && (SEASON === "summer" || SEASON === "spring") && !["rain", "storm", "snow"].includes(kind);
  if (flyG.visible) flyG.children.forEach((f, k) => { const [x, z, ph] = f.userData.base; f.position.set(x + Math.sin(t * .6 + ph) * .35, TOP + hOf(0) * 0 + .2 + Math.sin(t * 1.1 + ph * 2) * .12, z + Math.cos(t * .5 + ph) * .35); f.scale.setScalar(.6 + Math.max(0, Math.sin(t * 3 + ph * 5)) * .8); });
  giftG.children.forEach((o, k) => { o.rotation.y = Math.sin(t * 1.5 + k) * .25; });
  giftG.visible = !inRoom;
  cloudShadows.forEach(m => { m.position.x += dt * m.userData.v; if (m.position.x > 6.5) { m.position.x = -6.5; m.position.z = (Math.random() - .5) * 6; }
    const d = Math.hypot(m.position.x, m.position.z), fade = Math.max(0, 1 - Math.pow(d / 4.6, 4)); m.material.opacity = outside && day && (kind === "clear" || kind === "cloudy") ? .16 * fade : 0; });
  rainbowG.visible = outside && day && (kind === "rain" || ((kind === "clear" || kind === "cloudy") && Date.now() - lastWet < 20 * 60000));

  const night = env.dark;
  fx.forEach(f => {
    if (f.type === "smoke") f.g.children.forEach(s => { const p = (t * .3 + s.userData.ph) % 1; s.position.set(Math.sin(p * 4 + s.userData.ph * 9) * .06 + p * .15 * (env.weather && env.weather.kind === "storm" ? 4 : env.weather && env.weather.kind === "rain" ? 2.2 : 1), p * 1.1 * (env.weather && env.weather.kind === "storm" ? .6 : 1), 0); s.scale.setScalar(.6 + p * 2.2); s.material.opacity = .5 * (1 - p); });
    if (f.type === "drops") f.g.children.forEach(d => { const p = (t * .9 + d.userData.ph) % 1, r = .32 * p; d.position.set(Math.cos(d.userData.a) * r, .5 + .9 * p - 1.25 * p * p, Math.sin(d.userData.a) * r); });
    if (f.type === "fire") f.g.intensity = (.4 + night * 1.6) * (.8 + Math.sin(t * 13) * .1 + Math.sin(t * 7.3) * .1);
    if (f.type === "beam") { f.g.visible = night > .3; f.g.rotation.y = t * .8; }
  });
  if (Math.floor(t) !== Math.floor(t - dt) && Math.floor(t) % 20 === 0) { const hr = hourNow(); cityG.traverse(o => { if (o.userData.closed && o.parent) o.visible = !isOpen(o.parent.userData.id, hr); }); }
  cityG.traverse(o => { if (o.userData.glow && o.material && o.material.emissive) o.material.emissiveIntensity = .25 + night * 1.4 + (o.userData.flame ? Math.sin(t * 15) * .3 : 0);
    if (o.userData.flame) o.scale.y = 1 + Math.sin(t * 12) * .12;
    if (o.userData.lampGlow) o.material.opacity = o.userData.lampGlow * Math.min(1, Math.max(0, (night - .15) / .5)) * (.92 + Math.sin(t * 3 + o.id) * .08);
    if (o.userData.lampLight) o.intensity = 1.6 * Math.min(1, Math.max(0, (night - .15) / .5)); });
}

// ---------- Animation ----------
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  if (!mountEl || !mountEl.offsetParent) return;
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  root.position.y = Math.sin(t * .8) * .12;
  scene.traverse(o => { const u = o.userData; if (u.fishRing) o.children.forEach(f => { const a = t * .35 + f.userData.k * 1.05, r = HALF * (.9 + (f.userData.k % 3) * .12); f.position.set(Math.cos(a) * r, TOP + 1 + Math.sin(t + f.userData.k) * .5 + (f.userData.k % 2) * .6, Math.sin(a) * r); f.rotation.y = -a; });
    else if (u.bubbles) o.children.forEach(b => { const k = b.userData.k, p = (t * .18 + rnd(k * 3)) % 1, a = k * 2.4; b.position.set(Math.cos(a) * (1 + (k % 4)), TOP + p * HALF * 1.3, Math.sin(a) * (1 + (k % 4))); b.material.opacity = .55 * (1 - p); });
    else if (u.sway !== undefined) o.rotation.z = Math.sin(t * 1.2 + u.sway) * .2; });
  nbG.children.forEach(g => { if (g.userData.nb) g.position.y += Math.sin(t * .5 + g.userData.phase) * .002; });
  ghostG.children.forEach(g => { g.position.y += (Math.sin(t * .7 + g.userData.phase) * .12 - (g.userData.dy || 0)); g.userData.dy = Math.sin(t * .7 + g.userData.phase) * .12; });
  clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 18) c.position.x = -18; });
  scene.traverse(o => { if (o.userData.spin) o.rotation.z += dt * .4; if (o.userData.spinY) o.rotation.y += dt * .5; if (o.userData.float) o.position.y = .08 + Math.sin(t * 1.3 + o.parent.id) * .08;
    if (o.userData.shuttle) o.position.x = Math.sin(t * .35) * o.userData.shuttle;
    if (o.userData.bob) o.position.y = o.userData.bob + Math.sin(t * 1.1 + o.id) * .05;
    if (o.userData.swing) o.rotation.x = Math.sin(t * 1.6) * .35;
    if (o.userData.sparkle !== undefined) { const a = t * 1.2 + o.userData.sparkle; o.position.set(Math.cos(a) * .18, .3 + Math.abs(Math.sin(t * 2 + o.userData.sparkle)) * .15, Math.sin(a) * .18); }
    if (o.userData.drift !== undefined) { const p = (t * .15 + o.userData.drift / 3) % 1; o.position.set(p * .6, .2 + p * .5, Math.sin(p * 9) * .1); o.visible = p < .9; }
    if (o.userData.aurora) { o.visible = env.dark > .45; o.children.forEach(m => { m.material.opacity = Math.min(.35, (env.dark - .45) * 1.2) * (.7 + Math.sin(t * .6 + m.userData.wave) * .3);
      const pa = m.geometry.attributes.position; for (let v = 0; v < pa.count; v++) { const x = pa.getX(v); pa.setZ(v, Math.sin(x * 1.8 + t * .5 + m.userData.wave) * .25); } pa.needsUpdate = true; }); } });
  if (resident.userData.body) resident.userData.body.position.y = .22 + Math.abs(Math.sin(t * 2)) * .02;
  guestG.visible = !isMini; if (!isMini) moveGuests(dt, t);
  animateLife(dt, t); animFest(dt, t); animateWeatherFx(dt, t); animateNight(dt, t); animateWind(dt, t); animateRays(dt, t); animateSky(dt, t); animatePop(dt); animateBuilds(dt, t); animateRiver(dt, t); animateWisps(dt, t); buildG.children.forEach(o => { if (o.userData.y0 !== undefined) o.position.y = o.userData.y0 + Math.abs(Math.sin(t * 3)) * .05; }); ghostPad.opacity = .3 + Math.sin(t * 4) * .15; buildG.visible = !inRoom; waterTex.offset.x = (t * .035) % 1; waterTex.offset.y = Math.sin(t * .2) * .03; animateLegs(t); animateSeason(dt, t); animateRide(dt, t); animateFx(dt, t); animatePet(dt, t); animateRoom(t);
  fallTex.offset.y -= dt * .9;
  if (rain.visible) { const p = rainGeo.attributes.position.array; for (let i = 0; i < RAIN_N; i++) { const o = i * 6; p[o + 1] -= dt * 14; p[o + 4] -= dt * 14; if (p[o + 4] < -6) { p[o + 1] += 16; p[o + 4] += 16; } } rainGeo.attributes.position.needsUpdate = true; }
  if (snow.visible) { const p = snowGeo.attributes.position.array; for (let i = 0; i < SNOW_N; i++) { p[i * 3 + 1] -= dt * .9; p[i * 3] += Math.sin(t + i) * dt * .2; if (p[i * 3 + 1] < -6) p[i * 3 + 1] += 16; } snowGeo.attributes.position.needsUpdate = true; }
  if (env.weather && env.weather.kind === "storm") { if (flash <= 0 && Math.random() < dt / 8) flash = .25; if (flash > 0) flash -= dt; hemi.intensity = hemi.userData.base + (flash > .1 ? 2 : 0); }
  scene.traverse(o => { if (o.userData.mist !== undefined) o.scale.setScalar(1 + Math.sin(t * 1.5 + o.userData.mist) * .15); });
  hopAnim(walker);
  if (walkMode && walking) {
    const d = walkTarget.clone().sub(walker.position); d.y = 0; const dist = d.length();
    if (dist < .03 && walkPath.length) { const p = walkPath.shift(); walkTarget.set(p[0], TOP, p[1]); }
    else if (dist < .03) { walking = false; if (pendingBridge) { crossing = { pts: pendingBridge.pts, to: pendingBridge.to, s: 0 }; pendingBridge = null; } }
    else {
      const step = Math.min(dist, dt * 1.15 * (rideG.userData.R ? rideG.userData.R.speed : 1)); d.normalize();
      const nx = walker.position.x + d.x * step, nz = walker.position.z + d.z * step;
      if (Math.abs(yAt(nx, nz) - yAt(walker.position.x, walker.position.z)) > HH * .6) { walking = false; }
      else { walker.position.x = nx; walker.position.z = nz; walker.position.y = TOP + yAt(nx, nz); }
      walker.rotation.y = Math.atan2(d.x, d.z);
      if (!rideG.userData.R) walker.userData.body.position.y = .22 + Math.abs(Math.sin(t * 12)) * .05;
    }
  }
  if (crossing) {
    const P = crossing.pts; crossing.s += dt * 1.5 * (rideG.userData.R ? Math.min(2, rideG.userData.R.speed) : 1);
    let rem = crossing.s, i = 0;
    while (i < P.length - 1 && rem > P[i].distanceTo(P[i + 1])) { rem -= P[i].distanceTo(P[i + 1]); i++; }
    if (i >= P.length - 1) { const end = P[P.length - 1].clone(), to = crossing.to; crossing = null; arrive(to, end); }
    else {
      const a = P[i], b = P[i + 1], p = a.clone().lerp(b, rem / a.distanceTo(b));
      walker.position.set(p.x, p.y - root.position.y, p.z);
      walker.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      if (!rideG.userData.R) walker.userData.body.position.y = .22 + Math.abs(Math.sin(t * 12)) * .05;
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
  const R = RIDES[av.ride]; if (R) { const v = R.make(); v.rotation.y = .35; s.add(v); a.position.y = R.lift; base.scale.setScalar(1.5); }
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(.55, .75, 1.65); cam.lookAt(0, .42, 0);
  tR.render(s, cam);
  return tR.domElement.toDataURL();
}

// ---------- Saison-Sachen ----------
Object.assign(MODELS, {
  xmastree: () => { const g = grp(cyl(.06, .08, .14, C.wood, 6), roof(.36, .4, 0x2f8a4a, .34, 8), roof(.28, .34, 0x37a058, .58, 8), roof(.19, .28, 0x45b868, .8, 8));
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(.07), new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc94a, emissiveIntensity: .8 })); star.position.y = 1.0; star.userData.glow = 1; g.add(star);
    [[.2, .36, .12, C.red], [-.18, .4, .1, C.blue], [.1, .62, -.12, C.yellow], [-.12, .66, .1, C.pink], [.05, .85, .1, C.red], [.24, .38, -.1, C.yellow]].forEach(([x, y, z, c]) => g.add(ball(.035, c, x, y, z)));
    g.add(at(box(.14, .1, .14, C.red, 0), .22, .05, .22), at(box(.12, .12, .12, C.blue, 0), -.2, .06, .2)); return g; },
  xlights: () => { const g = new THREE.Group(); [-.4, .4].forEach(x => g.add(at(cyl(.025, .03, .5, C.wood, 6, .25), x, 0, 0)));
    for (let k = 0; k <= 8; k++) { const x = -.4 + k * .1, y = .46 - Math.sin(k / 8 * Math.PI) * .12; const c = [C.red, C.yellow, C.blue, C.mint][k % 4];
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.03, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .6 })); b.position.set(x, y, 0); b.userData.glow = 1; g.add(b); } return g; },
  gifts: () => grp(at(box(.26, .2, .26, C.red, .1), -.1, 0, 0), at(box(.04, .21, .27, C.yellow, .105), -.1, 0, 0), at(box(.18, .16, .18, C.blue, .08), .17, 0, .1), at(box(.19, .05, .04, C.white, .14), .17, .025, .1), at(box(.14, .3, .14, C.mint, .15), .05, 0, -.18)),
  ginger: () => { const g = grp(box(.62, .42, .55, 0xc8814a, .21), at(roof(.52, .32, 0xffffff, .58, 4), 0, 0, 0), box(.14, .22, .02, 0x8a4f28, .11)); g.children[1].rotation.y = Math.PI / 4;
    g.children[2].position.z = .28; [[-.2, .3], [.2, .3]].forEach(([x, y]) => g.add(at(box(.1, .1, .02, C.win, 0), x, y, .28))); [C.red, C.mint, C.pink, C.yellow].forEach((c, k) => g.add(ball(.03, c, -.24 + k * .16, .44, .28))); return g; },
  jacko: () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.22, 1), new THREE.MeshStandardMaterial({ color: 0xf08a24, emissive: 0xff8a20, emissiveIntensity: .3, flatShading: true }));
    p.scale.y = .8; p.position.y = .18; p.userData.glow = 1; g.add(p, at(cyl(.02, .03, .08, C.leaf, 5, 0), 0, .36, 0)); [[-.07, .22], [.07, .22]].forEach(([x, y]) => g.add(at(roof(.035, .05, 0x2a1a0a, 0, 3), x, y, .19))); g.add(at(box(.12, .03, .02, 0x2a1a0a, 0), 0, .13, .2)); return g; },
  ghost: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * .65), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .85 }));
    b.scale.y = 1.4; const inner = grp(b, ball(.025, 0x333344, -.06, .1, .15), ball(.025, 0x333344, .06, .1, .15)); inner.position.y = .3; inner.userData.float = 1; g.add(inner); return g; },
  eggs: () => { const g = new THREE.Group(); g.add(at(cyl(.28, .22, .08, 0xd7b07a, 10, 0), 0, 0, 0)); [[C.pink, -.1, 0], [C.mint, .1, .04], [C.yellow, 0, -.1], [C.purple, .02, .12], [C.blue, -.12, -.1]].forEach(([c, x, z]) => { const e = ball(.07, c, x, .13, z, 1); e.scale.y = 1.3; g.add(e); }); return g; },
  bunny: () => { const g = grp(ball(.16, 0xf4f0ea, 0, .16, 0, 1), ball(.11, 0xf4f0ea, 0, .36, .06, 1), ball(.05, 0xffffff, 0, .12, -.16));
    [-.05, .05].forEach(x => { const e = box(.05, .2, .03, 0xf4f0ea, 0); e.position.set(x, .52, .04); e.rotation.z = x * 2; g.add(e, at(box(.025, .14, .01, 0xf6a6c1, 0), x, .52, .06)); g.children[g.children.length - 1].rotation.z = x * 2; });
    g.add(ball(.018, 0x333344, -.04, .38, .16), ball(.018, 0x333344, .04, .38, .16), ball(.018, C.pink, 0, .35, .17)); return g; },
  beachchair: () => { const g = new THREE.Group(); const s = box(.32, .03, .55, 0xffffff, 0); s.position.set(0, .16, .05); s.rotation.x = -.15; const b = box(.32, .4, .03, 0xffffff, 0); b.position.set(0, .32, -.25); b.rotation.x = -.5;
    [[-.14], [.14]].forEach(([x]) => { g.add(at(cyl(.015, .015, .32, C.wood, 4, .16), x, 0, .25), at(cyl(.015, .015, .32, C.wood, 4, .16), x, 0, -.2)); });
    [0, 1, 2].forEach(k => { const st = box(.33, .031, .1, k % 2 ? C.blue : 0xffffff, 0); st.position.set(0, .165, -.1 + k * .17); st.rotation.x = -.15; g.add(st); }); g.add(s, b); return g; },
  trophy: (rank = 1) => { const col = [0, 0xffd34a, 0xd6dde6, 0xe0a060][rank] || 0xffd34a; const m = new THREE.MeshStandardMaterial({ color: col, metalness: .6, roughness: .3 });
    const g = grp(box(.3, .12, .3, 0x6b5a8a, .06), box(.2, .08, .2, 0x7d6aa0, .16)); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.13, .06, .2, 12, 1, true), m); cup.position.y = .42;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .05, .14, 8), m); stem.position.y = .27; g.add(cup, stem); [-1, 1].forEach(s => { const h = new THREE.Mesh(new THREE.TorusGeometry(.05, .015, 6, 10), m); h.position.set(s * .14, .43, 0); g.add(h); }); return g; },
  trophy1: () => MODELS.trophy(1), trophy2: () => MODELS.trophy(2), trophy3: () => MODELS.trophy(3),
});

// ---------- Haustier ----------
const PETS = { cat: 0xf2a65a, dog: 0xc89a6a, bunny: 0xf4f0ea, fox: 0xf07a3a, panda: 0xffffff, axolotl: 0xf6a6c1, hedgehog: 0xc8a882, parrot: 0x4ac06a, turtle: 0x7ab06a, penguin: 0x3a3e52, owl: 0xb08a5a };
function makePet(p = {}) {
  const type = PETS[p.type] ? p.type : "cat", col = PETS[type], g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const dark = 0x333344, body = ball(.1, col, 0, .1, 0, 1); body.scale.set(.85, .8, 1.15);
  const head = ball(.085, col, 0, .21, .1, 1); inner.add(body, head);
  const ear = (x, h, c = col, r = .035) => { const e = roof(r, h, c, 0, 4); e.position.set(x, .3, .09); return e; };
  if (type === "cat") inner.add(ear(-.045, .06), ear(.045, .06));
  if (type === "fox") { inner.add(ear(-.05, .08), ear(.05, .08)); inner.add(ball(.04, 0xffffff, 0, .18, .17)); }
  if (type === "dog") [-1, 1].forEach(s => { const e = box(.04, .09, .03, 0x8a5a3a, 0); e.position.set(s * .08, .2, .1); e.rotation.z = s * .3; inner.add(e); });
  if (type === "bunny") [-1, 1].forEach(s => { const e = box(.035, .14, .025, col, 0); e.position.set(s * .03, .34, .08); e.rotation.z = s * .15; inner.add(e); });
  if (type === "panda") { [-1, 1].forEach(s => { inner.add(ball(.03, dark, s * .06, .29, .08), ball(.025, dark, s * .035, .22, .17)); }); }
  if (type === "axolotl") [-1, 1].forEach(s => [0, 1, 2].forEach(k => { const f = box(.015, .07, .015, 0xe06a96, 0); f.position.set(s * .09, .21 + (k - 1) * .035, .08); f.rotation.z = s * (1 + (k - 1) * .4); inner.add(f); }));
  if (type === "hedgehog") { for (let k = 0; k < 14; k++) { const a = (k % 7) / 6 * Math.PI - Math.PI / 2, r = k < 7 ? 0 : 1, sp = roof(.022, .09, 0x6a5040, 0, 4); sp.position.set(Math.sin(a) * .08, .14 + Math.cos(a) * .06 + r * .02, -.03 - r * .06); sp.rotation.x = -.9 - r * .3; sp.rotation.z = -a * .8; inner.add(sp); } inner.add(ball(.03, 0xf0d8b8, 0, .19, .16)); }
  if (type === "parrot") { body.scale.set(.75, 1.05, .8); inner.add(ball(.05, 0xffd23a, 0, .14, .07), at(roof(.025, .06, 0xffb030, 0, 4), 0, .2, .19)); inner.children[inner.children.length - 1].rotation.x = Math.PI / 2;
    const wings = []; [-1, 1].forEach(s0 => { const w = box(.02, .1, .14, 0x2a8ad0, 0); w.position.set(s0 * .085, .12, -.01); inner.add(w); wings.push(w); }); g.userData.wings = wings; g.userData.flyer = 1;
    const tl = box(.03, .02, .16, 0xe04a3a, 0); tl.position.set(0, .07, -.14); tl.rotation.x = .5; inner.add(tl); }
  if (type === "turtle") { body.material = M(0xf0d8a0); body.scale.set(.9, .5, 1.1); body.position.y = .06; const shell = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0x5a8a4a)); shell.position.y = .07; shell.scale.set(1, .8, 1.15); inner.add(shell);
    for (let k = 0; k < 5; k++) inner.add(ball(.025, 0x86b06a, Math.cos(k * 1.26) * .06, .15, Math.sin(k * 1.26) * .07)); head.position.set(0, .1, .15); head.scale.setScalar(.6); g.userData.slow = 1; }
  if (type === "penguin") { body.scale.set(.8, 1.15, .8); inner.add(ball(.07, 0xffffff, 0, .11, .05), at(roof(.02, .05, 0xffa030, 0, 4), 0, .2, .18), ball(.022, 0xffa030, -.04, .01, .04), ball(.022, 0xffa030, .04, .01, .04)); inner.children[inner.children.length - 3].rotation.x = Math.PI / 2; g.userData.waddle = 1; }
  if (type === "owl") { body.scale.set(.95, 1.1, .85); head.position.set(0, .22, .04); inner.add(ball(.032, 0xffffff, -.035, .23, .11), ball(.032, 0xffffff, .035, .23, .11), at(roof(.015, .04, 0xffb030, 0, 4), 0, .2, .13), ear(-.05, .05, col, .02), ear(.05, .05, col, .02)); inner.children[inner.children.length - 3].rotation.x = Math.PI;
    const wings = []; [-1, 1].forEach(s0 => { const w = box(.02, .12, .12, 0x8a6a40, 0); w.position.set(s0 * .09, .12, 0); inner.add(w); wings.push(w); }); g.userData.wings = wings; g.userData.flyer = 1; }
  inner.add(ball(.015, dark, -.03, .23, .175), ball(.015, dark, .03, .23, .175), ball(.014, C.pink, 0, .2, .185));
  const tail = type === "bunny" || type === "hedgehog" || type === "turtle" ? ball(.025, col, 0, .08, -.13) : type === "penguin" || type === "owl" || type === "parrot" ? ball(.01, col, 0, .1, -.08) : type === "fox" ? at(ball(.06, col, 0, 0, 0, 1), 0, .15, -.15) : box(.03, .03, .16, col, 0);
  if (!["bunny", "fox", "hedgehog", "turtle", "penguin", "owl", "parrot"].includes(type)) { tail.position.set(0, .16, -.15); tail.rotation.x = .6; } inner.add(tail); g.userData.tail = tail;
  const st = Math.min(2, p.stage || 0); g.scale.setScalar([.75, 1, 1.25][st]);
  if (p.sad) { const tear = ball(.018, 0x7fc8ff, .05, .2, .17); inner.add(tear); g.userData.tear = tear; head.position.y -= .02; }
  else if (st >= 2) inner.add(at(roof(.04, .05, C.yellow, 0, 5), 0, .32, .08)); // kleines Krönchen für ausgewachsene
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.inner = inner; return g;
}
const petHolder = new THREE.Group(); root.add(petHolder);
let petKey = "";
const basket = (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .08, 16, 1, true), M(0xb8864a)); b.material.side = THREE.DoubleSide; b.position.y = .04; g.add(b);
  const cu = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .03, 16), M(0xf3b8c8)); cu.position.y = .03; g.add(cu); const rim = new THREE.Mesh(new THREE.TorusGeometry(.16, .025, 6, 18), M(0xa0743a)); rim.rotation.x = Math.PI / 2; rim.position.y = .08; g.add(rim); g.visible = false; return g; })();
function setPet(p) {
  const k = JSON.stringify(p || null); if (k === petKey) return; petKey = k; petHolder.clear();
  if (!p || !p.type) return; const m = makePet(p); m.scale.multiplyScalar(.7); petHolder.add(m); petHolder.userData.pet = m; petHolder.userData.sad = !!p.sad;
  const z = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#3b3f78"; x.font = "bold 44px sans-serif"; x.fillText("z", 16, 48);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); sp.scale.setScalar(.12 + k * .03); sp.userData.k = k; z.add(sp); } z.visible = false; petHolder.add(z); petHolder.userData.zzz = z;
  petHolder.position.set(resident.position.x - .35, TOP, resident.position.z - .1);
}
function animatePet(dt, t) {
  const m = petHolder.userData.pet; if (!m) return; petHolder.visible = !isMini || true;
  const lead = walkMode && opts.editable ? walker : resident, hr = new Date().getHours(), sleepy = !(walkMode && opts.editable) && (hr >= 22 || hr < 7) && !isMini;
  if (!basket.parent || basket.parent !== root) root.add(basket); basket.visible = !!m && !inRoom;
  basket.position.set(resident.position.x + .35, TOP + yAt(resident.position.x + .35, resident.position.z - .15), resident.position.z - .15);
  const zz = petHolder.userData.zzz; if (zz) { zz.visible = sleepy && petHolder.position.distanceTo(basket.position) < .15; zz.children.forEach(sp => { const p = (t * .4 + sp.userData.k / 3) % 1; sp.position.set(.05 + p * .12, .25 + p * .35, 0); sp.material.opacity = 1 - p; }); }
  if (sleepy) { const dx = basket.position.x - petHolder.position.x, dz = basket.position.z - petHolder.position.z, d = Math.hypot(dx, dz);
    if (d > .04) { petHolder.position.x += dx / d * dt * .8; petHolder.position.z += dz / d * dt * .8; petHolder.rotation.y = Math.atan2(dx, dz); m.userData.inner.position.y = Math.abs(Math.sin(t * 9)) * .04; }
    else { petHolder.position.copy(basket.position); petHolder.position.y += .04; m.userData.inner.position.y = 0; m.position.y = 0; if (m.userData.wings) m.userData.wings.forEach(w => w.rotation.z = 0); m.userData.inner.scale.y = .8 + Math.sin(t * 1.5) * .04; }
    if (petHolder.parent !== root) root.add(petHolder); return; }
  m.userData.inner.scale.y = 1;
  const back = new THREE.Vector3(-.3, 0, -.25).applyAxisAngle(new THREE.Vector3(0, 1, 0), lead.rotation.y);
  const tx = lead.position.x + back.x, tz = lead.position.z + back.z;
  const dx = tx - petHolder.position.x, dz = tz - petHolder.position.z, d = Math.hypot(dx, dz), sad = petHolder.userData.sad;
  const U = m.userData; if (U.flyer) { const hov = .35 + Math.sin(t * 2) * .05; m.position.y += (hov - m.position.y) * Math.min(1, dt * 3); U.wings.forEach((w, k) => w.rotation.z = (k ? -1 : 1) * (.3 + Math.abs(Math.sin(t * (U.flyer && d > .06 ? 22 : 9))) * .9)); }
  if (U.waddle) m.rotation.z = d > .06 ? Math.sin(t * 12) * .18 : 0;
  if (d > .06) { const sp = (sad ? 1 : 1.7) * Math.min(1, d) * (U.slow ? .35 : 1); petHolder.position.x += dx / d * dt * sp * 1.4; petHolder.position.z += dz / d * dt * sp * 1.4; petHolder.rotation.y = Math.atan2(dx, dz);
    m.userData.inner.position.y = sad ? 0 : Math.abs(Math.sin(t * 11)) * .06; }
  else m.userData.inner.position.y = sad ? 0 : Math.max(0, Math.sin(t * 3)) * .03;
  if (m.userData.tail) m.userData.tail.rotation.y = Math.sin(t * (sad ? 1.5 : 6)) * (sad ? .15 : .5);
  if (m.userData.tear) m.userData.tear.position.y = .2 - ((t * .15) % .12);
  if (petHolder.parent !== root) root.add(petHolder);
}
function petThumb(p) {
  if (!tR) { tR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); tR.setSize(160, 160); }
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0xb8a6e0, 1.8)); const l = new THREE.DirectionalLight(0xfff4e0, 2); l.position.set(3, 5, 4); s.add(l);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.3, .26, .06, 12), M(C.grass)); base.position.y = -.03; s.add(base);
  const a = makePet({ ...p, stage: 1 }); a.rotation.y = .5; s.add(a);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(.45, .5, 1.1); cam.lookAt(0, .16, 0); tR.render(s, cam); return tR.domElement.toDataURL();
}

// ---------- Innenräume (Zuhause, Praxis, Garten) ----------
const RS = 6, RH = RS / 2;
const WALLS = { castle: 0x7d768c, cabin: 0xb98a5c, plane: 0xf1f3f8, libr: 0x8f6f8f, cafe: 0xe9d2b0, cream: 0xf6ead8, rose: 0xf3c9cf, mint: 0xcdebd9, sky: 0xcfe3f5, lavender: 0xddd0f0, sand: 0xe9d6b8, white: 0xfafafa, sage: 0xb9cfb0, night: 0x56628f, peach: 0xf9cfb0 };
const FLOORS = { flag: [0x8f8578, 0x82786c], aisle: [0x7f8fb4, 0x7686aa], dark: [0x8a5f40, 0x7d5538], cafefl: [0x3b3f50, 0xf2eee6], wood: [0xc99a6a, 0xb98a5c], light: [0xe6cba0, 0xd9bc8e], tiles: [0xf2f2f2, 0xd8dde6], carpet: [0xd9c8e8, 0xd9c8e8], stone: [0xc4beb5, 0xb5afa6], terra: [0xd9886a, 0xc97a5c], grass: [C.grass, C.grass] };
const fabric = (c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true }); return m; };
const rbox = (w, h, d, c, x = 0, y = h / 2, z = 0) => at(box(w, h, d, c, 0), x, y, z);
const softBox = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(Math.min(h, d) / 2, Math.max(.001, w - Math.min(h, d)), 4, 8), fabric(c)); m.rotation.z = Math.PI / 2; m.scale.set(1, 1, d / Math.min(h, d)); m.position.set(x, y, z); return m; };
const legs4 = (w, d, h, c = C.wood) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => at(cyl(.025, .025, h, c, 5, 0), a * (w / 2 - .05), h / 2, b * (d / 2 - .05)));
const potPlant = (s = 1, x = 0, z = 0) => grp(at(cyl(.12 * s, .09 * s, .2 * s, 0xd9886a, 8, .1 * s), x, 0, z), ball(.18 * s, C.leaf, x, .34 * s, z), ball(.13 * s, C.leaf2, x + .06 * s, .48 * s, z + .03 * s));
const glowMat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .7 });
const FURN = {
  // Läden innen
  s_shelf_bread: () => { const g = grp(rbox(.9, .9, .3, 0xc99a6a, 0, .45, -.12)); [.25, .5, .75].forEach((y, r) => { g.add(rbox(.86, .02, .28, 0xa87a50, 0, y, -.1)); for (let k = 0; k < 4; k++) g.add(r % 2 ? pretzel(-.3 + k * .2, y, -.05) : bread(-.3 + k * .2, y, -.05)); }); g.scale.setScalar(1.4); return g; },
  s_shelf_books: () => { const g = grp(rbox(.9, 1, .3, 0x8a5f40, 0, .5, -.12)); [.08, .36, .64].forEach(y => { g.add(rbox(.86, .02, .28, 0x6a4a30, 0, y, -.1)); g.add(bookRow(-.2, y, -.05, 8), bookRow(.2, y, -.05, 8)); }); g.scale.setScalar(1.4); return g; },
  s_shelf_toys: () => { const g = grp(rbox(.9, .9, .3, 0xffe9a0, 0, .45, -.12)); [.25, .55].forEach(y => g.add(rbox(.86, .02, .28, 0xe8c870, 0, y, -.1)));
    g.add(ball(.06, C.red, -.3, .32, -.05), ball(.05, C.blue, -.1, .31, -.05), at(box(.08, .08, .08, C.yellow, 0), .12, .3, -.05), at(box(.08, .08, .08, C.mint, 0), .3, .3, -.05), ball(.07, 0xc08a50, -.2, .62, -.05), ball(.05, 0xc08a50, -.2, .72, -.05), at(cyl(.05, .05, .1, C.pink, 8, 0), .15, .6, -.05)); g.scale.setScalar(1.4); return g; },
  s_flowers: () => { const g = grp(rbox(.9, .3, .4, 0x9b6b43, 0, .15, 0)); [-.3, -.1, .1, .3].forEach((x, k) => { const c = [C.red, C.pink, C.yellow, C.purple][k]; g.add(at(cyl(.07, .06, .14, 0x9a9aa8, 8, 0), x, .37, 0)); for (let j = 0; j < 4; j++) g.add(ball(.04, c, x + (j % 2 - .5) * .06, .48 + (j > 1 ? .04 : 0), (j > 1 ? .03 : -.03))); }); g.scale.setScalar(1.3); return g; },
  s_icecase: () => { const g = grp(rbox(.95, .5, .45, 0xffffff, 0, .25, 0), rbox(.95, .03, .45, 0xc4beb5, 0, .51, 0)); const glass = new THREE.Mesh(new THREE.BoxGeometry(.9, .18, .02), new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: .5 })); glass.position.set(0, .62, .2); glass.rotation.x = -.4; g.add(glass);
    [C.pink, 0xfff3d6, 0x8a5a3a, C.mint, C.yellow].forEach((c, k) => { g.add(at(box(.15, .05, .2, 0xd8dde6, 0), -.36 + k * .18, .54, 0), ball(.05, c, -.36 + k * .18, .58, 0)); }); g.scale.setScalar(1.3); return g; },
  s_oven: () => { const g = grp(rbox(.8, .5, .6, 0xb5463a, 0, .25, -.05)); const dome = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xc8603a)); dome.position.set(0, .5, -.05); g.add(dome);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(.14, 12, 0, Math.PI), glowMat(0xff8a30)); mouth.position.set(0, .52, .34); mouth.userData.glow = 1; mouth.userData.flame = 1; g.add(mouth, at(cyl(.06, .06, .3, 0x6a6a78, 8, 0), .2, .95, -.15)); g.scale.setScalar(1.2); return g; },
  s_washer: () => { const g = grp(rbox(.5, .55, .45, 0xffffff, 0, .275, 0), at(disc(.15, 0x6a7a9a, 16), 0, .26, .23), at(disc(.11, 0x9ad8f2, 16), 0, .26, .235), rbox(.4, .06, .02, 0xd8dde6, 0, .48, .23)); g.scale.setScalar(1.2); return g; },
  s_bikerack: () => { const g = grp(rbox(.9, .03, .2, 0x6a6a78, 0, .02, 0)); [-.3, 0, .3].forEach((x, k) => { const b = bike([C.coral, C.blue, C.mint][k], 2.2); b.rotation.y = Math.PI / 2; b.position.set(x, 0, 0); g.add(b); }); return g; },
  s_vettable: () => { const g = grp(rbox(.8, .05, .45, 0xd8dde6, 0, .5, 0), rbox(.06, .5, .06, 0x8a8a98, 0, .25, 0), rbox(.5, .03, .3, 0x6a8a9a, 0, .02, 0)); const d = dogM(0xe0b070); d.scale.setScalar(2.2); d.position.set(0, .52, 0); g.add(d); return g; },
  s_mailwall: () => { const g = grp(rbox(.9, .9, .2, 0x3a5a9a, 0, .45, -.15)); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) g.add(rbox(.18, .2, .02, 0xffd66b, -.3 + k * .2, .2 + r * .26, -.04)); g.scale.setScalar(1.3); return g; },
  s_parcels: () => grp(rbox(.3, .25, .3, 0xc89a6a, -.15, .125, 0), rbox(.25, .2, .25, 0xb88a5a, .18, .1, .05), rbox(.2, .18, .2, 0xd8aa7a, -.1, .34, 0), rbox(.32, .01, .05, 0xe8dcc0, -.15, .26, 0)),
  s_screen: () => { const g = grp(rbox(1.0, .7, .04, 0x2a2a35, 0, .75, -.3)); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.92, .62), glowMat(0x9ad8f2)); sc.position.set(0, .75, -.27); sc.userData.glow = 1; g.add(sc, rbox(1.1, .1, .1, C.red, 0, .35, -.3)); g.scale.setScalar(1.6); return g; },
  s_seats: () => { const g = new THREE.Group(); [-.3, 0, .3].forEach(x => g.add(rbox(.24, .2, .26, C.red, x, .1, 0), rbox(.24, .3, .06, C.red, x, .3, -.12))); g.scale.setScalar(1.25); return g; },
  s_instruments: () => { const g = grp(rbox(.9, .04, .4, 0x8a5f40, 0, .02, 0)); const gt = (x, c) => grp(ball(.1, c, x, .25, 0, 1), ball(.075, c, x, .38, 0, 1), at(box(.03, .35, .02, 0x5a3a20, 0), x, .6, 0)); g.add(gt(-.25, 0xc87a3a), gt(.05, C.red)); g.add(at(cyl(.15, .15, .15, 0xffffff, 14, 0), .3, .1, 0), at(cyl(.15, .15, .02, 0x6a4a3a, 14, 0), .3, .18, 0)); g.scale.setScalar(1.2); return g; },
  s_teatable: () => grp(rbox(.7, .15, .5, 0x6a4a36, 0, .15), rbox(.25, .04, .25, 0xd9c8a0, -.45, .02), rbox(.25, .04, .25, 0xd9c8a0, .45, .02), ball(.06, 0xe8eef0, 0, .28, 0, 1), cup(.15, .22, .05, 0xe8eef0), cup(-.15, .22, -.05, 0xe8eef0)),
  s_market: () => { const g = grp(rbox(.9, .35, .45, 0x9b6b43, 0, .175, 0)); [C.red, C.yellow, 0xf09a3a, C.leaf, C.purple].forEach((c, k) => { for (let j = 0; j < 3; j++) g.add(ball(.05, c, -.36 + k * .18 + (j - 1) * .04, .39 + (j === 1 ? .04 : 0), (j - 1) * .05)); }); g.scale.setScalar(1.2); return g; },
  s_pots: () => { const g = new THREE.Group(); [[-.25, -.15, C.leaf], [.2, -.2, C.pink], [-.1, .2, C.yellow], [.25, .2, C.leaf2]].forEach(([x, z, c]) => g.add(at(potM(), x, .05, z), ball(.1, c, x, .17, z))); g.scale.setScalar(1.4); return g; },

  // Wohnen
  f_sofa: () => grp(rbox(.9, .18, .42, 0x8fa8e0, 0, .18), rbox(.9, .32, .12, 0x7d96d0, 0, .34, -.17), rbox(.1, .22, .42, 0x7d96d0, -.42, .3), rbox(.1, .22, .42, 0x7d96d0, .42, .3), ball(.07, 0xffd36b, -.25, .38, -.06, 1), ...legs4(.85, .38, .1)),
  f_armchair: () => grp(rbox(.48, .18, .45, 0xf3a6a6, 0, .2), rbox(.48, .32, .1, 0xe69292, 0, .36, -.18), rbox(.08, .2, .42, 0xe69292, -.22, .32), rbox(.08, .2, .42, 0xe69292, .22, .32), ...legs4(.44, .4, .12)),
  f_coffeetable: () => grp(rbox(.6, .05, .36, 0xd9b48a, 0, .25), ...legs4(.55, .32, .23), at(cyl(.05, .04, .08, C.coral, 8, .04), .12, .27, 0), at(box(.14, .02, .1, 0x8fa8e0, 0), -.12, .285, 0)),
  f_rug: () => { const r = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .02, 24), fabric(0xf6c9a8)); r.scale.z = .7; r.position.y = .01; const r2 = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .022, 24), fabric(0xfbe3cf)); r2.scale.z = .7; r2.position.y = .012; return grp(r, r2); },
  f_tv: () => grp(rbox(.7, .22, .3, 0xd9b48a, 0, .11), rbox(.62, .38, .04, 0x2b2b38, 0, .44, -.05), at(new THREE.Mesh(new THREE.BoxGeometry(.56, .32, .01), new THREE.MeshStandardMaterial({ color: 0x6fa8e8, emissive: 0x3a70c0, emissiveIntensity: .5 })), 0, .44, -.025)),
  f_bookshelf: () => { const g = grp(rbox(.7, .9, .26, 0xc99a6a, 0, .45, -.05)); [.22, .48, .74].forEach(y => { g.add(rbox(.62, .02, .2, 0xb5885a, 0, y, 0)); for (let k = 0; k < 7; k++) g.add(rbox(.06, .16 + (k % 3) * .03, .16, [C.coral, C.blue, C.yellow, C.mint, C.purple, C.pink, 0xffffff][(k + y * 10) % 7 | 0], -.26 + k * .085, y + .1, .02)); }); return g; },
  f_floorlamp: () => { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.1, .17, .18, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd27a, emissiveIntensity: .5, side: THREE.DoubleSide })); sh.position.y = .82; sh.userData.glow = 1; return grp(cyl(.12, .14, .03, 0x555566, 10, .015), cyl(.015, .015, .78, 0x555566, 6, .4), sh); },
  f_plant: () => grp(at(cyl(.13, .1, .24, 0xffffff, 10, .12), 0, 0, 0), ...[0, 1, 2, 3, 4].map(k => { const l = ball(.12, k % 2 ? C.leaf : C.leaf2, Math.cos(k * 1.3) * .1, .4 + k * .06, Math.sin(k * 1.3) * .1); l.scale.set(1.4, .5, .9); l.rotation.y = k; return l; })),
  f_beanbag: () => { const b = ball(.26, C.yellow, 0, .18, 0, 2); b.scale.set(1, .65, 1); b.material = fabric(0xffd36b); return grp(b); },
  f_fireplace: () => { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 0), glowMat(0xff8a30)); f.position.set(0, .2, .02); f.userData.glow = 1; f.userData.flame = 1; return grp(rbox(.8, .7, .3, 0xd6cfc7, 0, .35, -.08), rbox(.44, .34, .2, 0x3a3030, 0, .26, 0), rbox(.9, .06, .36, 0xb8b0a6, 0, .73, -.06), f); },
  f_piano: () => grp(rbox(.8, .55, .32, 0x2b2b38, 0, .4, -.05), rbox(.74, .03, .12, 0xffffff, 0, .55, .14), rbox(.4, .2, .22, 0x2b2b38, 0, .1, .3)),
  // Schlafen & Arbeiten
  f_bed: () => grp(rbox(.75, .2, .95, 0xd9b48a, 0, .1), rbox(.7, .12, .9, 0xffffff, 0, .26), rbox(.72, .08, .55, 0x9fc5f0, 0, .34, .17), rbox(.5, .08, .2, 0xffffff, 0, .36, -.3), rbox(.78, .5, .06, 0xc99a6a, 0, .25, -.47)),
  f_nightstand: () => { const l = new THREE.Mesh(new THREE.ConeGeometry(.08, .1, 10), new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd27a, emissiveIntensity: .5 })); l.position.y = .48; l.userData.glow = 1; return grp(rbox(.32, .3, .3, 0xd9b48a, 0, .15), rbox(.22, .02, .01, 0x8a6a4a, 0, .2, .15), at(cyl(.02, .03, .12, 0xffffff, 6, 0), 0, .36, 0), l); },
  f_wardrobe: () => grp(rbox(.75, 1.1, .4, 0xe6cba0, 0, .55, -.05), rbox(.01, 1, .01, 0x8a6a4a, 0, .55, .15), ball(.02, 0x8a6a4a, -.05, .6, .16), ball(.02, 0x8a6a4a, .05, .6, .16)),
  f_desk: () => grp(rbox(.8, .04, .42, 0xe6cba0, 0, .45), ...legs4(.76, .38, .43, 0xffffff), rbox(.3, .2, .02, 0x2b2b38, 0, .6, -.12), rbox(.2, .01, .12, 0xdddddd, 0, .475, .05), potPlant(.4, .3, -.1)),
  f_chair: () => grp(rbox(.36, .04, .36, 0xf3a6a6, 0, .27), rbox(.36, .32, .04, 0xf3a6a6, 0, .45, -.16), ...legs4(.32, .32, .25, 0xffffff)),
  f_vanity: () => grp(rbox(.6, .4, .32, 0xffffff, 0, .2, -.05), at(new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .02, 16), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, metalness: .5, roughness: .1 })), 0, .68, -.18)),
  // Küche & Bad
  f_counter: () => grp(rbox(.9, .45, .42, 0xffffff, 0, .225, -.05), rbox(.92, .04, .44, 0xc4beb5, 0, .47, -.05), rbox(.8, .3, .3, 0xffffff, 0, .9, -.12), at(cyl(.06, .05, .08, C.coral, 8, 0), .25, .53, 0), at(cyl(.08, .08, .04, 0x9fc5f0, 8, 0), -.2, .5, 0)),
  f_stove: () => { const g = grp(rbox(.5, .45, .42, 0xd8dde6, 0, .225, -.05), rbox(.4, .2, .02, 0x2b2b38, 0, .22, .17)); [[-.1, -.1], [.1, -.1], [-.1, .08], [.1, .08]].forEach(([x, z]) => g.add(at(cyl(.06, .06, .01, 0x333344, 10, 0), x, .455, z - .05))); g.add(at(cyl(.08, .07, .1, C.red, 10, 0), .1, .5, .03)); return g; },
  f_fridge: () => grp(rbox(.45, 1.05, .42, 0xf0f4fa, 0, .525, -.05), rbox(.44, .01, .41, 0xc8d0dc, 0, .7, -.04), rbox(.02, .2, .02, 0x9aa7b5, .17, .85, .17), rbox(.02, .2, .02, 0x9aa7b5, .17, .5, .17)),
  f_dining: () => { const g = grp(at(cyl(.32, .32, .04, 0xe6cba0, 16, 0), 0, .42, 0), at(cyl(.04, .1, .42, 0xc99a6a, 8, .21), 0, 0, 0), at(cyl(.06, .05, .1, 0xffffff, 8, 0), 0, .49, 0), ball(.05, C.pink, 0, .58, 0));
    [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2, c = grp(rbox(.2, .03, .2, 0xf3a6a6, 0, .25), rbox(.2, .2, .03, 0xf3a6a6, 0, .36, -.1), ...legs4(.18, .18, .24, 0xffffff)); c.position.set(Math.sin(a) * .42, 0, Math.cos(a) * .42); c.rotation.y = a + Math.PI; g.add(c); }); return g; },
  f_bathtub: () => { const t = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .5, 4, 10), M(0xffffff)); t.rotation.z = Math.PI / 2; t.scale.set(1, 1.1, .9); t.position.y = .22;
    const w = new THREE.Mesh(new THREE.BoxGeometry(.6, .02, .28), new THREE.MeshStandardMaterial({ color: 0x9fd8f5, transparent: true, opacity: .8 })); w.position.y = .36; return grp(t, w, ball(.05, 0xffffff, .1, .38, .05), ball(.04, 0xffffff, .18, .39, -.03), at(cyl(.015, .015, .25, 0xc8d0dc, 6, 0), -.38, .45, 0)); },
  f_toilet: () => grp(at(cyl(.12, .09, .24, 0xffffff, 12, .12), 0, 0, .05), at(cyl(.14, .14, .03, 0xffffff, 12, 0), 0, .26, .05), rbox(.3, .3, .12, 0xffffff, 0, .4, -.16)),
  f_sink: () => grp(rbox(.5, .45, .32, 0xd9b48a, 0, .225, -.05), at(cyl(.14, .1, .06, 0xffffff, 12, 0), 0, .48, 0), at(cyl(.015, .015, .14, 0xc8d0dc, 6, 0), 0, .55, -.12), at(new THREE.Mesh(new THREE.BoxGeometry(.4, .5, .02), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, metalness: .5, roughness: .1 })), 0, .95, -.2)),
  // Praxis
  f_couch: () => grp(rbox(1, .16, .4, 0x9c7bc8, 0, .3), rbox(.25, .18, .4, 0x8a68b8, -.4, .45), ...legs4(.95, .36, .22, 0xc99a6a), rbox(.2, .06, .3, 0xffffff, -.38, .55)),
  f_therachair: () => grp(rbox(.5, .18, .48, 0x6fae8a, 0, .22), rbox(.5, .5, .12, 0x5f9e7a, 0, .5, -.2), rbox(.08, .22, .46, 0x5f9e7a, -.23, .35), rbox(.08, .22, .46, 0x5f9e7a, .23, .35), ...legs4(.46, .44, .13, 0xc99a6a), rbox(.2, .02, .14, 0xffffff, .24, .47, .05)),
  f_reception: () => grp(rbox(1, .55, .35, 0xffffff, 0, .275), rbox(1.04, .04, .4, 0xd9b48a, 0, .57), rbox(.26, .18, .02, 0x2b2b38, -.2, .7, -.05), potPlant(.35, .35, 0), at(box(.12, .05, .08, C.coral, 0), .05, .6, .05)),
  f_waitchairs: () => { const g = new THREE.Group(); [-.32, 0, .32].forEach((x, k) => g.add(grp(rbox(.28, .05, .3, [C.mint, C.yellow, C.pink][k], x, .27), rbox(.28, .26, .04, [C.mint, C.yellow, C.pink][k], x, .43, -.13)))); g.add(rbox(.95, .03, .3, 0x9aa7b5, 0, .23)); [-.4, .4].forEach(x => g.add(rbox(.03, .22, .25, 0x9aa7b5, x, .11))); return g; },
  f_water: () => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .3, 12), new THREE.MeshStandardMaterial({ color: 0x9fd8f5, transparent: true, opacity: .75 })); b.position.y = .86; return grp(rbox(.3, .7, .3, 0xf0f4fa, 0, .35), b, at(box(.03, .03, .05, C.blue, 0), 0, .5, .17)); },
  f_cabinet: () => grp(rbox(.4, .8, .4, 0xc8d0dc, 0, .4, -.05), ...[.2, .45, .7].map(y => rbox(.3, .02, .01, 0x6a7686, 0, y, .155))),
  f_toybox: () => grp(rbox(.5, .3, .34, C.blue, 0, .15), rbox(.52, .04, .36, C.yellow, 0, .32), ball(.07, C.red, .12, .42, 0), rbox(.12, .12, .12, C.mint, -.12, .41, .03), at(roof(.07, .14, C.purple, 0, 4), 0, .42, -.08)),
  f_whiteboard: () => grp(rbox(.85, .55, .03, 0xffffff, 0, .75, -.05), rbox(.88, .58, .02, 0x9aa7b5, 0, .75, -.07), ...[-.38, .38].map(x => rbox(.03, .5, .03, 0x9aa7b5, x, .25, -.05)), rbox(.3, .02, .01, C.blue, -.1, .85, -.03), rbox(.2, .02, .01, C.coral, .1, .7, -.03)),
  f_aquarium: () => { const t = new THREE.Mesh(new THREE.BoxGeometry(.6, .35, .3), new THREE.MeshStandardMaterial({ color: 0x8fd0f0, transparent: true, opacity: .55, emissive: 0x3a90c0, emissiveIntensity: .2 })); t.position.y = .62; return grp(rbox(.62, .44, .32, 0x5a4a6a, 0, .22), t, ball(.04, 0xf09a3a, .1, .65, 0), ball(.035, C.yellow, -.12, .58, .05), at(cyl(.02, .02, .2, C.leaf, 4, 0), -.2, .55, 0)); },
  f_tissues: () => grp(at(cyl(.18, .18, .03, 0xd9b48a, 14, 0), 0, .42, 0), at(cyl(.025, .05, .42, 0xc99a6a, 8, .21), 0, 0, 0), rbox(.14, .07, .09, C.pink, 0, .47), at(roof(.03, .05, 0xffffff, 0, 4), 0, .53, 0), at(cyl(.04, .03, .08, 0xffffff, 8, 0), .1, .47, .05)),
  f_sandtray: () => grp(rbox(.7, .1, .5, 0xc99a6a, 0, .4), rbox(.62, .03, .42, 0xf0d9a0, 0, .45), ...legs4(.66, .46, .36), ball(.04, C.red, .1, .48, .1), at(roof(.04, .1, C.leaf, 0, 6), -.15, .5, -.05), rbox(.06, .06, .06, C.blue, .2, .49, -.1)),
  f_clock: () => { const f = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .02, 16), M(0xffffff)); f.rotation.x = Math.PI / 2; f.position.set(0, .95, .07); return grp(rbox(.3, 1.1, .14, 0x8a6a4a, 0, .55), f, at(box(.01, .08, .01, 0x333344, 0), 0, .98, .085), ball(.03, 0xffd34a, 0, .45, .07)); },
  f_diploma: () => grp(rbox(.5, .36, .02, 0xc99a6a, 0, 1.1, -.4), rbox(.44, .3, .01, 0xffffff, 0, 1.1, -.385), rbox(.2, .02, .01, 0x333344, 0, 1.16, -.378), ball(.03, 0xd94a4a, .12, 1.0, -.378)),
  // Garten
  f_hammock: () => { const n = softBox(.7, .06, .3, 0xf3c96b, 0, .38, 0); return grp(...[-.45, .45].map(x => rbox(.06, .7, .06, C.wood, x, .35)), n); },
  f_grill: () => grp(at(cyl(.18, .12, .14, 0x333344, 12, 0), 0, .5, 0), ...[-1, 0, 1].map(k => { const l = cyl(.015, .015, .45, 0x333344, 4, 0); l.position.set(Math.cos(k * 2.1) * .1, .22, Math.sin(k * 2.1) * .1); return l; }), at(new THREE.Mesh(new THREE.IcosahedronGeometry(.06, 0), glowMat(0xff7a30)), 0, .58, 0)),
  f_gnome: () => grp(at(cyl(.09, .11, .2, C.blue, 8, .1), 0, 0, 0), ball(.08, SKIN.s1, 0, .26, 0, 1), ball(.07, 0xffffff, 0, .21, .05), at(roof(.09, .22, C.red, 0, 8), 0, .42, 0)),
  f_vegbed: () => { const g = grp(rbox(.85, .16, .5, 0x8a6a4a, 0, .08), rbox(.8, .02, .45, 0x6a4a30, 0, .165)); for (let k = 0; k < 6; k++) { const x = -.3 + (k % 3) * .3, z = k < 3 ? -.1 : .1; g.add(ball(.07, k % 2 ? C.leaf : 0x6fbf4a, x, .22, z)); if (k % 2) g.add(ball(.035, k > 2 ? C.red : 0xf09a3a, x + .05, .24, z + .04)); } return g; },
  f_trampoline: () => { const t = new THREE.Mesh(new THREE.TorusGeometry(.4, .04, 6, 20), M(C.blue)); t.rotation.x = Math.PI / 2; t.position.y = .3; const m = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .01, 20), M(0x2b2b38)); m.position.y = .3; return grp(t, m, ...[0, 1, 2, 3].map(k => at(cyl(.02, .02, .3, 0x9aa7b5, 4, .15), Math.cos(k * 1.57) * .38, 0, Math.sin(k * 1.57) * .38))); },
  f_schooldesk: () => grp(rbox(.62, .04, .38, 0xe6cba0, 0, .45, 0), ...legs4(.58, .34, .43, 0x7a8aa0), rbox(.4, .02, .26, 0xffffff, -.05, .48, .02), at(cyl(.01, .01, .16, C.coral, 4, 0), .18, .48, .05),
    at(grp(rbox(.36, .04, .32, 0x8fa8e0, 0, .27), rbox(.36, .3, .04, 0x8fa8e0, 0, .45, .16), ...legs4(.32, .28, .25, 0x7a8aa0)), 0, 0, .42)),
  f_longtable: () => { const g = grp(rbox(1.5, .06, .55, 0x5e3f2a, 0, .52, -.32), ...legs4(1.4, .45, .5, 0x4a3020).map(l => { l.position.z -= .32; return l; }));
    [-.5, 0, .5].forEach((x, k) => { g.add(at(cyl(.07, .05, .04, 0xd9c27a, 8, 0), x, .57, -.32)); if (k !== 1) g.add(rbox(.18, .04, .13, [0x8a3a5a, 0x2f6a8a][k / 2], x + .1, .57, -.25)); });
    g.add(at(cyl(.02, .025, .2, 0xd9c27a, 6, 0), 0, .69, -.32)); const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(.035, 0), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb84a, emissiveIntensity: 1 })); fl.position.set(0, .82, -.32); fl.userData.glow = 1; fl.userData.flame = 1; g.add(fl); return g; },
  f_bench: () => grp(rbox(1.1, .06, .32, 0x6a4a30, 0, .3), ...legs4(1.0, .26, .3, 0x4a3020)),
  f_cauldron: () => { const g = new THREE.Group(); const pot = new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10, 0, Math.PI * 2, Math.PI * .25, Math.PI * .75), M(0x2b2b33)); pot.position.y = .3; g.add(pot);
    [0, 2.1, 4.2].forEach(a => g.add(at(cyl(.03, .03, .14, 0x2b2b33, 5, 0), Math.cos(a) * .18, .05, Math.sin(a) * .18)));
    const brew = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .02, 14), new THREE.MeshStandardMaterial({ color: 0x6fe08a, emissive: 0x3fd06a, emissiveIntensity: .9 })); brew.position.y = .5; brew.userData.glow = 1; g.add(brew);
    [[.05, .58, 0], [-.07, .64, .04], [0, .72, -.05]].forEach(([x, y, z], k) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.035 - k * .006, 1), new THREE.MeshStandardMaterial({ color: 0xb8ffc8, emissive: 0x6fe08a, emissiveIntensity: .7, transparent: true, opacity: .8 })); b.position.set(x, y, z); b.userData.bubble = k; g.add(b); });
    return g; },
  f_owlperch: () => { const g = grp(at(cyl(.03, .03, 1.1, 0x5e3f2a, 6, 0), 0, .55, 0), rbox(.4, .04, .04, 0x5e3f2a, 0, 1.1), at(cyl(.15, .18, .04, 0x5e3f2a, 8, 0), 0, .02, 0));
    const body = ball(.12, 0x9b7a5a, 0, 1.25, 0, 1); body.scale.y = 1.3; g.add(body, ball(.09, 0xb89a7a, 0, 1.4, .02, 1), ball(.03, 0xffe27a, -.04, 1.42, .09), ball(.03, 0xffe27a, .04, 1.42, .09), ball(.014, 0x222222, -.04, 1.42, .115), ball(.014, 0x222222, .04, 1.42, .115), at(roof(.02, .05, 0xf09a3a, 0, 4), 0, 1.38, .11));
    g.children[g.children.length - 1].rotation.x = Math.PI; [-1, 1].forEach(x => g.add(at(roof(.025, .07, 0x9b7a5a, 0, 3), x * .05, 1.5, 0))); return g; },
  f_lectern: () => { const g = grp(at(cyl(.06, .12, .9, 0x5e3f2a, 6, 0), 0, .45, 0), at(cyl(.18, .2, .05, 0x5e3f2a, 8, 0), 0, .02, 0)); const top = rbox(.5, .04, .36, 0x5e3f2a, 0, .95); top.rotation.x = .35; g.add(top);
    const book = rbox(.42, .03, .3, 0xf4ecd8, 0, .99, 0); book.rotation.x = .35; g.add(book); const sp = new THREE.Mesh(new THREE.OctahedronGeometry(.04), new THREE.MeshStandardMaterial({ color: 0xbfe3ff, emissive: 0x9fd0ff, emissiveIntensity: 1 })); sp.position.set(0, 1.18, .02); sp.userData.glow = 1; sp.userData.spark = 1; g.add(sp); return g; },
  f_orrery: () => { const g = grp(at(cyl(.05, .1, .5, 0xd9c27a, 6, 0), 0, .25, 0), ball(.1, 0xffd27a, 0, .62, 0, 1)); const ring = new THREE.Group(); ring.position.y = .62; ring.userData.spin = 1;
    [[.25, 0x6fa8e0], [.38, 0xe08a6f], [.5, 0xb59be0]].forEach(([r, c], k) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .008, 4, 32), M(0xd9c27a)); t.rotation.x = Math.PI / 2 + k * .3; ring.add(t, ball(.04, c, Math.cos(k * 2) * r, 0, Math.sin(k * 2) * r, 1)); }); g.add(ring); return g; },
  f_planerow2: () => { const g = new THREE.Group(); [-.24, .24].forEach(x => { const s = FURN.f_planeseat(); s.position.x = x; s.scale.set(1.05, 1, 1); g.add(s); }); return g; },
  f_planeseat: () => grp(rbox(.42, .1, .4, 0x4a6ab0, 0, .32), rbox(.42, .55, .1, 0x4a6ab0, 0, .6, .2), rbox(.3, .14, .08, 0xffffff, 0, .82, .21), rbox(.05, .12, .36, 0x3a5490, -.2, .44), rbox(.05, .12, .36, 0x3a5490, .2, .44), rbox(.36, .2, .3, 0x5a6070, 0, .13), rbox(.3, .02, .2, 0xc8cdd8, 0, .62, .27)),
  f_cafetable: () => grp(at(cyl(.26, .26, .03, 0xffffff, 16, 0), 0, .48, 0), at(cyl(.025, .1, .48, 0x2b2b38, 8, .24), 0, 0, 0), at(cyl(.04, .035, .07, C.coral, 8, 0), .08, .52, 0), at(cyl(.035, .03, .06, 0xffffff, 8, 0), -.1, .52, .05), ball(.05, C.pink, 0, .56, -.1)),
  f_cafechair: () => grp(at(cyl(.15, .15, .03, 0xd9886a, 12, 0), 0, .3, 0), ...legs4(.22, .22, .3, 0x2b2b38), rbox(.26, .26, .03, 0x2b2b38, 0, .45, -.13)),
  f_counterbar: () => grp(rbox(1, .6, .4, 0xc99a6a, 0, .3), rbox(1.04, .04, .45, 0x3b3f50, 0, .62), rbox(.25, .3, .2, 0x9aa7b5, -.3, .79), at(cyl(.06, .06, .1, 0xffffff, 8, 0), .1, .69, 0), at(roof(.08, .2, 0xffe6c8, 0, 8), .3, .72, 0)),
  f_readtable: () => { const g = grp(rbox(1.3, .05, .6, 0x8a5f40, 0, .5), ...legs4(1.25, .55, .48, 0x6a4a30)); [-.4, .4].forEach(x => { const sh = new THREE.Mesh(new THREE.ConeGeometry(.09, .1, 10), new THREE.MeshStandardMaterial({ color: 0x3f8a5a, emissive: 0xffd27a, emissiveIntensity: .2 })); sh.position.set(x, .72, 0); sh.userData.glow = 1; g.add(at(cyl(.01, .01, .18, 0xd4af37, 4, 0), x, .62, 0), sh); });
    g.add(rbox(.2, .04, .14, C.coral, -.1, .54, .1), rbox(.18, .03, .13, C.blue, .2, .54, -.1)); return g; },
  f_teacherdesk: () => grp(rbox(1.1, .5, .45, 0xc99a6a, 0, .25), rbox(1.14, .04, .5, 0xb5885a, 0, .52), at(box(.2, .14, .02, C.red, 0), .3, .6, 0), ball(.08, C.red, -.3, .6, 0, 1), potPlant(.35, -.45, -.05)),
  f_parasol: () => MODELS.umbrella ? MODELS.umbrella() : grp(),
};
Object.assign(MODELS, FURN);

const roomG = new THREE.Group(); scene.add(roomG); roomG.visible = false;
const roomItemsG = new THREE.Group();
let inRoom = false, roomKey = "", roomOpts = {}, wasPlane = false;
function buildPlane(r, o) {
  const R = 2.45, cy = .95, L = RS, body = 0xf4f6fb, stripe = 0x4f74c9, side = THREE.DoubleSide;
  const mat = (c, e) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .7, side, ...(e || {}) });
  // Rumpf: aufgeschnittene Röhre (links ganz, unten, rechts nur bis Fensterbrüstung)
  const N = 26, a0 = 100 * Math.PI / 180, a1 = 345 * Math.PI / 180;
  for (let k = 0; k < N; k++) { const a = a0 + (a1 - a0) * (k + .5) / N, w = 2 * R * Math.sin((a1 - a0) / N / 2) + .02;
    const deg = a * 180 / Math.PI, col = deg > 186 && deg < 200 ? stripe : deg > 200 && deg < 206 ? 0xffd54a : body;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(.1, w, L + .4), mat(col)); seg.position.set(Math.cos(a) * R, cy + Math.sin(a) * R, 0); seg.rotation.z = a; seg.castShadow = seg.receiveShadow = true; roomG.add(seg); }
  // Innenverkleidung (helles Grau) über der linken Wand
  for (let k = 0; k < 10; k++) { const a = a0 + (Math.PI * 1.08 - a0) * (k + .5) / 10, w = 2 * (R - .07) * Math.sin((Math.PI * 1.08 - a0) / 10 / 2) + .02;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(.03, w, L + .3), mat(0xe6e9f0)); seg.position.set(Math.cos(a) * (R - .07), cy + Math.sin(a) * (R - .07), 0); seg.rotation.z = a; roomG.add(seg); }
  // Boden, Teppich, Mittelgang
  const hw = Math.sqrt(R * R - cy * cy) - .05;
  roomG.add(at(box(2 * hw, .08, L + .3, 0x8a93a6, 0), 0, -.04, 0), at(box(2 * hw - .3, .02, L, 0x56608a, 0), 0, .01, 0), at(box(.9, .025, L, 0x9b4a5a, 0), 0, .02, 0));
  for (let z = -2.6; z < 3; z += .5) roomG.add(at(box(.06, .028, .06, 0xffd54a, 0), -.38, .02, z), at(box(.06, .028, .06, 0xffd54a, 0), .38, .02, z));
  // Bullaugen links und rechts (rechts nur angedeutet in der Brüstung nicht nötig)
  for (let k = 0; k < 6; k++) { const z = -2.5 + k * 1, a = Math.PI * 1.0, x = Math.cos(a) * (R - .1), y = cy + .25;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 8, 18), mat(0xd0d6e2)); ring.rotation.y = Math.PI / 2; ring.position.set(x + .02, y, z);
    const pane = new THREE.Mesh(new THREE.CircleGeometry(.19, 18), new THREE.MeshStandardMaterial({ color: 0x9ad8f2, emissive: 0x9ad8f2, emissiveIntensity: .35 })); pane.rotation.y = Math.PI / 2; pane.position.set(x + .01, y, z); pane.scale.y = 1.25; ring.scale.y = 1.25;
    roomG.add(ring, pane);
    const ow = new THREE.Mesh(new THREE.CircleGeometry(.17, 18), M(0x2b3550)); ow.rotation.y = -Math.PI / 2; ow.position.set(-R - .06, y, z); ow.scale.y = 1.25; roomG.add(ow); }
  // Gepäckfächer links und eine Lichtleiste
  roomG.add(at(box(.6, .42, L - .2, 0xeef1f6, 0), -hw + .45, 2.35, 0), at(box(.04, .38, L - .2, 0xd0d6e2, 0), -hw + .76, 2.35, 0));
  const strip = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, L - .3), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffe7a8, emissiveIntensity: .9 })); strip.position.set(-hw + .8, 2.1, 0); roomG.add(strip);
  // Trennwand vorne mit Bildschirm (Tafel), Exit-Schild und Cockpit-Tür
  const bulk = new THREE.Mesh(new THREE.CircleGeometry(R + .02, 32, a0 - .02, a1 - a0 + .04), mat(0xe2e6ee)); bulk.position.set(0, cy, -RH - .01); roomG.add(bulk);
  const lid = new THREE.Mesh(new THREE.CircleGeometry(R + .02, 32, Math.PI * 1.9, Math.PI * .65), mat(0xe2e6ee)); lid.position.set(0, cy, -RH - .02); roomG.add(lid);
  const ex = new THREE.Mesh(new THREE.BoxGeometry(.45, .14, .03), new THREE.MeshStandardMaterial({ color: 0x4ad07a, emissive: 0x2ab060, emissiveIntensity: .8 })); ex.position.set(1.45, 2.35, -RH + .03); roomG.add(ex);
  roomG.add(at(box(.7, 1.7, .04, 0xd0d6e2, 0), 1.45, .87, -RH + .02), at(box(.06, .06, .05, 0x8a93a6, 0), 1.2, .9, -RH + .05));
  // Nase mit Cockpit-Fenstern
  const nose = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(body)); nose.rotation.x = -Math.PI / 2; nose.scale.set(1, 1.5, 1); nose.position.set(0, cy, -RH - .15); roomG.add(nose);
  [-.75, -.25, .25, .75].forEach((x, k) => { const w = box(.42, .26, .05, 0x2b3550, 0); w.position.set(x, cy + 1.45, -RH - 2.55 + Math.abs(x) * .45); w.rotation.x = -.85; w.rotation.y = -x * .55; roomG.add(w); });
  roomG.add(at(ball(.12, 0x9aa7b5, 0, 0, 0, 1), 0, cy - .3, -RH - R * 1.5 + .05));
  // Flügel mit Triebwerken
  [-1, 1].forEach(sg => { const wing = box(3.6, .1, 1.5, 0xe9ecf3, 0); wing.position.set(sg * (R + 1.6), -.2, .5); wing.rotation.y = sg * .32; roomG.add(wing);
    const tip = box(.08, .5, .5, stripe, 0); tip.position.set(sg * (R + 3.3), .05, 1.15); roomG.add(tip);
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(.33, .28, 1.1, 16), mat(0xd6dbe5)); eng.rotation.x = Math.PI / 2; eng.position.set(sg * (R + 1.2), -.55, -.15); roomG.add(eng);
    const fan = new THREE.Mesh(new THREE.CircleGeometry(.27, 16), M(0x3a3f55)); fan.position.set(sg * (R + 1.2), -.55, -.71); fan.rotation.y = Math.PI; roomG.add(fan); });
  // Leitwerk hinten
  const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(1.8, 0); fs.lineTo(1.9, 1.6); fs.lineTo(1.35, 1.6); fs.closePath();
  const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: .1, bevelEnabled: false }), mat(stripe)); fin.rotation.y = -Math.PI / 2; fin.position.set(-.35, cy + R - .15, RH - 1.6); roomG.add(fin);
  roomG.add(at(box(2.2, .08, .7, 0xe9ecf3, 0), -.9, cy + R - .05, RH - .1));
  // kleine Wolken unter dem Flugzeug
  [[-3.5, -1.4, 2], [3.8, -1.7, -1.5], [1, -2, 3.5]].forEach(([x, y, z]) => { const c = new THREE.Group(); [[0, 0, 0, .7], [.6, .1, 0, .5], [-.6, .05, .1, .55]].forEach(([a, b, d, r]) => c.add(ball(r, 0xffffff, a, b, d, 1))); c.position.set(x, y, z); roomG.add(c); });
  // Bildschirm
  const th = "plane", cv = document.createElement("canvas"); cv.width = 768; cv.height = 320; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(new THREE.BoxGeometry(2, .85, .05), new THREE.MeshStandardMaterial({ map: tex, roughness: .9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .6 })); b.position.set(-.3, 1.75, -RH + .04);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(2.12, .97, .04), M(0x3a3f55)); fr.position.set(-.3, 1.75, -RH + .02); roomG.add(fr, b);
  roomG.userData.board = { cv, tex, th }; drawBoard(boardLines);
  const lamp = new THREE.PointLight(0xffe9c8, .9, 7); lamp.position.set(0, 2, 0); roomG.add(lamp); roomG.userData.lamp = lamp;
  const items = r.items || [], rot = r.rot || {};
  items.forEach((id, i) => { if (!id || !MODELS[id]) return; const m = MODELS[id](); m.position.set(i % RS - RH + .5, .03, Math.floor(i / RS) - RH + .5); m.rotation.y = (rot[i] || 0) * Math.PI / 2;
    m.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); roomItemsG.add(m); });
  return true;
}
function buildRoom(r, o) {
  roomG.clear(); roomItemsG.clear(); roomG.add(roomItemsG);
  const isPlane = o.board && o.theme === "plane"; if (isPlane) buildPlane(r, o);
  const garden = !!o.garden, fl = FLOORS[garden ? "grass" : r.floor] || FLOORS.wood;
  if (!isPlane) {
  // Boden als Diorama-Sockel
  const base = new THREE.Mesh(new THREE.BoxGeometry(RS + .3, .5, RS + .3), M(garden ? 0x9a7a5a : 0xe9e0f0)); base.position.y = -.25; base.receiveShadow = true; roomG.add(base);
  for (let i = 0; i < RS * RS; i++) { const x = i % RS, z = Math.floor(i / RS); const t = new THREE.Mesh(new THREE.BoxGeometry(.995, .04, .995), M((x + z) % 2 ? fl[0] : fl[1])); t.position.set(x - RH + .5, .02, z - RH + .5); t.receiveShadow = true; roomG.add(t); }
  if (!garden) {
    const wc = WALLS[r.wall] || WALLS.cream, wm = M(wc), H = 2.1;
    const back = new THREE.Mesh(new THREE.BoxGeometry(RS + .3, H, .15), wm); back.position.set(0, H / 2, -RH - .075); back.receiveShadow = true;
    const left = new THREE.Mesh(new THREE.BoxGeometry(.15, H, RS + .3), wm); left.position.set(-RH - .075, H / 2, 0); left.receiveShadow = true;
    roomG.add(back, left);
    const sk = M(new THREE.Color(wc).multiplyScalar(.85).getHex());
    roomG.add(at(box(RS + .3, .08, .17, sk.color.getHex(), 0), 0, .04, -RH - .07), at(box(.17, .08, RS + .3, sk.color.getHex(), 0), -RH - .07, .04, 0));
    // Fenster mit Himmel
    const win = (x, z, ry) => { const g = grp(box(1, .9, .06, 0xffffff, 0), at(new THREE.Mesh(new THREE.BoxGeometry(.86, .76, .07), M(C.win)), 0, 0, 0), at(box(.04, .76, .08, 0xffffff, 0), 0, -.38, 0), at(box(.86, .04, .08, 0xffffff, 0), 0, 0, 0)); g.children[1].material.userData = {}; g.position.set(x, 1.2, z); g.rotation.y = ry; return g; };
    if (o.board) { const th = o.theme || "class", cv = document.createElement("canvas"); cv.width = 768; cv.height = 320; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const plane = th === "plane", bw = plane ? 2.4 : th === "magic" ? 2.8 : 3.4, bh = plane ? 1 : 1.42, by = plane ? 1.45 : 1.2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .05), new THREE.MeshStandardMaterial({ map: tex, roughness: .9, emissive: plane ? 0xffffff : 0, emissiveMap: plane ? tex : null, emissiveIntensity: plane ? .6 : 0 })); b.position.set(0, by, -RH + .03);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(bw + .15, bh + .15, .04), M(plane ? 0x3a3f55 : th === "cafe" ? 0x2b2b38 : th === "magic" ? 0xc9a84a : 0x8a6a4a)); fr.position.set(0, by, -RH + .01); roomG.add(fr, b);
      if (!plane) roomG.add(at(box(bw, .05, .12, 0x8a6a4a, 0), 0, by - .72, -RH + .07), at(box(.12, .03, .03, 0xffffff, 0), -.8, by - .68, -RH + .08), at(box(.1, .03, .03, 0xf6a6c1, 0), -.6, by - .68, -RH + .08));
      roomG.userData.board = { cv, tex, th }; drawBoard(boardLines);
      if (plane) { // runde Fenster, Gepäckfächer, Notausgang-Schild
        for (let k = 0; k < 5; k++) { const z = -2.2 + k * 1.1; const ring = new THREE.Mesh(new THREE.TorusGeometry(.24, .06, 8, 18), M(0xd8dde8)); ring.rotation.y = Math.PI / 2; ring.position.set(-RH + .01, 1.1, z);
          const pane = new THREE.Mesh(new THREE.CircleGeometry(.22, 18), M(C.win)); pane.rotation.y = Math.PI / 2; pane.position.set(-RH + .02, 1.1, z); roomG.add(ring, pane); }
        roomG.add(at(box(.5, .3, RS - .2, 0xe2e6ee, 0), -RH + .25, 1.75, 0), at(box(.52, .02, RS - .2, 0xc8cdd8, 0), -RH + .25, 1.6, 0));
        const ex = new THREE.Mesh(new THREE.BoxGeometry(.5, .16, .03), new THREE.MeshStandardMaterial({ color: 0x4ad07a, emissive: 0x2ab060, emissiveIntensity: .8 })); ex.position.set(2.1, 1.95, -RH + .03); roomG.add(ex);
        const door = at(box(.8, 1.6, .04, 0xd8dde8, 0), 2.1, .8, -RH + .02); roomG.add(door); }
      else if (th === "xmas") { roomG.add(win(-RH, .8, Math.PI / 2), win(-RH, -1.6, Math.PI / 2));
        for (let k = 0; k < 26; k++) { const c = [C.red, C.yellow, C.mint, C.blue][k % 4], l = new THREE.Mesh(new THREE.IcosahedronGeometry(.04, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .8 })); l.userData.glow = 1;
          if (k < 13) l.position.set(-RH + .4 + k * .45, 1.98 - Math.abs(Math.sin(k * .9)) * .08, -RH + .05); else l.position.set(-RH + .05, 1.98 - Math.abs(Math.sin(k * .9)) * .08, -RH + .4 + (k - 13) * .45); roomG.add(l); }
        const wr = new THREE.Mesh(new THREE.TorusGeometry(.22, .08, 8, 16), M(0x2f8a4a)); wr.rotation.y = Math.PI / 2; wr.position.set(-RH + .05, 1.25, 2.3); roomG.add(wr, at(ball(.06, C.red, 0, 0, 0), -RH + .1, 1.03, 2.3));
        [[-2.4, 1.5], [2.4, 1.5]].forEach(([x, y]) => { const st = new THREE.Mesh(new THREE.OctahedronGeometry(.12), new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc94a, emissiveIntensity: .7 })); st.position.set(x, y, -RH + .05); st.userData.glow = 1; roomG.add(st); }); }
      else if (th === "library") { roomG.add(win(-RH, 0, Math.PI / 2)); }
      else if (th === "magic") { // Spitzbogenfenster, Banner, Fackeln, schwebende Kerzen, Sternenfunkeln
        [-1.6, .9].forEach(z => { const g = grp(box(.08, 1.3, .7, 0x5a546a, 0), at(new THREE.Mesh(new THREE.BoxGeometry(.09, 1.15, .56), new THREE.MeshStandardMaterial({ color: 0x3a4a8a, emissive: 0x2a3a7a, emissiveIntensity: .5 })), 0, 0, 0));
          const arch = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .08, 14, 1, false, 0, Math.PI), M(0x5a546a)); arch.rotation.set(0, 0, Math.PI / 2); arch.rotation.order = "ZXY"; arch.position.y = .65; g.add(arch);
          g.add(at(box(.1, 1.15, .03, 0x5a546a, 0), 0, 0, 0), at(box(.1, .03, .56, 0x5a546a, 0), 0, .1, 0)); g.position.set(-RH + .02, 1.15, z); roomG.add(g); });
        [[-2.1, 0x7a4ab0], [-.9, 0x2f9a8a], [.9, 0xd96a8a], [2.1, 0xd9a83a]].forEach(([x, c], k) => { const ban = new THREE.Group(); ban.add(rbox(.5, .85, .03, c, 0, 0), at(roof(.25, .22, c, 0, 3), 0, -.53, 0), rbox(.56, .04, .05, 0xd9c27a, 0, .44));
          ban.children[1].rotation.set(Math.PI, 0, 0); ban.children[1].scale.z = .1; const sym = new THREE.Mesh(new THREE.CircleGeometry(.1, k + 3), M(0xf4e6b0)); sym.position.set(0, .05, .02); ban.add(sym);
          if (Math.abs(x) > 1.5) { ban.position.set(x, 1.65, -RH + .05); roomG.add(ban); } else { ban.position.set(-RH + .05, 1.65, x * 1.5 + .2); ban.rotation.y = Math.PI / 2; roomG.add(ban); } });
        [[-RH + .08, 2.4], [-RH + .08, -.3]].forEach(([x, z]) => { const tc = grp(rbox(.06, .3, .06, 0x4a3020, 0, 0)); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshStandardMaterial({ color: 0xffb84a, emissive: 0xff8a2a, emissiveIntensity: 1.2 })); f.position.y = .2; f.userData.glow = 1; f.userData.flame = 1; tc.add(f); tc.position.set(x, 1.6, z); roomG.add(tc); });
        for (let k = 0; k < 22; k++) { const c = new THREE.Group(), x = (rnd(k * 3.1) - .5) * 5, z = (rnd(k * 7.7) - .5) * 5, y = 2.1 + rnd(k * 1.3) * .5;
          c.add(at(cyl(.025, .025, .16, 0xf4ecd8, 6, 0), 0, 0, 0)); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.025, 0), new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc94a, emissiveIntensity: 1.4 })); f.position.y = .11; c.add(f);
          c.position.set(x, y, z); c.userData.float = { y, ph: rnd(k) * 6 }; roomG.add(c); }
        const sp = new THREE.BufferGeometry(), pts = []; for (let k = 0; k < 80; k++) pts.push((rnd(k * 2.3) - .5) * 6, 2.7 + rnd(k * 5.1) * .5, (rnd(k * 9.7) - .5) * 6);
        sp.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); const stars = new THREE.Points(sp, new THREE.PointsMaterial({ color: 0xfff4c8, size: .06, transparent: true, opacity: .9 })); stars.userData.twinkle = 1; roomG.add(stars); }
      else roomG.add(win(-RH, .8, Math.PI / 2), win(-RH, -1.6, Math.PI / 2)); }
    else roomG.add(win(1, -RH, 0), win(-RH, .8, Math.PI / 2));
    // Bild an der Wand
    if (!o.board) { const pic = grp(box(.6, .45, .04, 0xc99a6a, 0), at(box(.5, .35, .05, 0x9fd8c0, 0), 0, 0, 0), at(roof(.15, .18, C.leaf, 0, 3), -.08, -.06, .03)); pic.position.set(-1.2, 1.3, -RH + .02); roomG.add(pic); }
    const lamp = new THREE.PointLight(0xffd9a0, .8, 7); lamp.position.set(0, 1.9, 0); roomG.add(lamp); roomG.userData.lamp = lamp;
  } else {
    // Gartenzaun
    for (let k = 0; k < RS; k++) [[k - RH + .5, -RH], [-RH, k - RH + .5]].forEach(([x, z], j) => { const f = MODELS.fence(); f.position.set(x, 0, z); f.rotation.y = j ? Math.PI / 2 : 0; roomG.add(f); });
  }
  const items = r.items || [], rot = r.rot || {};
  items.forEach((id, i) => { if (!id || !MODELS[id]) return; const m = MODELS[id](); m.position.set(i % RS - RH + .5, .04, Math.floor(i / RS) - RH + .5); m.rotation.y = (rot[i] || 0) * Math.PI / 2;
    m.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); roomItemsG.add(m); });
  }
  roomG.userData.walkers = [];
  if (o.clients) { // Klienten setzen sich auf Sitzmöbel, einer läuft herum
    const SPOTS = { f_waitchairs: [[-.32, .05], [0, .05], [.32, .05]], f_couch: [["lie"]], f_armchair: [[0, .05]], f_sofa: [[-.2, .05], [.2, .05]], f_beanbag: [[0, 0]], f_chair: [[0, 0]], f_dining: [[0, .42]], f_sandtray: [[0, .4, 1]], f_toybox: [[0, .35, 1]], f_reception: [[.1, .45, 1]], f_water: [[0, .35, 1]], bench: [[0, 0]], f_hammock: [["lie"]] };
    let n = 0; const slot0 = o.clients.seed || 0;
    items.forEach((id, i) => { (SPOTS[id] || []).forEach((sp, j) => {
      const must = j === 0 && (id === "f_couch" || id === "f_reception" || (id === "f_armchair" && items.includes("f_therachair") && !items.includes("f_couch")));
      if (!must && rnd(slot0 + i * 3.1 + j) > o.clients.fill) return; n++;
      const a = makeAvatar(randAvatar(slot0 + i * 7 + j)); a.scale.setScalar(RAV); const g = new THREE.Group(); g.add(a); if (sp[0] !== "lie" && !sp[2]) sitPose(a);
      g.position.set(i % RS - RH + .5, .04, Math.floor(i / RS) - RH + .5); g.rotation.y = (rot[i] || 0) * Math.PI / 2;
      if (sp[0] === "lie") { a.rotation.set(0, 0, Math.PI / 2); a.position.set(.32, .5, 0); }
      else { a.position.set(sp[0], sp[2] ? 0 : .1, sp[1] + (sp[2] ? .3 : .12)); a.rotation.y = sp[2] ? Math.PI : 0; }
      roomG.add(g); a.userData.ph = rnd(i + j) * 6; roomG.userData.walkers.push({ a, idle: true }); }); });
    if (o.clients.walk) { const a = makeAvatar(randAvatar(slot0 + 99)); a.scale.setScalar(RAV); a.position.set(RH - .6, .04, RH - .5); roomG.add(a);
      roomG.userData.walkers.push({ a, pts: [[RH - .6, RH - .5], [0, RH - 1.2], [-1, .5], [1.2, .2], [0, RH - 1.2]], k: 0 }); }
    roomG.userData.clientCount = n;
  }
  if (o.students) { o.students.forEach((st, k) => { let sp = o.seats[k]; if (sp === undefined) return; if (typeof sp === "number") sp = { i: sp, dz: .42, ry: Math.PI };
      const a = makeAvatar(st.avatar || {}); a.scale.setScalar(RAV); sitPose(a); a.position.set(sp.i % RS - RH + .5 + (sp.dx || 0), .04 + (sp.y || 0), Math.floor(sp.i / RS) - RH + .5 + (sp.dz || 0)); a.rotation.y = sp.ry ?? Math.PI; roomG.add(a);
      const lbl = nameTag(st.name, st.me); lbl.position.set(a.position.x, .95, a.position.z); roomG.add(lbl);
      if (st.say) { const b = bubble(st.say, 1.7); b.position.set(a.position.x, 1.35, a.position.z); roomG.add(b); } }); }
  else if (o.avatar) { const a = makeAvatar(o.avatar); a.scale.setScalar(RAV); a.position.set(RH - 1, .04, RH - .6); a.rotation.y = -.5;
    const tc = o.clients ? items.indexOf("f_therachair") : -1; if (tc < 0 && !o.clients) roomWander(a, r.items || [], 5); if (tc >= 0) { const g = new THREE.Group(); g.position.set(tc % RS - RH + .5, .04, Math.floor(tc / RS) - RH + .5); g.rotation.y = (rot[tc] || 0) * Math.PI / 2; a.position.set(0, .1, .12); a.rotation.y = 0; g.add(a); roomG.add(g); } else roomG.add(a); roomG.userData.av = a; }
  if (o.people) o.people.forEach((pp, q) => { const a = makeAvatar(pp.avatar || {}); a.scale.setScalar(RAV); if (pp.sit) sitPose(a); a.position.set(pp.x - RH + .5, .04 + (pp.y || 0), pp.z - RH + .5); a.rotation.y = pp.ry || 0; roomG.add(a);
    if (!pp.sit && !pp.stay) roomWander(a, r.items || [], q);
    if (pp.say) { const b = bubble(pp.say, 1.0); b.position.set(a.position.x, 1.75, a.position.z); roomG.add(b); } });
  if (o.pet && o.pet.type) { const p = makePet(o.pet); p.position.set(RH - 1.6, .04, RH - .4); p.rotation.y = -.3; roomG.add(p); roomG.userData.pet = p; } else roomG.userData.pet = null;
}
let boardLines = ["", ""];
function drawBoard(lines) {
  boardLines = lines; const B = roomG.userData.board; if (!B) return; const x = B.cv.getContext("2d");
  const th = B.th || "class", bg = { plane: "#16213e", cafe: "#24242e", xmas: "#2f4a3a", library: "#2f4a40", magic: "#2a2440" }[th] || "#2f5a48";
  x.fillStyle = bg; x.fillRect(0, 0, 768, 320); if (th !== "plane") { x.fillStyle = "rgba(255,255,255,.05)"; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * 768, Math.random() * 320, 60, 2); }
  if (th === "xmas") { x.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(Math.random() * 768, Math.random() * 320, 2 + Math.random() * 3, 0, 7); x.fill(); } }
  if (th === "magic") { x.fillStyle = "rgba(255,236,170,.8)"; for (let i = 0; i < 40; i++) { const r = Math.random() * 2.5 + .5; x.fillRect(Math.random() * 768, Math.random() * 320, r, r); } x.strokeStyle = "#c9a84a"; x.lineWidth = 2; x.strokeRect(12, 12, 744, 296); }
  if (th === "cafe") { x.strokeStyle = "#f4f1e6"; x.lineWidth = 3; x.strokeRect(14, 14, 740, 292); }
  x.textAlign = "center"; x.fillStyle = th === "plane" ? "#bfe3ff" : th === "magic" ? "#f4e6b0" : "#f4f1e6"; x.font = "600 30px Nunito, sans-serif"; x.fillText(lines[0] || "", 384, 62);
  x.font = "700 140px Nunito, sans-serif"; x.fillText(lines[1] || "", 384, 205); x.font = "600 28px Nunito, sans-serif"; x.fillStyle = "#ffe9a8"; x.fillText(lines[2] || "", 384, 280);
  B.tex.needsUpdate = true;
}
function nameTag(text, mine) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const x = cv.getContext("2d"); x.font = "700 30px Nunito, sans-serif"; const w = Math.min(250, x.measureText(text).width + 30);
  x.fillStyle = mine ? "#7c6cf0" : "rgba(255,255,255,.92)"; x.beginPath(); x.roundRect((256 - w) / 2, 8, w, 46, 23); x.fill(); x.fillStyle = mine ? "#fff" : "#3b3f78"; x.textAlign = "center"; x.fillText(text, 128, 42);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(.8, .2, 1); return sp;
}
function showRoom(r, o = {}) {
  const el = document.querySelector(o.mount); if (!el) return;
  roomOpts = o;
  if (mountEl !== el) { mountEl = el; el.prepend(renderer.domElement); isMini = false; controls.enabled = true; controls.autoRotate = false; resize(); }
  if (!inRoom || (o.theme === "plane") !== wasPlane) { inRoom = true; wasPlane = o.theme === "plane"; setWalk(false); if (o.theme === "plane") camera.position.set(7, 9.4, 14.2); else camera.position.set(7.5, 7, 8.5); controls.target.set(0, .6, o.theme === "plane" ? -.8 : 0); controls.update(); }
  root.visible = ghostG.visible = nbG.visible = bridgeG.visible = birdG.visible = false; roomG.visible = true;
  const k = JSON.stringify([r, o.garden, o.avatar, o.pet, o.students, o.board, o.clients, o.theme, o.shopKey]); if (k !== roomKey) { roomKey = k; buildRoom(r, o); }
}
function leaveRoom() { if (!inRoom) return; inRoom = false; roomG.visible = false; root.visible = true; roomKey = ""; resetView(false); applyEnv(); }
function animateRoom(t) {
  if (!inRoom) return; rain.visible = snow.visible = false; clouds.forEach(c => c.visible = false); seasonFx.visible = false;
  roomItemsG.traverse(o => { if (o.userData.glow && o.material && o.material.emissive) o.material.emissiveIntensity = .3 + env.dark * 1.2 + (o.userData.flame ? Math.sin(t * 15) * .3 : 0); });
  if (roomG.userData.lamp) roomG.userData.lamp.intensity = .4 + env.dark * 1.6;
  roomG.children.forEach(o => { if (o.userData.float) o.position.y = o.userData.float.y + Math.sin(t * 1.2 + o.userData.float.ph) * .06; else if (o.userData.twinkle) o.material.opacity = .6 + Math.sin(t * 2) * .3;
    else if (o.userData.flame !== undefined) { } });
  roomG.traverse(o => { if (o.userData.flame && o.material && o.material.emissive && !roomItemsG.children.includes(o)) o.material.emissiveIntensity = 1 + Math.sin(t * 13 + o.id) * .35; });
  roomItemsG.traverse(o => { if (o.userData.bubble !== undefined) o.position.y = .55 + ((t * .4 + o.userData.bubble * .33) % 1) * .3; if (o.userData.spin) o.rotation.y = t * .5; if (o.userData.spark) o.rotation.y = t * 2; });
  const p = roomG.userData.pet; if (p) p.userData.inner.position.y = Math.max(0, Math.sin(t * 3)) * .03;
  (roomG.userData.walkers || []).forEach(w => {
    if (w.idle) { if (w.a.userData.body) w.a.userData.body.position.y = .22 + Math.sin(t * 1.5 + w.a.userData.ph) * .01; return; }
    if (w.wait > 0) { w.wait -= 1 / 60; if (w.a.userData.body) w.a.userData.body.position.y = .22; return; }
    if (w.roam && w.k >= w.pts.length) { roomNextGoal(w); if (!w.pts.length) return; }
    const [tx, tz] = w.pts[w.k], dx = tx - w.a.position.x, dz = tz - w.a.position.z, d = Math.hypot(dx, dz);
    if (d < .04) { if (w.roam) { w.k++; if (w.k >= w.pts.length) { w.wait = 2.5 + Math.random() * 4; if (w.face != null) w.a.rotation.y = w.face; } return; } w.k = (w.k + 1) % w.pts.length; w.wait = 1 + Math.random() * 2; return; }
    const st = Math.min(d, w.roam ? .02 : .012); w.a.position.x += dx / d * st; w.a.position.z += dz / d * st; w.a.rotation.y = Math.atan2(dx, dz);
    if (w.a.userData.body) w.a.userData.body.position.y = .22 + Math.abs(Math.sin(t * 10)) * .04; });
}

const RAV = 1.4; // Figurengröße in Innenräumen
function roomFree(items) { const free = []; for (let i = 0; i < RS * RS; i++) if (!items[i]) free.push(i); return free; }
function roomPath(items, from, to) { const prev = new Map([[from, -1]]), q = [from];
  while (q.length) { const c = q.shift(); if (c === to) break; const cx = c % RS, cz = Math.floor(c / RS);
    for (const [dx, dz] of DIRS) { const nx = cx + dx, nz = cz + dz, n = nz * RS + nx; if (nx < 0 || nz < 0 || nx >= RS || nz >= RS || prev.has(n) || (items[n] && n !== to)) continue; prev.set(n, c); q.push(n); } }
  if (!prev.has(to)) return null; const out = []; for (let c = to; c !== -1; c = prev.get(c)) out.unshift(c); return out; }
const cellXZ = c => [c % RS - RH + .5, Math.floor(c / RS) - RH + .5];
function roomWander(a, items, seed) { const free = roomFree(items); if (free.length < 2) return;
  // Ziele: freie Felder direkt neben Möbeln, damit die Figur sinnvoll "zu etwas hin" geht
  const near = free.filter(c => DIRS.some(([dx, dz]) => { const x = c % RS + dx, z = Math.floor(c / RS) + dz; return x >= 0 && z >= 0 && x < RS && z < RS && items[z * RS + x]; }));
  const goals = near.length >= 2 ? near : free; const cur = () => { const x = Math.round(a.position.x + RH - .5), z = Math.round(a.position.z + RH - .5); return Math.max(0, Math.min(RS - 1, z)) * RS + Math.max(0, Math.min(RS - 1, x)); };
  roomG.userData.walkers.push({ a, pts: [], k: 0, wait: 1 + rnd(seed) * 3, items, goals, cur, seed, roam: true }); }
function roomNextGoal(w) { const from = w.cur(); for (let t = 0; t < 6; t++) { const g = w.goals[Math.floor(Math.random() * w.goals.length)]; if (g === from) continue; const p = roomPath(w.items, w.items[from] ? g : from, g);
    if (p && p.length > 1) { w.pts = p.slice(1).map(cellXZ); w.k = 0; const tg = cellXZ(g); w.face = (() => { const c = DIRS.find(([dx, dz]) => { const x = g % RS + dx, z = Math.floor(g / RS) + dz; return x >= 0 && z >= 0 && x < RS && z < RS && w.items[z * RS + x]; }); return c ? Math.atan2(c[0], c[1]) : null; })(); return; } } w.wait = 2; }
function roomPick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
  const hit = new THREE.Vector3(); if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -.04), hit)) return;
  const cx = Math.floor(hit.x + RH), cz = Math.floor(hit.z + RH); if (cx < 0 || cz < 0 || cx >= RS || cz >= RS) return;
  if (roomOpts.editable && window.roomClick) window.roomClick(cz * RS + cx);
}

// ---------- Gäste (andere Spieler, die gerade da sind) ----------
const guestG = new THREE.Group(); root.add(guestG);
const guests = {};
const giftG = new THREE.Group(); root.add(giftG); let giftKey = "";
function makeGiftBox(c) { const g = grp(box(.32, .26, .32, c), at(box(.34, .06, .34, c, 0), 0, .27, 0), at(box(.06, .28, .34, C.yellow, 0), 0, .15, 0), at(box(.34, .28, .06, C.yellow, 0), 0, .15, 0));
  [-1, 1].forEach(s => { const l = ball(.06, C.yellow, s * .06, .34, 0); l.scale.set(1.2, .7, .6); g.add(l); }); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
function setGifts(list) {
  const k = JSON.stringify(list || []); if (k === giftKey) return; giftKey = k; giftG.clear();
  (list || []).forEach((gf, n) => { const o = makeGiftBox([C.pink, C.blue, C.mint, C.purple, C.coral][n % 5]); o.scale.setScalar(.8); o.position.set(gf.x, TOP + yAt(gf.x, gf.z), gf.z); o.userData.gift = gf.id; giftG.add(o); });
}
function standPose(a) { const b = a && a.userData.body; if (b && b.userData.legs) { b.userData.sit = false; b.userData.legs.forEach(l => { l.rotation.x = 0; l.position.z = 0; }); } }
function playEmote(holder, k) {
  const a = holder.children.find(c => c !== rideG && c.userData.body); if (!a) return;
  holder.children.filter(c => c.userData.emo).forEach(c => holder.remove(c));
  const b = bubble(k === "wave" ? "Hallo!" : k === "sit" ? "Pause …" : "Juhu!", .6); b.position.y = .72; b.userData.emo = 1; holder.add(b);
  if (k === "sit") { sitPose(a); a.position.y = -.12; } else { a.userData.hop = performance.now(); }
  holder.userData.sitting = k === "sit";
  clearTimeout(holder.userData.emoT); holder.userData.emoT = setTimeout(() => { holder.remove(b); if (k === "sit") standUp(holder); }, k === "sit" ? 60000 : 5000);
}
function standUp(holder) {
  if (!holder || !holder.userData.sitting) return false;
  holder.userData.sitting = false; clearTimeout(holder.userData.emoT);
  holder.children.filter(c => c.userData.emo).forEach(c => holder.remove(c));
  holder.children.filter(c => c !== rideG && c.userData.body).forEach(a => { standPose(a); a.position.y = 0; });
  return true;
}
function emote(k) {
  if (!walkMode) return false;
  if (k === "sit" && walker.userData.sitting) { standUp(walker); setSitBtn(); return "stand"; }
  playEmote(walker, k); setSitBtn(); return k;
}
function setSitBtn() { const b = document.getElementById("wSit"); if (b) { b.classList.toggle("on", !!walker.userData.sitting); b.title = walker.userData.sitting ? "Aufstehen" : "Hinsetzen"; } }
function setGuests(list) {
  const seen = new Set();
  (list || []).forEach(gu => {
    seen.add(gu.id);
    let g = guests[gu.id];
    const k = JSON.stringify(gu.avatar || {});
    if (!g) { g = guests[gu.id] = new THREE.Group(); g.position.set(gu.x ?? 0, TOP, gu.z ?? HALF - .5); guestG.add(g); }
    if (g.userData.k !== k) { g.clear(); const a = makeAvatar(gu.avatar || {}); a.scale.setScalar(WS); g.add(a); g.userData.body = a.userData.body; g.userData.k = k; }
    g.userData.tx = gu.x ?? g.position.x; g.userData.tz = gu.z ?? g.position.z;
    if (gu.emo && gu.emo.at > (g.userData.emoAt || 0) && Date.now() - gu.emo.at < 8000) { g.userData.emoAt = gu.emo.at; if (gu.emo.k === "stand") standUp(g); else playEmote(g, gu.emo.k); }
  });
  Object.keys(guests).forEach(id => { if (!seen.has(id)) { guestG.remove(guests[id]); delete guests[id]; } });
}
function moveGuests(dt, t) {
  Object.values(guests).forEach(g => {
    g.position.y = TOP + yAt(g.position.x, g.position.z); hopAnim(g, t);
    const dx = g.userData.tx - g.position.x, dz = g.userData.tz - g.position.z, d = Math.hypot(dx, dz);
    if (d > .03) { const st = Math.min(d, dt * 1.6); g.position.x += dx / d * st; g.position.z += dz / d * st; g.rotation.y = Math.atan2(dx, dz);
      if (g.userData.body) g.userData.body.position.y = .22 + Math.abs(Math.sin(t * 12)) * .05; }
  });
}
function hopAnim(holder) { const a = holder.children.find(c => c.userData && c.userData.hop); if (!a) return; const e = (performance.now() - a.userData.hop) / 1000;
  if (e > 1.2) { a.position.y = 0; delete a.userData.hop; } else { a.position.y = Math.abs(Math.sin(e * Math.PI * 2.5)) * .12; a.rotation.y = Math.sin(e * 12) * .3; } }
function walkerPos() { return { x: +walker.position.x.toFixed(2), z: +walker.position.z.toFixed(2), walking: walkMode }; }

function nearby() {
  if (inRoom || !mountEl) return { water: 0, crowd: 0 };
  const P = walkMode ? walker.position : controls.target; let dw = 99, dc = 99;
  const SH = ["cafe", "bakery", "market", "pizza", "icecream", "teahouse", "foodtruck", "music", "cinema", "post", "books", "library", "toys", "flowershop"];
  waterCells.forEach(i => { const [x, z] = cell(i); dw = Math.min(dw, Math.hypot(x - P.x, z - P.z)); });
  curCity.forEach((id, i) => { if (SH.includes(id)) { const [x, z] = cen(i, id); dc = Math.min(dc, Math.hypot(x - P.x, z - P.z)); } });
  const near = walkMode ? 1 : .55;
  return { water: Math.max(0, 1 - dw / (walkMode ? 2.2 : 4)) * near, crowd: Math.max(0, 1 - dc / (walkMode ? 1.8 : 4)) * near };
}
function freeSpot() { const occ = covered(curCity); for (let n = 0; n < 60; n++) { const i = Math.floor(Math.random() * SIZE * SIZE); if (!occ.has(i) && !waterCells.has(i)) { const [x, z] = cell(i); return { x: +x.toFixed(2), z: +z.toFixed(2) }; } } return { x: 0, z: HALF - .6 }; }
window.World = { _ghostXY: () => { const m = buildG.children[0]; if (!m) return null; const v = m.getWorldPosition(new THREE.Vector3()).project(camera), el = renderer.domElement; return [(v.x + 1) / 2 * el.clientWidth, (1 - v.y) / 2 * el.clientHeight]; }, viewShift: f => { const el = renderer.domElement, W0 = el.clientWidth || 1, H0 = el.clientHeight || 1; if (f > 0) camera.setViewOffset(W0, H0, W0 * f / 2, 0, W0, H0); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }, ghost, _cam: (a, b) => { camera.position.set(...a); controls.target.set(...b); controls.update(); }, riverDebug: () => ({ cells: rivCells.length, fx: rivFx.length, dist: rivCells.map(c => rivDist[c]) }), stargaze: () => showConstellation(), puddles: () => puddleG.children.map(p => [p.position.x, p.position.z]), resName: (isl, i) => resName(isl, i), resAvatarThumb: (isl, i) => avatarThumb(randAvatar(resSeed(isl, i))), isOpen: id => isOpen(id), randAvatar: k => randAvatar(k), fest: () => festToday(), visitor: () => todaysVisitor(), emote, setGifts, freeSpot, nearby, show, petThumb, showRoom, leaveRoom, drawBoard, setWalk, thumb, avatarThumb, setGuests, walkerPos, walkToIsland, isWalking: () => walkMode, env: () => ({ ...env }) };
if (window.render) window.render();
