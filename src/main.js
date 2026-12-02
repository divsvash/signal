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

