import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const BLUE = 0x2a35a8, WHITE = 0xffffff;
const root = document.querySelector('.sj-root');
const stage = document.getElementById('stage');
const MOBILE = matchMedia('(max-width: 700px)').matches;
const W = () => stage.clientWidth, H = () => stage.clientHeight;
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(WHITE);
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 200);
let zoomSize = 15;
const target = new THREE.Vector3(-4, 0, 3);
camera.position.set(1, 0.82, 1).multiplyScalar(60).add(target);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.target.copy(target);
controls.maxPolarAngle = Math.PI * 0.47; controls.minPolarAngle = 0.4;
controls.enablePan = false; controls.minZoom = 0.6; controls.maxZoom = 3;
/* manual camera override: touch/drag takes over, auto-follow resumes when idle */
let camHold = false, camIdleAt = 0;
controls.addEventListener('start', () => { camHold = true; });
controls.addEventListener('end', () => { camIdleAt = performance.now() + 4000; });

const lineMats = [];
function lineMat(width) { const m = new LineMaterial({color: BLUE, linewidth: width}); lineMats.push(m); return m; }
const edgeMat = lineMat(1.6), cableMat = lineMat(3), packetMat = lineMat(2.4);

/* ---------- static world: baked fills + edges ---------- */
const GRP = {};
['home', 'isp', 'core1', 'core2', 'dc', 'dns', 'sky'].forEach(k => GRP[k] = {f: [], e: []});
let curGrp = 'home';
const OFFV = new THREE.Vector3();
function add(geo0, thr = 30) {
  const geo = geo0.clone(); geo.translate(OFFV.x, OFFV.y, OFFV.z);
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); GRP[curGrp].f.push(g);
  GRP[curGrp].e.push(...new THREE.EdgesGeometry(geo, thr).attributes.position.array);
}
const SITE = {home: new THREE.Vector3(-12, 0, 6), isp: new THREE.Vector3(-5, 0, 3), core1: new THREE.Vector3(2, 0, 0), core2: new THREE.Vector3(10, 0, -6), dc: new THREE.Vector3(18, 0, -12), dns: new THREE.Vector3(-2, 0, 17)};
const box = (w, h, d, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); add(g); };
const cyl = (r, h, x, y, z, seg = 24, rt = r) => { const g = new THREE.CylinderGeometry(rt, r, h, seg); g.translate(x, y + h / 2, z); add(g, 40); };
const prism = (w, h, d, x, y, z) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}); g.translate(x, y, z - d / 2); add(g); };
const tree = (x, z, s = 1) => { cyl(0.12 * s, 1.1 * s, x, 0, z, 8); const g = new THREE.DodecahedronGeometry(0.75 * s); g.translate(x, 1.6 * s, z); add(g, 1); };
function cloud(x, y, z, s = 1) {
  [[0, 0, 0.9], [0.9, 0.2, 0.7], [-0.9, 0.1, 0.65], [0.35, 0.55, 0.65]].forEach(([a, b, r]) => { const g = new THREE.IcosahedronGeometry(r * s, 1); g.scale(1, 0.75, 0.75); g.translate(x + a * s, y + b * s, z); add(g, 12); });
}
const slab = (w, d, x, z, h = 0.2) => box(w, h, d, x, -h, z);
// window grid on the +x and +z faces of a block
function windows(bx, by, bz, w, h, d, cols, rows, ww = 0.45, wh = 0.6) {
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const px = -w / 2 + (c + 0.5) * w / cols, py = by + (r + 0.5) * h / rows;
    box(ww, wh, 0.06, bx + px, py - wh / 2, bz + d / 2 + 0.03);
  }
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const pz = -d / 2 + (c + 0.5) * d / cols, py = by + (r + 0.5) * h / rows;
    box(0.06, wh, ww, bx + w / 2 + 0.03, py - wh / 2, bz + pz);
  }
}
function antenna(x, y, z, h = 1.6) { cyl(0.05, h, x, y, z, 6); box(0.7, 0.04, 0.04, x, y + h * 0.85, z); box(0.5, 0.04, 0.04, x, y + h * 0.65, z); }
function dish(x, y, z) { cyl(0.05, 0.5, x, y, z, 6); const g = new THREE.SphereGeometry(0.45, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2.4); g.translate(x, y + 0.7, z); add(g, 50); }

// positions of the six stops
const P = {
  laptop: new THREE.Vector3(-13.5, 0, 6.5), router: new THREE.Vector3(-9, 0, 6.5),
  isp: new THREE.Vector3(-2, 0, 5), core1: new THREE.Vector3(5, 0, 1.5),
  core2: new THREE.Vector3(10.5, 0, -4.5), server: new THREE.Vector3(17, 0, -9.5)
};

// --- home ---
OFFV.copy(SITE.home);
slab(11, 9, -11.5, 4.5);
const HZ = -1.2;
box(6, 3.2, 4.2, -11, 0, 2.2 + HZ); prism(6.3, 1.8, 4.5, -11, 3.2, 2.2 + HZ);
box(0.5, 1.4, 0.06, -9.2, 0, 4.33 + HZ); // door
windows(-11, 0.9, 2.2 + HZ, 6, 2, 4.2, 3, 1, 0.8, 0.9);
cyl(0.1, 1.4, -12.5, 5.0, 2.2 + HZ, 6);
antenna(-9.6, 4.2, 1.2 + HZ, 1.4);
// desk + laptop
box(2.6, 0.12, 1.5, P.laptop.x, 0.8, P.laptop.z); [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]].forEach(([a, b]) => box(0.1, 0.8, 0.1, P.laptop.x + a, 0, P.laptop.z + b));
box(1.5, 0.08, 1.0, P.laptop.x, 0.92, P.laptop.z + 0.1);
{ const g = new THREE.BoxGeometry(1.5, 0.95, 0.06); g.rotateX(-0.3); g.translate(P.laptop.x, 1.45, P.laptop.z - 0.38); add(g); }
// router on small table
box(1.5, 0.1, 1.2, P.router.x, 0.7, P.router.z); [[-0.6, -0.45], [0.6, -0.45], [-0.6, 0.45], [0.6, 0.45]].forEach(([a, b]) => box(0.08, 0.7, 0.08, P.router.x + a, 0, P.router.z + b));
box(1.1, 0.22, 0.75, P.router.x, 0.8, P.router.z);
[-0.35, 0.35].forEach(a => { cyl(0.035, 0.9, P.router.x + a, 1.02, P.router.z - 0.28, 6); });
for (let i = 0; i < 4; i++) box(0.07, 0.04, 0.03, P.router.x - 0.3 + i * 0.2, 0.86, P.router.z + 0.39);
tree(-16.5, 2, 1.1); tree(-15.5, 8.5, 0.9); tree(-6.8, 1.2, 1);

// --- ISP exchange ---
curGrp = 'isp';
OFFV.copy(SITE.isp);
slab(8, 7, -2, 4.5);
box(5, 4.2, 4.2, -2, 0, 3.6);
box(5.3, 0.25, 4.5, -2, 4.2, 3.6);
windows(-2, 0.9, 3.6, 5, 3, 4.2, 4, 2, 0.55, 0.7);
box(1.0, 0.5, 1.0, -3.3, 4.45, 3.2); box(1.0, 0.5, 1.0, -1.2, 4.45, 3.2); cyl(0.4, 0.15, -3.3, 4.95, 3.2, 20); cyl(0.4, 0.15, -1.2, 4.95, 3.2, 20);
antenna(-0.2, 4.45, 4.6, 2.4); dish(-3.8, 4.45, 4.7);
box(1.2, 1.8, 0.08, -2, 0, 5.74);
tree(1.6, 7, 0.9); tree(-5.4, 7.5, 0.8);

// --- core routers (carrier-grade rack cabinets in small huts) ---
function coreSite(c, rot = 0) {
  slab(6, 5.5, c.x, c.z);
  box(4.4, 2.6, 3.4, c.x, 0, c.z - 0.4); box(4.7, 0.2, 3.7, c.x, 2.6, c.z - 0.4);
  windows(c.x, 0.7, c.z - 0.4, 4.4, 1.6, 3.4, 4, 1, 0.5, 0.7);
  // visible rack cabinets out front
  for (let i = 0; i < 3; i++) {
    const x = c.x - 1.3 + i * 1.3;
    box(1.0, 2.4, 0.9, x, 0, c.z + 1.8);
    for (let s = 0; s < 6; s++) box(0.8, 0.07, 0.04, x, 0.25 + s * 0.35, c.z + 2.27);
  }
  antenna(c.x + 1.6, 2.8, c.z - 1.4, 2); dish(c.x - 1.5, 2.8, c.z - 1.2);
}
curGrp = 'core1'; OFFV.copy(SITE.core1); coreSite(P.core1); tree(P.core1.x - 3.8, P.core1.z + 2.5, 1); tree(P.core1.x + 3.6, P.core1.z - 2, 0.9);
curGrp = 'core2'; OFFV.copy(SITE.core2); coreSite(P.core2); tree(P.core2.x + 3.6, P.core2.z + 2.5, 1.1);

// --- data centre ---
curGrp = 'dc';
OFFV.copy(SITE.dc);
{
  const c = new THREE.Vector3(19.5, 0, -12);
  slab(15, 11, c.x, c.z);
  box(12, 4.2, 6, c.x, 0, c.z - 1); box(12.3, 0.25, 6.3, c.x, 4.2, c.z - 1);
  for (let i = 0; i < 9; i++) box(0.14, 2.2, 0.06, c.x - 5 + i * 1.25, 1.2, c.z + 2.03);          // louvre slats front
  for (let i = 0; i < 9; i++) box(0.06, 2.2, 0.14, c.x + 6.03, 1.2, c.z - 3.5 + i * 0.7);
  box(1.6, 2.3, 0.08, c.x, 0, c.z + 2.06);
  for (let i = 0; i < 3; i++) { box(2.2, 1.0, 1.6, c.x - 3.5 + i * 3.5, 4.45, c.z - 1); cyl(0.6, 0.1, c.x - 3.5 + i * 3.5, 5.45, c.z - 1, 20); }
  [[-5.8, 3.5], [-5.8, 2], [-5.8, 0.5]].forEach(([a, b]) => cyl(0.55, 2.2, c.x + a - 0.8, 0, c.z + b - 5, 18));
  // fence posts
  for (let i = 0; i < 12; i++) cyl(0.05, 1.2, c.x - 7 + i * 1.27, 0, c.z + 4.9, 5);
  // server racks out front = the destination
  for (let i = 0; i < 3; i++) {
    const x = P.server.x - 1.2 + i * 1.2;
    box(1.0, 2.5, 1.0, x, 0, P.server.z + 0.2);
    for (let s = 0; s < 8; s++) box(0.8, 0.08, 0.04, x, 0.2 + s * 0.28, P.server.z + 0.72);
  }
  tree(c.x + 8, c.z + 4, 1.1);
}
curGrp = 'dns'; OFFV.copy(SITE.dns); coreSite(new THREE.Vector3(0, 0, 0)); tree(-3.8, 2.5, 1); tree(3.6, 2.4, 0.9);
OFFV.set(0, 0, 0);
curGrp = 'sky';
cloud(-12, 13, -8, 1.5); cloud(6, 15, -16, 1.8); cloud(-22, 14, 12, 1.2); cloud(26, 14, 6, 1.4); cloud(30, 15, -26, 1.6); cloud(-2, 16, 14, 1.1);
// move the design positions to world positions
P.laptop.add(SITE.home); P.router.add(SITE.home); P.isp.add(SITE.isp); P.core1.add(SITE.core1); P.core2.add(SITE.core2); P.server.add(SITE.dc); P.dns = new THREE.Vector3().add(SITE.dns);
const DC = new THREE.Vector3(19.5, 0, -12).add(SITE.dc);

const G = {};
for (const k in GRP) {
  if (!GRP[k].f.length) continue;
  const g = new THREE.Group();
  const fm = new THREE.Mesh(mergeGeometries(GRP[k].f), new THREE.MeshBasicMaterial({color: WHITE, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true}));
  const eg = new LineSegmentsGeometry(); eg.setPositions(GRP[k].e);
  const em = lineMat(1.6); em.transparent = true;
  g.add(fm, new LineSegments2(eg, em)); g.userData.mats = [fm.material, em];
  scene.add(g); G[k] = g;
}

// cables on the ground
const route = ['laptop', 'router', 'isp', 'core1', 'core2', 'server'];
const wp = route.map(k => P[k].clone());
const cableOffset = {laptop: [0, 0], router: [0, 0.9], isp: [0, 1.6], core1: [0, 2.6], core2: [0, 2.6], server: [0, 1.3]};
const cablePts = [
  [P.laptop.x + 0.8, 0.95, P.laptop.z + 0.8], [P.laptop.x + 2, 0.06, P.laptop.z + 1.6], [P.router.x - 1.4, 0.06, P.router.z + 1.6], [P.router.x, 0.7, P.router.z + 0.4],
];
function cable(pts, grp) {
  const seg = []; for (let i = 0; i < pts.length - 1; i++) seg.push(...pts[i], ...pts[i + 1]);
  const g = new LineSegmentsGeometry(); g.setPositions(seg);
  const m = lineMat(3); m.transparent = true;
  const l = new LineSegments2(g, m);
  if (grp && G[grp]) { G[grp].add(l); G[grp].userData.mats.push(m); } else scene.add(l);
}
cable(cablePts, 'home');
const run = (a, b, mid, grp) => { const p = [[a.x, 0.06, a.z], ...mid.map(([x, z]) => [x, 0.06, z]), [b.x, 0.06, b.z]]; cable(p, grp); return p; };
const ispOut = new THREE.Vector3(P.isp.x + 1.5, 0, P.isp.z + 2.3);
run(new THREE.Vector3(P.router.x + 1, 0, P.router.z + 1), ispOut, [[P.router.x + 3, P.router.z + 1.4], [P.router.x + 3, ispOut.z]], 'isp');
const c1in = new THREE.Vector3(P.core1.x - 1.3, 0, P.core1.z + 2.4);
run(ispOut, c1in, [[ispOut.x + 2, ispOut.z], [ispOut.x + 2, c1in.z]], 'core1');
const c1out = new THREE.Vector3(P.core1.x + 1.3, 0, P.core1.z + 2.4);
const c2in = new THREE.Vector3(P.core2.x - 1.3, 0, P.core2.z + 2.4);
run(c1out, c2in, [[c1out.x + 1.5, c1out.z], [c1out.x + 1.5, c2in.z - 0.5], [c2in.x, c2in.z - 0.5]].slice(0, 2).concat([[c1out.x + 1.5, c2in.z]]), 'core2');
const c2out = new THREE.Vector3(P.core2.x + 1.3, 0, P.core2.z + 2.4);
run(c2out, new THREE.Vector3(P.server.x, 0, P.server.z + 1.2), [[c2out.x + 2, c2out.z], [c2out.x + 2, P.server.z + 1.2]], 'dc');

const dnsIn = new THREE.Vector3(P.dns.x - 1.3, 0, P.dns.z + 2.4);
run(ispOut, dnsIn, [[ispOut.x, dnsIn.z]], 'dns');
/* ---------- visited tracking (buildings are always fully visible; this only gates labels/highlights) ---------- */
const SITE_OF = {laptop: 'home', router: 'home', isp: 'isp', core1: 'core1', core2: 'core2', server: 'dc', dns: 'dns'};
const revState = {home: 2, sky: 2}; // 0 not visited yet, 2 visited
for (const k in G) if (!(k in revState)) revState[k] = 0;
function revealSite(s) { revState[s] = 2; }

/* ---------- packet ---------- */
const packet = new THREE.Group(); scene.add(packet);
const layerDefs = [['payload', 1.9, 0.34], ['tcp', 1.9, 0.26], ['ip', 1.9, 0.26], ['eth', 1.9, 0.26]];
const layers = {}; let yy = 0;
layerDefs.forEach(([k, w, h]) => {
  const g = new THREE.BoxGeometry(w, h, 1.3); g.translate(0, yy + h / 2, 0); yy += h + 0.03;
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: WHITE, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}));
  const lg = new LineSegmentsGeometry(); lg.fromEdgesGeometry(new THREE.EdgesGeometry(g)); const l = new LineSegments2(lg, packetMat);
  const gr = new THREE.Group(); gr.add(m, l); gr.userData.h = h; gr.userData.y = yy - h / 2; packet.add(gr); layers[k] = gr;
});
{ const g = new LineSegmentsGeometry(); g.setPositions([0, -2.6, 0, 0, -0.05, 0]); packet.add(new LineSegments2(g, lineMat(1.2))); } // stalk to ground
const HOVER = 3.6;
const NODE = {
  laptop: new THREE.Vector3(P.laptop.x, 0, P.laptop.z + 0.1), router: new THREE.Vector3(P.router.x, 0, P.router.z),
  isp: new THREE.Vector3(P.isp.x, 0, P.isp.z + 1.2), core1: new THREE.Vector3(P.core1.x, 0, P.core1.z + 1.8),
  core2: new THREE.Vector3(P.core2.x, 0, P.core2.z + 1.8), server: new THREE.Vector3(P.server.x, 0, P.server.z + 0.6),
  dns: new THREE.Vector3(P.dns.x, 0, P.dns.z + 1.8)
};
const OUT = ['laptop', 'router', 'isp', 'core1', 'core2', 'server'], BACK = [...OUT].reverse();
const ROUNDTRIP = [...OUT, ...BACK.slice(1)];
const HR = (...rows) => rows;
