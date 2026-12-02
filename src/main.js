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
