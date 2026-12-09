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
  rocket: () => { const g = grp(cyl(.18, .2, .7, C.white, 10, .45), roof(.18, .3, C.red, .95, 10), ball(.07, C.sky, 0, .55, .18)); [0, 1, 2].forEach(k => { const f = box(.04, .2, .18, C.red, .15); const a = k / 3 * Math.PI * 2; f.position.set(Math.cos(a) * .18, .15, Math.sin(a) * .18); f.rotation.y = -a; g.add(f); }); return g; },
};

// ---------- Spazier-Figur ----------
const walker = new THREE.Group();
{
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .14, 4, 10), M(C.coral)); body.position.y = .22;
  const head = ball(.13, 0xffe0c4, 0, .5, 0, 1);
  const hat = roof(.14, .14, C.yellow, .66, 10);
  const eyeL = ball(.022, 0x333344, -.05, .52, .115), eyeR = ball(.022, 0x333344, .05, .52, .115);
  walker.add(body, head, hat, eyeL, eyeR); walker.traverse(o => o.castShadow = true);
  walker.userData.body = body;
}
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
  ghostG.visible = !isMini; if (!isMini) buildGhosts(list, act);
  gridG.visible = !!(o.editable && o.highlight) && !walkMode;
  gridG.children.forEach(t => { t.material.opacity = t.userData.i === o.moveFrom ? .55 : .14; });
}

function setWalk(on) {
  walkMode = on; walker.visible = on; walking = false;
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
  if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP - root.position.y), hit)) return;
  const lx = hit.x, lz = hit.z;
  if (walkMode) {
    const lim = HALF - .15; walkTarget.set(Math.max(-lim, Math.min(lim, lx)), TOP, Math.max(-lim, Math.min(lim, lz))); walking = true; return;
  }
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
  scene.traverse(o => { if (o.userData.spin) o.rotation.z += dt * .4; });
  if (walkMode && walking) {
    const d = walkTarget.clone().sub(walker.position); d.y = 0; const dist = d.length();
    if (dist < .03) walking = false;
    else {
      const step = Math.min(dist, dt * 1.6); d.normalize();
      walker.position.addScaledVector(d, step);
      walker.rotation.y = Math.atan2(d.x, d.z);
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
  const m = MODELS[id](); s.add(m);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(2.1, 1.9, 2.6); cam.lookAt(0, .32, 0);
  tR.render(s, cam);
  return thumbs[id] = tR.domElement.toDataURL();
}

window.World = { show, setWalk, thumb };
if (window.render) window.render();
