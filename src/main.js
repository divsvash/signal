import {inject} from '@vercel/analytics';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Initialize Vercel Analytics
inject();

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
/* ---------- stages ---------- */
const stages = [
  {g: 'Before the request', t: 'You press Enter', b: 'You typed "hi this is how a packet travels" in a chat app and pressed Send. The app lives at example.com, but the network only understands IP addresses. First the app checks its own caches and the hosts file. Nothing found, so it must ask DNS.', path: ['laptop'], show: ['payload'], hdr: HR(['App', 'example.com → ?']), chg: [0], bub: 1},
  {g: 'Before the request', t: 'ARP: find the router', b: 'To send anything off the home network, the laptop needs the router\'s MAC address. It shouts to the whole LAN: who has 192.168.1.1? The router answers with its MAC. The laptop keeps it in its ARP cache.', path: ['laptop', 'router', 'laptop'], show: ['payload', 'eth'], hdr: HR(['Ethernet', 'laptop MAC → ff:ff:ff:ff:ff:ff'], ['ARP', 'who has 192.168.1.1?']), chg: [1], time: 7},
  {g: 'Before the request', t: 'DNS query', b: 'The laptop sends a small UDP packet to its DNS resolver at the ISP, asking for the A record of example.com. UDP is used because one question and one answer is all it needs. The home router applies NAT on the way out.', path: ['laptop', 'router', 'isp', 'dns'], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'laptop MAC → router MAC'], ['IP', '192.168.1.8 → 203.0.113.53'], ['UDP', '49211 → 53'], ['DNS', 'A? example.com']), chg: [3], time: 8},
  {g: 'Before the request', t: 'DNS answer', b: 'The resolver checked its cache, or asked the root, .com and example.com name servers, and found the IP. The answer travels back, the router undoes the NAT, and the browser now has the address to connect to.', path: ['dns', 'isp', 'router', 'laptop'], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'router MAC → laptop MAC'], ['IP', '203.0.113.53 → 192.168.1.8'], ['UDP', '53 → 49211'], ['DNS', 'example.com A 93.184.216.34  TTL 3600']), chg: [3], time: 8},
  {g: 'Before the request', t: 'TCP handshake', b: 'Before sending data, TCP sets up a connection with three tiny packets: SYN (can we talk?), SYN-ACK (yes, here is my starting number), ACK (got it). It costs one round trip to the server and back.', path: ROUNDTRIP, show: ['tcp', 'ip', 'eth'], hdr: HR(['IP', '192.168.1.8 → 93.184.216.34'], ['TCP', 'SYN → SYN-ACK → ACK  (port 443)'], ['Ethernet', 'changes at every hop']), chg: [1], time: 11},
  {g: 'Before the request', t: 'TLS handshake', b: 'HTTPS adds TLS on top of TCP. The browser and server agree on encryption, the server proves who it is with a certificate, and both derive a shared secret key. After this, everything is encrypted.', path: ROUNDTRIP, show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['TLS', 'ClientHello → ServerHello + certificate → keys → Finished'], ['TCP', '51724 ↔ 443'], ['IP', '192.168.1.8 ↔ 93.184.216.34']), chg: [0], time: 11},
  {g: 'The request', t: 'Your message becomes bytes', b: 'Computers only move numbers. Each character of your text becomes one byte in ASCII/UTF-8: h is 68, i is 69, a space is 20. The message is 31 bytes. This is the payload. Everything added after this is wrapping so the network knows where it goes. (TLS encrypts these bytes before sending; shown plain here so you can read them.)', path: ['laptop'], show: ['payload'], hdr: HR(['Text', 'hi this is how a packet travels'], ['Bytes', '68 69 20 74 68 69 73 20 …  (31 B)']), chg: [1], time: 7, hex: true},
  {g: 'The request', t: 'Transport header (TCP)', b: 'TCP adds ports and a sequence number. The port picks the application on the server (443 is HTTPS). The sequence number lets the server put pieces back in order. Large data is split into segments that fit the MTU.', path: ['laptop'], show: ['payload', 'tcp'], hdr: HR(['TCP', 'src 51724 → dst 443'], ['Payload', 'hi this is how a packet travels']), chg: [0], time: 5},
  {g: 'The request', t: 'Network header (IP)', b: 'IP adds the source and destination IP addresses. These are the end to end addresses. They name your device and the server, and routers read them to choose a path.', path: ['laptop'], show: ['payload', 'tcp', 'ip'], hdr: HR(['IP', '192.168.1.8 → 93.184.216.34'], ['TCP', '51724 → 443'], ['Payload', 'hi this is how a packet travels']), chg: [0], time: 5},
  {g: 'The request', t: 'Link header (Ethernet)', b: 'The link layer adds MAC addresses. A MAC only names the next device on the same link, so it is your router, not the far-away server. Now the packet is a frame.', path: ['laptop'], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'laptop MAC → router MAC'], ['IP', '192.168.1.8 → 93.184.216.34'], ['TCP', '51724 → 443'], ['Payload', 'hi this is how a packet travels']), chg: [0], time: 5},
  {g: 'The request', t: 'Home router: NAT', b: 'The router strips the Ethernet header and reads the IP header. NAT swaps your private source IP for the home public IP and remembers the swap so replies can come back. A new Ethernet header addressed to the ISP goes on.', path: ['laptop', 'router'], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'router MAC → ISP MAC'], ['IP', '203.0.113.7 → 93.184.216.34'], ['TCP', '40911 → 443'], ['Payload', 'hi this is how a packet travels']), chg: [0, 1, 2]},
  {g: 'The request', t: 'ISP exchange', b: 'The ISP router looks only at the destination IP, picks the next hop from its routing table and rewrites the Ethernet header. It also lowers the TTL by one so a looping packet eventually dies.', path: ['router', 'isp'], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'ISP MAC → core1 MAC'], ['IP', '203.0.113.7 → 93.184.216.34  TTL 63'], ['TCP', '40911 → 443'], ['Payload', 'hi this is how a packet travels']), chg: [0, 1]},
  {g: 'The request', t: 'Backbone routers', b: 'Across the internet core, the pattern repeats at every router. IP addresses stay the same. The MAC addresses change at every hop, and TTL drops by one each time.', path: ['isp', 'core1', 'core2'], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'core1 MAC → core2 MAC'], ['IP', '203.0.113.7 → 93.184.216.34  TTL 61'], ['TCP', '40911 → 443'], ['Payload', 'hi this is how a packet travels']), chg: [0, 1], time: 8},
  {g: 'The request', t: 'Data centre: delivered', b: 'The last router hands the frame to the server. The server removes Ethernet, then IP, then TCP, then decrypts TLS, and passes the message to the chat app listening on port 443.', path: ['core2', 'server'], show: ['payload'], hdr: HR(['Payload', 'message → chat app']), chg: [0], hex: true},
  {g: 'The reply', t: 'Server builds the reply', b: 'The chat app stores the message and creates the response: a small HTTP 200 OK. The reply goes down the same layers in the opposite roles: TLS encrypts it, TCP splits it into segments and numbers them, IP swaps source and destination, Ethernet addresses the next hop.', path: ['server'], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'server MAC → core2 MAC'], ['IP', '93.184.216.34 → 203.0.113.7'], ['TCP', '443 → 40911  seq / ack'], ['Payload', 'HTTP 200 OK']), chg: [0, 1, 2], time: 6},
  {g: 'The reply', t: 'The way back', b: 'The reply crosses the same routers in reverse. Each hop reads the destination IP and rewrites the MAC. At your home router, NAT looks up port 40911 in its table, finds your laptop and swaps the public IP back to 192.168.1.8.', path: [...BACK], show: ['payload', 'tcp', 'ip', 'eth'], hdr: HR(['Ethernet', 'router MAC → laptop MAC'], ['IP', '93.184.216.34 → 192.168.1.8  (after NAT)'], ['TCP', '443 → 51724'], ['Payload', 'HTTP 200 OK']), chg: [0, 1, 2], time: 12},
  {g: 'The reply', t: 'Marked as delivered', b: 'The laptop strips Ethernet, IP and TCP, reassembles the segments in order, decrypts TLS and gives the answer to the chat app. The app shows a tick: your message arrived.', path: ['laptop'], show: ['payload'], hdr: HR(['Payload', 'message shown as delivered']), chg: [0], time: 6, bub: 2}
];
stages.forEach(s => { s.pts = s.path.map(n => NODE[n]); s.len = [0]; for (let i = 1; i < s.pts.length; i++) s.len.push(s.len[i - 1] + s.pts[i].distanceTo(s.pts[i - 1])); });

/* ---------- ui ---------- */
const stepsEl = document.getElementById('steps');
stages.forEach((s, i) => { if (!i || stages[i - 1].g !== s.g) { const h = document.createElement('div'); h.className = 'sg'; h.textContent = s.g; stepsEl.appendChild(h); } const b = document.createElement('button'); b.innerHTML = `<b>${i + 1}</b>${s.t}`; b.onclick = () => go(i, true); stepsEl.appendChild(b); });
const labelsEl = document.getElementById('labels');
const labelDefs = [['Laptop', P.laptop, 5.2, 'laptop'], ['Home router', P.router, 4.6, 'router'], ['ISP exchange', P.isp, 7.2, 'isp'], ['Backbone router', P.core1, 4.6, 'core1'], ['Backbone router', P.core2, 4.6, 'core2'], ['Data centre', DC, 8.2], ['Web server', P.server, 4.6, 'server'], ['DNS resolver', P.dns, 4.6, 'dns']];
const labelEls = labelDefs.map(([t, p, h]) => { const e = document.createElement('div'); e.className = 'lbl'; e.textContent = t; labelsEl.appendChild(e); return {e, p, h}; });

let cur = 0, prog = 0, playing = true, camT = 0, cardT = []; const STAGE_TIME = 6.5;
const mid = (a, b) => a.clone().lerp(b, 0.5);
const fHome = mid(P.laptop, P.router), fServer = mid(P.server, DC);
const focus = stages.map(st => { const bb = new THREE.Box3().setFromPoints(st.pts); const c = bb.getCenter(new THREE.Vector3()); c.y = 0; return c; });
const zooms = stages.map(st => { const bb = new THREE.Box3().setFromPoints(st.pts); const sz = bb.getSize(new THREE.Vector3()); return Math.max(8, 0.62 * Math.hypot(sz.x, sz.z) * 0.9 + 6); });
let tgtGoal = focus[0].clone(), zoomGoal = zooms[0];
const MZOOM = 10.5;
const $ = id => document.getElementById(id);
function render(i) {
  const s = stages[i];
  $('cnum').textContent = `STEP ${i + 1} OF ${stages.length}`; $('ctitle').textContent = s.t; $('cbody').textContent = s.b;
  $('chdr').innerHTML = s.hdr.map((h, k) => `<div class="${(s.chg || []).includes(k) ? 'chg' : ''}">${h[0]}<span>${h[1]}</span></div>`).join('');
  const cw = $('card').querySelector('.cbwrap'); if (cw) cw.remove(); if (s.bub) $('cbody').insertAdjacentHTML('afterend', `<div class="cbwrap">${BUB(s.bub > 1)}</div>`);
  cardT.forEach(clearTimeout); cardT = [];
  const hexEl = $('chdr').querySelector('.hexl'); if (hexEl) hexEl.remove(); if (s.hex) { $('chdr').insertAdjacentHTML('beforeend', `<div class="hexl">${MSG_BYTES.map((v, i) => `<span><u>${MSG[i] === ' ' ? '␣' : MSG[i]}</u>${v.toString(16).padStart(2, '0')}</span>`).join('')}</div>`); $('chdr').querySelectorAll('.hexl span').forEach((el, i) => cardT.push(setTimeout(() => el.classList.add('on'), 500 + i * 160))); }
  [...stepsEl.querySelectorAll('button')].forEach((b, k) => b.classList.toggle('on', k === i));
  layerDefs.forEach(([k]) => { layers[k].visible = s.show.includes(k); });
  let y = 0; layerDefs.forEach(([k]) => { if (layers[k].visible) { layers[k].position.y = y - (layers[k].userData.y - layers[k].userData.h / 2) + y * 0; } });
  // restack visible layers from bottom
  y = 0; layerDefs.forEach(([k, , h]) => { const l = layers[k]; if (!l.visible) return; l.position.y = y - (l.userData.y - h / 2); y += h + 0.03; });
  s.path.forEach(n => revealSite(SITE_OF[n]));
  tgtGoal.copy(focus[i]); zoomGoal = zooms[i];
  labelEls.forEach((l, k) => {
    const key = labelDefs[k][3]; const site = key ? SITE_OF[key] : 'dc';
    let vis = !!revState[site];
    const prio = key ? s.path.indexOf(key) : s.path.indexOf('server');
    if (vis && MOBILE) vis = prio >= 0; // phones: only the current step's sites get labels
    l.e.style.visibility = vis ? 'visible' : 'hidden';
    l.e.dataset.prio = prio;
  });
  pulse = 1;
}
let pulse = 0;
function go(i, manual) { cur = (i + stages.length) % stages.length; prog = 0; render(cur); if (manual) playing = false, $('play').textContent = 'Play'; }
$('prev').onclick = () => go(cur - 1, true); $('next').onclick = () => go(cur + 1, true);
$('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; };
addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(cur + 1, true); if (e.key === 'ArrowLeft') go(cur - 1, true); if (e.key === ' ') $('play').click(); });
function size() {
  const w = W(), h = H(); renderer.setSize(w, h); lineMats.forEach(m => m.resolution.set(w, h));
}
addEventListener('resize', size); new ResizeObserver(size).observe(root); size();
const clock = new THREE.Clock(); const tmp = new THREE.Vector3();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (playing) { prog += dt / (stages[cur].time || STAGE_TIME); if (prog >= 1) go(cur + 1); }
  $('fill').style.width = ((cur + Math.min(prog, 1)) / stages.length * 100) + '%';
  // packet: moves from previous stage position to this one in first 45% of the stage
  const st = stages[cur], L = st.len[st.len.length - 1];
  const mv = L > 0 ? Math.min(prog / (L > 20 ? 0.8 : 0.5), 1) : 1, ee = mv < 0.5 ? 2 * mv * mv : 1 - Math.pow(-2 * mv + 2, 2) / 2;
  let dist = L * ee, k0 = 0; while (k0 < st.pts.length - 2 && dist > st.len[k0 + 1]) k0++;
  if (st.pts.length > 1) { const seg = st.len[k0 + 1] - st.len[k0]; packet.position.copy(st.pts[k0]).lerp(st.pts[k0 + 1], seg ? (dist - st.len[k0]) / seg : 0); } else packet.position.copy(st.pts[0]);
  packet.position.y = HOVER + Math.sin(t * 2.2) * 0.12;
  if (MOBILE && zooms[cur] > MZOOM) { tgtGoal.set(packet.position.x, 0, packet.position.z); zoomGoal = MZOOM; } // wide steps on phones: zoom in and follow the packet
  pulse = Math.max(0, pulse - dt * 1.6); const sc = 1 + Math.sin(pulse * Math.PI) * 0.18; packet.scale.setScalar(sc * (MOBILE ? 1.9 : 1.35));
  packet.rotation.y = Math.sin(t * 0.7) * 0.15;
  // camera follow: auto only while the user is not steering; resumes after 4s idle
  if (camHold && performance.now() > camIdleAt) camHold = false;
  const k = 1 - Math.pow(0.0015, dt);
  if (!camHold) {
    tmp.copy(tgtGoal).sub(controls.target).multiplyScalar(k); controls.target.add(tmp); camera.position.add(tmp);
    zoomSize += (zoomGoal - zoomSize) * k;
  }
  const asp = W() / H(); const zs = zoomSize * Math.max(1, (MOBILE ? 1.3 : 1.5) / asp), yo = MOBILE ? zs * 0.2 : 0; camera.left = -zs * asp; camera.right = zs * asp; camera.top = zs + yo; camera.bottom = -zs + yo; camera.updateProjectionMatrix();
  controls.update();
  const cw = W(), ch = H(), sr = stage.getBoundingClientRect();
  labelEls.forEach(l => { tmp.copy(l.p); tmp.y = l.h; tmp.project(camera); const px = (tmp.x * 0.5 + 0.5) * cw, py = (-tmp.y * 0.5 + 0.5) * ch; l.e.style.left = (px + sr.left) + 'px'; l.e.style.top = (py + sr.top) + 'px'; l.e.classList.toggle('off', px < -50 || px > cw + 50 || py < 30 || py > ch - 4); });
  if (MOBILE) { // hide labels that collide; the current step's destination wins
    const kept = [];
    labelEls.filter(l => l.e.style.visibility === 'visible' && !l.e.classList.contains('off'))
      .sort((a, b) => (+b.e.dataset.prio || 0) - (+a.e.dataset.prio || 0))
      .forEach(l => { const r = l.e.getBoundingClientRect(); const hit = kept.some(q => !(r.right < q.left || r.left > q.right || r.bottom < q.top || r.top > q.bottom)); l.e.classList.toggle('off', hit); if (!hit) kept.push(r); });
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
/* ---------- inside views ---------- */


const MSG = 'hi this is how a packet travels';
const MSG_BYTES = [...new TextEncoder().encode(MSG)];
const BUB = read => `<div class="chatb${read ? ' read' : ''}"><span class="cb-t">${MSG}</span><span class="cb-m">19:36&nbsp;<i>✓✓</i></span></div>`;
function lyOf(b) {
  const n = b.n;
  if (b.ly) return b.ly;
  if (/^(NIC driver|NIC and driver)$/.test(n)) return 'dtci';
  if (/port|line card|NIC hardware|Ethernet|Egress|ARP and new|WAN|Wi-Fi/i.test(n)) return 'dtcie';
  if (/^TLS handshake|TLS and socket|^TLS$/.test(n)) return 'dt';
  if (/TCP|listen/i.test(n)) return 'dtc';
  if (/IP|Routing|NAT|Firewall|Forwarding|TTL|Fabric|ARP cache/i.test(n)) return 'dtci';
  return 'd';
}
const B = (n, d, out, table, o) => Object.assign({n, d, out, table}, o || {});
const laptopOut = [
  B('Chat app (application)', 'Takes your text and wraps it in an HTTPS request. DNS already told it that example.com is 93.184.216.34.', 'HTTPS request with your message', undefined, {bub: 1}),
  B('TLS and socket', 'Encrypts the request with the session key. A socket pairs your app with a local port (51724) and the server port (443).', 'encrypted payload'),
  B('TCP (OS kernel)', 'Splits data into segments that fit the MTU (about 1460 bytes each). Adds ports, a sequence number and a checksum. Keeps a copy until it is acknowledged.', 'TCP 51724 → 443, seq 1'),
  B('IP (OS kernel)', 'Adds source and destination IP. Checks the routing table: the server is not on my network, so send it to the default gateway.', 'IP 192.168.1.8 → 93.184.216.34', ['192.168.1.0/24   direct, wlan0', '0.0.0.0/0        via 192.168.1.1  ← used']),
  B('ARP cache', 'Needs the MAC address of the gateway 192.168.1.1. Reads it from the ARP cache, or asks the LAN: who has 192.168.1.1?', 'gateway MAC found', ['192.168.1.1  →  b8:27:eb:4c:91:0a']),
  B('NIC driver (Ethernet)', 'Wraps the packet in a frame: destination MAC (router), source MAC (laptop), then a CRC check value at the end.', 'Ethernet laptop MAC → router MAC'),
  B('NIC hardware (PHY)', 'Turns the frame bits into electrical signals on a cable, or radio waves on Wi-Fi (modulation, channel coding, antenna). This is where it leaves the laptop.', 'bits on the wire / air')];
const laptopPre = [
  B('App DNS cache', 'The app wants to reach example.com. It checks its own DNS cache first, then asks the OS.', 'miss', undefined, {ly: '', pl: 'name only'}),
  B('OS: hosts file and DNS cache', 'The OS reads /etc/hosts and its resolver cache. Nothing there for example.com.', 'miss, ask the resolver', ['/etc/hosts   127.0.0.1 localhost', 'resolver     203.0.113.53 (from DHCP)'], {ly: '', pl: 'name only'}),
  B('ARP request', 'To reach the resolver the laptop must go through the router. It broadcasts: who has 192.168.1.1? The router replies with its MAC.', 'router MAC cached', undefined, {ly: 'e', pl: 'ARP'}),
  B('DNS query (UDP 53)', 'Sends a tiny UDP packet to the resolver asking for the A record of example.com. Source port 49211 is random.', 'A? example.com', undefined, {ly: 'dtcie', pl: 'DNS query'}),
  B('DNS answer', 'The answer arrives: example.com is 93.184.216.34, valid for 3600 seconds. The OS and the app cache it.', '93.184.216.34', undefined, {ly: 'dtcie', pl: 'DNS answer'}),
  B('TCP handshake', 'SYN goes out with a random starting sequence number. SYN-ACK returns, then the laptop sends ACK. The connection is open.', 'ESTABLISHED', undefined, {ly: 'cie', pl: 'SYN / ACK'}),
  B('TLS handshake', 'ClientHello lists supported ciphers. The server sends its certificate. The app checks it against trusted authorities, then both derive the same session key.', 'encrypted session', undefined, {ly: 'dtcie', pl: 'TLS hello'})];
const laptopIn = [
  B('NIC hardware', 'Radio waves or electrical signals are turned back into bits.', 'bits received'),
  B('NIC driver', 'Checks the CRC. The destination MAC is mine, so keep it. Removes the Ethernet header.', 'frame accepted'),
  B('IP', 'Destination IP is 192.168.1.8, which is me. Verifies the header checksum and passes the rest up.', 'dst = me'),
  B('TCP', 'Matches the ports to the open socket (51724 ↔ 443). Puts segments in order by sequence number, sends ACKs back, and asks again for any that are missing.', 'bytes in order'),
  B('TLS', 'Decrypts the data with the session key and checks it was not changed.', 'plain HTTP response (200 OK)'),
  B('Chat app', 'Reads the status: 200 OK. Marks your message as delivered and shows the tick.', 'delivered ✓✓', undefined, {bub: 2})];
const routerOut = [
  B('LAN port', 'Receives the frame, checks the CRC, and removes the Ethernet header. The destination MAC was this router, so it accepts it.', 'frame accepted'),
  B('IP header check', 'Reads the destination IP. Lowers TTL from 64 to 63 and recomputes the header checksum.', 'TTL 64 → 63'),
  B('Routing table', 'Longest prefix match on 93.184.216.34. Nothing specific matches, so the default route to the ISP wins.', 'next hop: ISP gateway', ['192.168.1.0/24   LAN', '0.0.0.0/0        via ISP gateway  ← used']),
  B('NAT table', 'Replaces your private source IP and port with the home public IP and a free port, and remembers the swap for the reply.', 'IP src 203.0.113.7, TCP src 40911', ['192.168.1.8:51724  ↔  203.0.113.7:40911  tcp  → 93.184.216.34:443']),
  B('Firewall', 'Outbound connections are allowed. Replies come back in only if they match a NAT entry like the one above.', 'allowed'),
  B('ARP and new Ethernet header', 'Builds a fresh frame for the next link: router WAN MAC to the ISP gateway MAC.', 'Ethernet router MAC → ISP MAC'),
  B('WAN port', 'Sends the frame to the ISP over fiber or DSL.', 'bits to the ISP')];
const routerIn = [
  B('WAN port', 'Receives the reply frame from the ISP, checks the CRC and removes the Ethernet header.', 'frame accepted'),
  B('Firewall (state)', 'Unrequested traffic from outside is dropped. This packet belongs to a connection we started, so it is allowed.', 'allowed'),
  B('NAT table (reverse)', 'Looks up destination port 40911 and finds the laptop. Rewrites destination to 192.168.1.8:51724.', 'IP dst 192.168.1.8, TCP dst 51724', ['203.0.113.7:40911  →  192.168.1.8:51724']),
  B('Routing table', '192.168.1.8 is on the LAN, so it is delivered directly.', 'out via LAN', ['192.168.1.0/24   LAN  ← used']),
  B('ARP and new Ethernet header', 'Looks up the laptop MAC in the ARP table. Builds a frame: router MAC to laptop MAC. TTL goes down by one.', 'Ethernet router MAC → laptop MAC'),
  B('LAN port / Wi-Fi radio', 'Sends the frame to the laptop by cable or Wi-Fi.', 'to the laptop')];
const routerOther = [
  B('DHCP server', 'Gives each new device an IP address, gateway and DNS server for a lease time. Your laptop got 192.168.1.8 this way.', 'IP lease', ['192.168.1.8   lease 24h   laptop', '192.168.1.9   lease 24h   phone']),
  B('Wi-Fi access point', 'Radios, encryption (WPA2/3) and association with each device.', 'wireless LAN'),
  B('Switch', 'Learns which MAC lives on which port, and forwards frames only there.', 'MAC table', ['b8:27:eb:4c:91:0a  port 1', 'a4:83:e7:12:3c:5f  port 3']),
  B('Firewall and NAT', 'Blocks unsolicited inbound connections. Keeps the NAT table so many devices share one public IP.', 'one public IP')];
const ispF = [
  B('Ingress port', 'Receives the frame from your home link, checks the CRC and removes the Ethernet header.', 'frame accepted'),
  B('Forwarding table (FIB)', 'Looks up the destination IP with longest prefix match. The most specific route wins, learned from BGP and OSPF.', 'next hop: core1', ['0.0.0.0/0           via core1', '93.184.216.0/24     via core1  ← used', '203.0.113.0/24      customer link']),
  B('TTL and checksum', 'TTL 63 → 62 and the checksum is updated. A packet that reaches TTL 0 is dropped.', 'TTL 63 → 62'),
  B('Queue (QoS)', 'If the outgoing link is busy the packet waits in a queue. Voice and video can be given priority.', 'queued, then sent'),
  B('New Ethernet header', 'Writes a new link header for the next hop: this router MAC to core1 MAC.', 'Ethernet ISP MAC → core1 MAC'),
  B('Egress port', 'Sends the frame out over fiber towards the backbone.', 'light pulses in fiber')];
const ispR = [
  B('Ingress port', 'Receives the reply from core1, checks the CRC, removes the Ethernet header.', 'frame accepted'),
  B('Forwarding table (FIB)', 'Destination 203.0.113.7 is a customer address. The best match is the link to your home.', 'next hop: customer link', ['203.0.113.0/24      customer link  ← used', '0.0.0.0/0           via core1']),
  B('TTL, queue, new header', 'TTL goes down by one, the packet waits its turn in the queue, and a new Ethernet header addresses your home router.', 'Ethernet ISP MAC → router MAC'),
  B('Egress port', 'Sends it down the fiber or cable to your home.', 'to your home')];
const dnsT = [
  B('Receive the query', 'The UDP packet on port 53 reaches the resolver software.', 'A? example.com'),
  B('Cache lookup', 'If another customer asked recently, the answer is in cache and returns at once (the usual case).', 'hit: 93.184.216.34', ['example.com  A  93.184.216.34  TTL 3412 left']),
  B('If not cached: root server', 'Asks a root server who handles .com. It answers with the .com servers.', 'refer to .com'),
  B('.com TLD server', 'Asks where example.com lives. It answers with example.com\'s own name servers.', 'refer to ns of example.com'),
  B('Authoritative server', 'Asks example.com\'s name server, which knows the answer for sure.', 'A 93.184.216.34  TTL 3600'),
  B('Cache and reply', 'Stores the answer for its TTL and sends a UDP reply to your laptop.', 'answer sent')];
const core = (nm, out, m1, m2, tbl, tblR, back) => ({title: 'Inside a backbone router', sub: 'Line cards and a switching fabric move packets at hundreds of gigabits per second.', tabs: [
  {name: 'Request going out', blocks: [
    B('Ingress line card', 'Optical module converts light to bits. The frame is checked and the Ethernet header is removed.', 'frame accepted'),
    B('Forwarding table (FIB)', 'The routing table is huge (about a million internet prefixes, learned with BGP). Hardware finds the longest matching prefix in nanoseconds.', 'next hop: ' + out, tbl),
    B('Switching fabric', 'Moves the packet inside the router from the ingress line card to the egress line card.', 'to egress card'),
    B('TTL and new Ethernet header', 'TTL goes down by one. A new link header is written for the next hop.', 'Ethernet ' + m1 + ' → ' + m2),
    B('Egress line card', 'Bits become light again (for example 100G optics) and leave on the fiber.', 'light pulses in fiber')]},
  {name: 'Reply coming back', blocks: [
    B('Ingress line card', 'Receives the reply from the server side and strips its Ethernet header.', 'frame accepted'),
    B('Forwarding table (FIB)', 'Destination 203.0.113.7 belongs to the ISP\'s address block. The best match points back towards the ISP.', 'next hop: ' + back, tblR),
    B('Fabric, TTL, new header', 'Switched to the right line card, TTL down by one, new Ethernet header for the next hop.', 'rewritten'),
    B('Egress line card', 'Light on the fiber, towards the ISP.', 'to ' + back)]}]});
const INSIDE = {
  laptop: {title: 'Inside your laptop', sub: 'Everything the laptop does for one web request: before, during and after.', tabs: [{name: 'Before sending', blocks: laptopPre}, {name: 'Sending the request', blocks: laptopOut}, {name: 'Receiving the reply', blocks: laptopIn}]},
  router: {title: 'Inside your home router', sub: 'A small computer: it reads each packet, rewrites addresses and forwards it, both ways.', tabs: [{name: 'Request going out', blocks: routerOut}, {name: 'Reply coming back', blocks: routerIn}, {name: 'Other jobs', blocks: routerOther}]},
  isp: {title: 'Inside the ISP edge router', sub: 'A big router: no NAT, just fast forwarding to the right neighbour, in both directions.', tabs: [{name: 'Request going out', blocks: ispF}, {name: 'Reply coming back', blocks: ispR}]},
  dns: {title: 'Inside the DNS resolver', sub: 'DNS is the internet phone book. This server looks names up for all customers of the ISP.', tabs: [{name: 'Answering a lookup', blocks: dnsT}]},
  core1: core('core1', 'core2', 'core1 MAC', 'core2 MAC', ['93.184.0.0/16   AS15133   via core2  ← used', '0.0.0.0/0        via transit A'], ['203.0.113.0/24   AS64500   via ISP  ← used', '0.0.0.0/0        via transit A'], 'ISP'),
  core2: core('core2', 'data centre', 'core2 MAC', 'server MAC', ['93.184.216.0/24   directly connected  ← used', '93.184.0.0/16     via core3'], ['203.0.113.0/24   AS64500   via core1  ← used', '0.0.0.0/0        via transit B'], 'core1'),
  server: {title: 'Inside the web server', sub: 'The stack runs in reverse to receive, then forward again to send the reply.', tabs: [
    {name: 'Handshakes', blocks: [
      B('TCP listen queue', 'The server has a socket listening on port 443. A SYN arrives, the server answers SYN-ACK and keeps the half-open connection in a queue until the ACK arrives.', 'ESTABLISHED', ['LISTEN  0.0.0.0:443', 'SYN_RECV  203.0.113.7:40911']),
      B('TLS handshake', 'Sends its certificate (signed by a trusted authority) and takes part in the key exchange. Both sides now hold the same session key.', 'encrypted session')]},
    {name: 'Receiving the request', blocks: [
      B('NIC and driver', 'Receives the frame, checks the CRC, removes the Ethernet header.', 'frame accepted'),
      B('IP', 'Destination IP matches this server, so the packet goes up. Source IP is remembered for the reply.', 'dst 93.184.216.34 = me'),
      B('TCP', 'Port 443 maps to a listening socket. Segments are put in order by sequence number and acknowledged back to the sender.', 'socket :443', ['LISTEN  0.0.0.0:443', 'ESTAB   93.184.216.34:443 ↔ 203.0.113.7:40911']),
      B('TLS', 'Decrypts the request using the session key.', 'plain HTTP request (the message)'),
      B('Web server (nginx)', 'Parses the request line and hands the message to the right app.', 'request → chat app', undefined, {bub: 1}),
      B('Chat app and database', 'Stores the message and prepares a short response.', 'HTTP 200 OK')]},
    {name: 'Sending the reply', blocks: [
      B('Web server', 'Writes a short HTTP response: status line and headers.', 'HTTP/1.1 200 OK'),
      B('TLS', 'Encrypts the response with the session key.', 'encrypted payload'),
      B('TCP', 'Splits the data into segments, numbers them, and sends several at once. Waits for ACKs and resends what is lost.', 'TCP 443 → 40911'),
      B('IP', 'Swaps source and destination: 93.184.216.34 → 203.0.113.7. Checks its routing table for the next hop.', 'IP 93.184.216.34 → 203.0.113.7', ['0.0.0.0/0   via core2']),
      B('Ethernet and NIC', 'New frame to the next router (core2). Bits go out as light on the fiber.', 'Ethernet server MAC → core2 MAC')]}]}
};

const ov = document.createElement('div'); ov.id = 'inside'; ov.hidden = true;
ov.innerHTML = '<div class="in-box" role="dialog" aria-modal="true"><button type="button" class="in-x" aria-label="Close">Close</button><div class="in-eyebrow">INSIDE VIEW</div><h2 id="in-t"></h2><p id="in-s"></p><div class="in-tabs" id="in-tabs"></div><div class="in-grid"><div class="dev" id="in-dev"><div class="pkt" id="in-pkt"></div><div id="in-blks"></div></div><div id="in-info"><div id="in-step"></div><h3 id="in-name"></h3><p id="in-d"></p><div id="in-out"></div><div class="in-pk"><div class="in-pkh">The packet at this point</div><div id="in-layers"></div><div id="in-bytes"></div></div><button type="button" class="in-anat" id="in-anat">Show every field</button></div></div><div class="in-ctl"><button type="button" id="in-prev">←</button><button type="button" id="in-pl">Pause</button><button type="button" id="in-next">→</button></div></div>';
root.appendChild(ov);
let inKey = null, inTab = 0, inI = 0, inPlay = true, inTimer = 0, resumeMain = false;
const curBlocks = () => INSIDE[inKey].tabs[inTab].blocks;
const LYN = {d: 'Payload', t: 'TLS', c: 'TCP', i: 'IP', e: 'Ethernet'};
function inRender() {
  const bl = curBlocks(), b = bl[inI], ly = lyOf(b);
  $('in-step').textContent = `STEP ${inI + 1} OF ${bl.length}`; $('in-name').textContent = b.n; $('in-d').textContent = b.d;
  $('in-out').textContent = b.out;
  [...$('in-blks').children].forEach((el, k) => { el.classList.toggle('on', k === inI); el.classList.toggle('done', k < inI); });
  const act = $('in-blks').children[inI];
  if (act) { const pk = $('in-pkt'); pk.style.top = (act.offsetTop + act.offsetHeight / 2 - pk.offsetHeight / 2) + 'px'; }
  // packet layers drawn inside the moving packet and in the side panel
  const lay = ['d', 't', 'c', 'i', 'e'].filter(x => ly.includes(x));
  $('in-pkt').innerHTML = lay.map(x => `<i class="s-${x}"></i>`).reverse().join('') || '<i class="s-none"></i>';
  $('in-layers').innerHTML = lay.length ? [...lay].reverse().map(x => `<div class="lr s-${x}"><b>${LYN[x]}</b><span>${{d: (b.pl ? b.pl : MSG_BYTES.length + ' B'), t: 'encrypted', c: '20 B', i: '20 B', e: '14 B + 4 B'}[x]}</span></div>`).join('') : '<div class="lr s-none"><b>No packet yet</b><span>' + (b.pl === 'name only' ? 'just a name' : '') + '</span></div>';
  $('in-bytes').innerHTML = b.bub ? `<div class="cbwrap">${BUB(b.bub > 1)}</div>` : ly.includes('d') && !b.pl ? `<div class="mb">${MSG_BYTES.map((v, i) => `<span><u>${MSG[i] === ' ' ? '␣' : MSG[i]}</u>${v.toString(16).padStart(2, '0')}</span>`).join('')}</div>` : '';
}
function inTabs() {
  const v = INSIDE[inKey];
  $('in-tabs').innerHTML = v.tabs.map((t, k) => `<button type="button" data-t="${k}" class="${k === inTab ? 'on' : ''}">${t.name}</button>`).join('');
  [...$('in-tabs').children].forEach(btn => btn.onclick = () => { inTab = +btn.dataset.t; inI = 0; inTabs(); });
  $('in-blks').innerHTML = curBlocks().map((b, k) => `<div class="blk" data-k="${k}" tabindex="0"><div class="bh"><i>${k + 1}</i><b>${b.n}</b></div>${b.table ? `<div class="tb">${b.table.map(r => `<div class="${r.includes('←') ? 'used' : ''}">${r.replace('←', '◀')}</div>`).join('')}</div>` : ''}</div>`).join('');
  [...$('in-blks').children].forEach(el => { el.onclick = () => { inI = +el.dataset.k; inPlay = false; $('in-pl').textContent = 'Play'; inRender(); }; });
  requestAnimationFrame(inRender);
}
function openInside(key, tab = 0) {
  if (!INSIDE[key]) return; inKey = key; inTab = tab; inI = 0; inPlay = true; $('in-pl').textContent = 'Pause';
  if (ov.hidden) { resumeMain = playing; playing = false; $('play').textContent = 'Play'; }
  const v = INSIDE[key]; $('in-t').textContent = v.title; $('in-s').textContent = v.sub;
  ov.hidden = false; inTabs(); clearInterval(inTimer);
  inTimer = setInterval(() => { if (inPlay) { inI = (inI + 1) % curBlocks().length; inRender(); } }, 3400);
}
function closeInside() { ov.hidden = true; clearInterval(inTimer); if (resumeMain) { playing = true; $('play').textContent = 'Pause'; } }
ov.querySelector('.in-x').onclick = closeInside;
ov.addEventListener('click', e => { if (e.target === ov) closeInside(); });
$('in-prev').onclick = () => { const n = curBlocks().length; inI = (inI + n - 1) % n; inPlay = false; $('in-pl').textContent = 'Play'; inRender(); };
$('in-next').onclick = () => { const n = curBlocks().length; inI = (inI + 1) % n; inPlay = false; $('in-pl').textContent = 'Play'; inRender(); };
$('in-pl').onclick = () => { inPlay = !inPlay; $('in-pl').textContent = inPlay ? 'Pause' : 'Play'; };
addEventListener('keydown', e => { if (!ov.hidden && e.key === 'Escape') closeInside(); });
/* ---------- real packet bytes ---------- */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const LIP = `192.168.${rnd(0, 254)}.${rnd(2, 254)}`, GW = LIP.split('.').slice(0, 3).join('.') + '.1';
const SP = rnd(49152, 65000), NATP = rnd(20000, 60000), SEQ = rnd(1e8, 4e9), ACKN = rnd(1e8, 4e9), IPID = rnd(1000, 60000);
const PUB = '203.0.113.7', SRV = '93.184.216.34';
const ipB = s => s.split('.').map(Number), macB = s => s.split(':').map(x => parseInt(x, 16));
const u16 = n => [(n >> 8) & 255, n & 255], u32 = n => [Math.floor(n / 16777216) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
const hx = a => a.map(b => b.toString(16).padStart(2, '0')).join(' ');
function csum(bytes) { let s = 0; for (let i = 0; i < bytes.length; i += 2) s += (bytes[i] << 8) + (bytes[i + 1] || 0); while (s >> 16) s = (s & 0xffff) + (s >> 16); return (~s) & 0xffff; }
function crc32(bytes) { let c, crc = 0xffffffff; for (const b of bytes) { c = (crc ^ b) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
const MACS = {laptop: 'a4:83:e7:12:3c:5f', rlan: 'b8:27:eb:4c:91:0a', rwan: 'b8:27:eb:4c:91:0b', isp: '00:1b:21:aa:07:10', c1: '00:25:90:c1:04:22', c2: '00:25:90:c2:77:3e', srv: '3c:ec:ef:90:5d:81'};
const HOPS = [
  {name: 'At your laptop', dst: 'rlan', src: 'laptop', ip: LIP, port: SP, ttl: 64},
  {name: 'After home router', dst: 'isp', src: 'rwan', ip: PUB, port: NATP, ttl: 63},
  {name: 'After ISP', dst: 'c1', src: 'isp', ip: PUB, port: NATP, ttl: 62},
  {name: 'After core1', dst: 'c2', src: 'c1', ip: PUB, port: NATP, ttl: 61},
  {name: 'After core2', dst: 'srv', src: 'c2', ip: PUB, port: NATP, ttl: 60}];
function buildPacket(h) {
  const hop = HOPS[h], data = MSG_BYTES.slice();
  const tcp = [...u16(hop.port), ...u16(443), ...u32(SEQ), ...u32(ACKN), 0x50, 0x18, ...u16(64240), 0, 0, 0, 0];
  const tl = tcp.length + data.length;
  const pseudo = [...ipB(hop.ip), ...ipB(SRV), 0, 6, ...u16(tl)];
  const tc = csum([...pseudo, ...tcp, ...data]); tcp[16] = tc >> 8; tcp[17] = tc & 255;
  const ip = [0x45, 0, ...u16(20 + tl), ...u16(IPID), 0x40, 0, hop.ttl, 6, 0, 0, ...ipB(hop.ip), ...ipB(SRV)];
  const ic = csum(ip); ip[10] = ic >> 8; ip[11] = ic & 255;
  const eth = [...macB(MACS[hop.dst]), ...macB(MACS[hop.src]), 0x08, 0x00];
  const fcs = u32(crc32([...eth, ...ip, ...tcp, ...data]));
  const F = (k, v, off, len) => ({k, v, off, len});
  return {
    eth: {name: 'Ethernet header', note: 'Link layer: next device on this link', bytes: eth, fields: [F('Destination MAC', MACS[hop.dst], 0, 6), F('Source MAC', MACS[hop.src], 6, 6), F('EtherType', '0x0800 (IPv4)', 12, 2)]},
    ip: {name: 'IP header', note: 'Network layer: end to end addresses', bytes: ip, fields: [F('Version and header length', '4, 5 words (20 B)', 0, 1), F('DSCP / ECN', '0', 1, 1), F('Total length', String(20 + tl) + ' B', 2, 2), F('Identification', String(IPID), 4, 2), F('Flags and fragment offset', "Don't Fragment", 6, 2), F('TTL', String(hop.ttl), 8, 1), F('Protocol', '6 (TCP)', 9, 1), F('Header checksum', '0x' + ic.toString(16).padStart(4, '0'), 10, 2), F('Source IP', hop.ip, 12, 4), F('Destination IP', SRV, 16, 4)]},
    tcp: {name: 'TCP header', note: 'Transport layer: ports, order, reliability', bytes: tcp, fields: [F('Source port', String(hop.port), 0, 2), F('Destination port', '443 (HTTPS)', 2, 2), F('Sequence number', String(SEQ), 4, 4), F('Acknowledgment number', String(ACKN), 8, 4), F('Data offset', '5 words (20 B)', 12, 1), F('Flags', 'PSH, ACK', 13, 1), F('Window size', '64240', 14, 2), F('Checksum', '0x' + tc.toString(16).padStart(4, '0'), 16, 2), F('Urgent pointer', '0', 18, 2)]},
    data: {name: 'Payload (your message)', note: 'Application layer: the text as UTF-8 bytes', bytes: data, fields: [F('Text', '"' + MSG + '"', 0, data.length)]},
    fcs: {name: 'Frame check sequence', note: 'CRC32 over the whole frame, so the receiver detects corruption', bytes: fcs, fields: [F('CRC32', '0x' + fcs.map(b => b.toString(16).padStart(2, '0')).join(''), 0, 4)]}
  };
}
const anat = document.createElement('div'); anat.id = 'anat'; anat.hidden = true;
anat.innerHTML = '<div class="in-box" role="dialog" aria-modal="true"><button type="button" class="in-x" id="an-x">Close</button><div class="in-eyebrow">PACKET ANATOMY</div><h2>Your message, byte by byte</h2><p id="an-sub"></p><div class="in-tabs" id="an-steps"></div><div class="in-tabs" id="an-hops"></div><div id="an-hex"></div><div id="an-cards"></div><div class="in-ctl"><button type="button" id="an-prev">←</button><button type="button" id="an-pl">Pause</button><button type="button" id="an-next">→</button></div></div>';
root.appendChild(anat);
const AN_STEPS = ['1 Text', '2 Bytes', '3 Add TCP', '4 Add IP', '5 Add Ethernet'], AN_SUB = [
  'This is the text your app has. A computer cannot send letters, only numbers.',
  'Each character becomes one byte, using ASCII/UTF-8. 31 characters make 31 bytes. This is the payload.',
  'TCP puts the payload in a segment and adds a 20 byte header: ports, sequence and acknowledgment numbers, flags, window and a checksum.',
  'IP wraps the segment in a packet with a 20 byte header: source and destination IP, TTL, protocol and its own checksum.',
  'Ethernet wraps the packet in a frame: 14 byte header with MAC addresses, and a 4 byte CRC at the end. This is what leaves your device. Use the hop buttons to see which fields change on the way.'];
let anStep = 4, anHop = 0, anPlay = false, anTimer = 0, anPrevHop = -1, assignT = [];
function anRender(fresh) {
  const pk = buildPacket(anHop), prev = anHop > 0 ? buildPacket(anHop - 1) : null;
  $('an-sub').textContent = AN_SUB[anStep];
  $('an-steps').innerHTML = AN_STEPS.map((t, k) => `<button type="button" data-s="${k}" class="${k === anStep ? 'on' : ''}">${t}</button>`).join('');
  [...$('an-steps').children].forEach(b => b.onclick = () => { anStep = +b.dataset.s; anPlay = false; $('an-pl').textContent = 'Play'; anRender(true); });
  $('an-hops').style.display = anStep === 4 ? 'flex' : 'none';
  $('an-hops').innerHTML = HOPS.map((h, k) => `<button type="button" data-h="${k}" class="${k === anHop ? 'on' : ''}">${h.name}</button>`).join('');
  [...$('an-hops').children].forEach(b => b.onclick = () => { anHop = +b.dataset.h; anRender(false); });
  // hex dump
  const order = [['eth', 4], ['ip', 3], ['tcp', 2], ['data', 1], ['fcs', 4]], cls = {eth: 'l-eth', ip: 'l-ip', tcp: 'l-tcp', data: 'l-data', fcs: 'l-eth'};
  let h = '';
  if (anStep === 0) h = `<div class="cbwrap ancb">${BUB(false)}</div><div class="txt assign">${[...MSG].map((c, i) => `<span><b>${c === ' ' ? '␣' : c}</b><u>${MSG_BYTES[i].toString(16).padStart(2, '0')}</u></span>`).join('')}</div>`;
  else order.forEach(([k, st]) => { if (anStep >= st) { const isNew = fresh && ((k === 'data' && anStep === 1) || (k === 'tcp' && anStep === 2) || (k === 'ip' && anStep === 3) || ((k === 'eth' || k === 'fcs') && anStep === 4)); h += pk[k].bytes.map((b, i) => `<span class="by ${cls[k]}${isNew ? ' new' : ''}" title="${pk[k].name}">${b.toString(16).padStart(2, '0')}${k === 'data' ? `<i>${MSG[i] === ' ' ? '␣' : MSG[i]}</i>` : ''}</span>`).join(''); } });
  const total = order.reduce((n, [k, st]) => n + (anStep >= st ? pk[k].bytes.length : 0), 0);
  $('an-hex').innerHTML = `<div class="hexgrid">${h}</div><div class="hexlegend"><span class="by l-eth">Ethernet</span><span class="by l-ip">IP</span><span class="by l-tcp">TCP</span><span class="by l-data">Payload</span><b>${anStep ? total + ' bytes on the wire' : MSG.length + ' characters'}</b></div>`;
  // field cards
  const show = [['eth', 4], ['ip', 3], ['tcp', 2], ['data', 1], ['fcs', 4]].filter(([k, st]) => anStep >= st);
  $('an-cards').innerHTML = show.map(([k]) => { const L = pk[k], PL = prev && prev[k]; return `<div class="acard"><h4>${L.name}<span>${L.bytes.length} B</span></h4><p>${L.note}</p><table>${L.fields.map((f, i) => { const chg = PL && PL.fields[i].v !== f.v; return `<tr class="${chg ? 'chg' : ''}"><td>${f.k}</td><td>${f.v}</td><td>${k === 'data' ? hx(L.bytes.slice(0, 8)) + ' …' : hx(L.bytes.slice(f.off, f.off + f.len))}</td></tr>`; }).join('')}</table></div>`; }).join('');
  assignT.forEach(clearTimeout); assignT = [];
  if (anStep === 0) $('an-hex').querySelectorAll('.assign span').forEach((el, i) => assignT.push(setTimeout(() => el.classList.add('on'), 500 + i * 160)));
}
function anOpen(step = 0, hop = 0) { anStep = step; anHop = hop; anPlay = true; $('an-pl').textContent = 'Pause'; if (anat.hidden && ov.hidden) { anResume = playing; playing = false; $('play').textContent = 'Play'; } anat.hidden = false; anRender(true); anAuto(); }
let anResume = false;
function anClose() { anat.hidden = true; clearTimeout(anTimer); assignT.forEach(clearTimeout); assignT = []; if (anResume) { playing = true; $('play').textContent = 'Pause'; anResume = false; } }
function anAuto() { clearTimeout(anTimer); if (!anPlay) return; anTimer = setTimeout(() => { if (!anPlay) return; if (anStep < 4) anStep++; else if (anHop < HOPS.length - 1) anHop++; else { anStep = 0; anHop = 0; } anRender(true); anAuto(); }, anStep === 0 ? 7000 : 3200); }
$('an-x').onclick = anClose; anat.addEventListener('click', e => { if (e.target === anat) anClose(); });
$('an-prev').onclick = () => { anPlay = false; $('an-pl').textContent = 'Play'; if (anStep === 4 && anHop > 0) anHop--; else anStep = Math.max(0, anStep - 1); anRender(true); };
$('an-next').onclick = () => { anPlay = false; $('an-pl').textContent = 'Play'; if (anStep === 4 && anHop < HOPS.length - 1) anHop++; else anStep = Math.min(4, anStep + 1); anRender(true); };
$('an-pl').onclick = () => { anPlay = !anPlay; $('an-pl').textContent = anPlay ? 'Pause' : 'Play'; if (anPlay && anStep === 4 && anHop === HOPS.length - 1) { anStep = 0; anHop = 0; anRender(true); } anAuto(); };
addEventListener('keydown', e => { if (!anat.hidden && e.key === 'Escape') anClose(); });

$('in-anat').onclick = () => { closeInside(); anOpen(0, 0); };
root.addEventListener('scroll', () => { root.scrollLeft = 0; root.scrollTop = 0; });
const devbar = document.createElement('div'); devbar.id = 'devbar';
devbar.innerHTML = '<span>Look inside:</span>' + [['Laptop', 'laptop'], ['Router', 'router'], ['ISP', 'isp'], ['DNS', 'dns'], ['Core 1', 'core1'], ['Core 2', 'core2'], ['Server', 'server']].map(([t, k]) => `<button type="button" data-k="${k}">${t}</button>`).join('');
root.appendChild(devbar); [...devbar.querySelectorAll('button')].forEach(b => b.onclick = () => openInside(b.dataset.k));
// clickable labels
labelEls.forEach((l, k) => { const key = labelDefs[k][3]; if (!key) return; l.e.classList.add('btn'); l.e.innerHTML = MOBILE ? labelDefs[k][0] : `${labelDefs[k][0]}<span> · look inside</span>`; l.e.setAttribute('role', 'button'); l.e.tabIndex = 0; l.e.onclick = () => openInside(key); l.e.onkeydown = ev => { if (ev.key === 'Enter') openInside(key); }; });
// click on the device itself
const hitDefs = [['laptop', P.laptop, [3, 2.6, 2.4], 1.3], ['router', P.router, [2, 1.8, 1.6], 1.0], ['isp', new THREE.Vector3(P.isp.x, 0, P.isp.z - 0.9), [5.4, 5.4, 4.6], 2.7], ['core1', new THREE.Vector3(P.core1.x, 0, P.core1.z + 0.4), [5, 3.6, 5.4], 1.8], ['core2', new THREE.Vector3(P.core2.x, 0, P.core2.z + 0.4), [5, 3.6, 5.4], 1.8], ['server', new THREE.Vector3(P.server.x, 0, P.server.z + 0.2), [3.8, 2.9, 1.8], 1.4], ['dns', new THREE.Vector3(P.dns.x, 0, P.dns.z + 0.4), [5, 3.6, 5.4], 1.8]];
const hits = hitDefs.map(([k, p, [w, h, d], cy]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.material.visible = false; m.position.set(p.x, cy, p.z); m.userData.key = k; scene.add(m); return m; });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
function pickAt(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(hits)[0]; return h ? h.object.userData.key : null; }
renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const k = pickAt(e); if (k) openInside(k); });
renderer.domElement.addEventListener('pointermove', e => { renderer.domElement.style.cursor = pickAt(e) ? 'pointer' : 'grab'; });

(function () {
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'card-anat'; btn.textContent = 'Show every field in this packet';
  $('card').appendChild(btn);
  const map = {'Your message becomes bytes': [0, 0], 'Transport header (TCP)': [2, 0], 'Network header (IP)': [3, 0], 'Link header (Ethernet)': [4, 0], 'Home router: NAT': [4, 1], 'ISP exchange': [4, 2], 'Backbone routers': [4, 3], 'Data centre: delivered': [4, 4]};
  btn.onclick = () => { const m = map[stages[cur].t] || [4, 0]; anOpen(m[0], m[1]); };
})();
const subst = o => { for (const k in o) { const v = o[k]; if (typeof v === 'string') o[k] = v.split('192.168.1.8').join(LIP).split('192.168.1.1').join(GW).split('51724').join(String(SP)).split('40911').join(String(NATP)); else if (v && typeof v === 'object' && !v.isVector3 && !v.isObject3D) subst(v); } };
stages.forEach(st => { subst(st.hdr); st.b = st.b.split('192.168.1.1').join(GW); }); subst(INSIDE);

render(0); frame();
const qi = new URLSearchParams(location.search).get("in"); if (qi) openInside(qi.split(",")[0], +(qi.split(",")[1] || 0));
const qa = new URLSearchParams(location.search).get("an"); if (qa) anOpen(+qa.split(",")[0], +(qa.split(",")[1] || 0));
window.__go = i => { playing = false; go(i, true); prog = 0.99; };
const q = new URLSearchParams(location.search).get('s'); if (q !== null) { playing = false; go(+q, true); prog = 0.99; const d = tgtGoal.clone().sub(controls.target); controls.target.add(d); camera.position.add(d); zoomSize = zoomGoal; }
