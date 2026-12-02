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

