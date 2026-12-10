/**
 * What the air looks like, generation by generation.
 *
 * The card can say "OFDMA" and nobody sees it, so each generation draws its own
 * shape between the handset and the antenna, in the same blue outline language as
 * the rest of the scene:
 *
 *   1G    one fat analog wave, no gaps            FM: one call on one pair of frequencies
 *   2G    one burst inside a ruler of 8 slots     TDMA: your turn in a 200 kHz channel
 *   3G    a wide band of overlapping traces       CDMA: everyone on the 5 MHz at once, told apart by code
 *   4G    a comb of parallel subcarrier lanes     OFDMA: the band split into lanes, handed out per millisecond
 *   5G    a beam widening out of the antenna      beamforming, with short slots inside it
 *   Wi-Fi a short hop with another device on it   CSMA/CA: everyone in range shares the same air
 *
 * The static half of a rig is on screen at every step, so switching generation
 * changes the scene immediately; only the moving trace waits for the first air step.
 */
import * as THREE from 'three';
import { BLUE, LIGHT, MID, PALE, SOFT, addBox } from './primitives.js';
import { GENS } from '../content/generations.js';
import { state } from './state.js';
import { towerTop } from './layout.js';

/** The two ends of the hop: the handset, and the antenna of this generation. */
export const AIR_FROM = new THREE.Vector3(-9.5, 2.1, 0);
export const AIR_TO = new THREE.Vector3(-6.1, 5.9, 0);

export const airGroup = new THREE.Group();
export const waveGroup = new THREE.Group();
airGroup.add(waveGroup);

const WAVE_POINTS = 90;
const traces = [];
const contenders = [];
let dim = 1;

/** Across the path, in the plane the scene is drawn in, so an offset reads on screen. */
const perp = new THREE.Vector3(-0.75, 0.67, 0);

const tmp = new THREE.Vector3();

/** Where the antenna is for this generation, and the axis across the hop. */
function setAirEnd(gen) {
    /* the router sits on a shelf, so the Wi-Fi hop ends at the antenna tips */
    if (gen === 5) AIR_TO.set(-6.2, 1.72, 0);
    else AIR_TO.set(-6.1, towerTop(gen) + 0.2, 0);
    perp.set(-(AIR_TO.y - AIR_FROM.y), AIR_TO.x - AIR_FROM.x, 0).normalize();
}

/** A point on the hop: `along` 0..1 from handset to antenna, offset across it. */
function pathPoint(along, off = 0, out = new THREE.Vector3()) {
    out.lerpVectors(AIR_FROM, AIR_TO, along);
    out.y += Math.sin(Math.PI * along) * 0.9;
    out.addScaledVector(perp, off);
    return out;
}

/** The shape of the signal itself, which is the other half of what makes a generation look different. */
function shape(along, time, gen, phase = 0) {
    const t = time + phase;
    if (gen === 0) return Math.sin(along * 12 - t * 4) * 0.85;
    if (gen === 1) {
        const slot = Math.sin((along * 8 - t * 1.6) * Math.PI * 2);
        return slot > 0.1 ? 0.95 * Math.sin(along * 46 - t * 10) : 0;
    }
    if (gen === 2) return 0.55 * Math.sin(along * 90 - t * 18) * Math.sin(along * 7 - t * 2);
    if (gen === 3) return 0.42 * (Math.sin(along * 26 - t * 6) > 0 ? 1 : -1) * (Math.sin(along * 5 - t * 1.5) > -0.2 ? 1 : 0);
    if (gen === 4) return 0.4 * (Math.sin(along * 40 - t * 9) > 0 ? 1 : -1) * (Math.sin(along * 9 - t * 2) > -0.35 ? 1 : 0);
    return 0.36 * Math.sin(along * 34 - t * 8) * Math.sin(along * 6 - t * 2.4);
}

function addTrace({ off = 0, phase = 0, opacity = 0.6 } = {}) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WAVE_POINTS * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity }));
    waveGroup.add(line);
    traces.push({ geo, line, off, phase, base: opacity });
}

/** A lane that never moves: one subcarrier of the comb, or the edge of the beam. */
function addLane(off, opacity = 0.36) {
    const points = [];
    for (let i = 0; i < WAVE_POINTS; i++) points.push(pathPoint(i / (WAVE_POINTS - 1), off, new THREE.Vector3()));
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: LIGHT, transparent: true, opacity }));
    airGroup.add(line);
}

/**
 * 2G: the frame itself. Eight timeslots across the hop, yours filled, so the burst
 * of wave inside it reads as one phone's turn in a channel eight phones share.
 */
function addSlotRuler() {
    const slots = 8;
    const span = 0.84 / (slots - 1);
    for (let i = 0; i < slots; i++) {
        const along = 0.08 + i * span;
        const lit = i === 2;

        if (lit) {
            /* the slot you own, as a band across the hop */
            const a = pathPoint(along - span * 0.45, 1.05, new THREE.Vector3());
            const b = pathPoint(along + span * 0.45, 1.05, new THREE.Vector3());
            const c2 = pathPoint(along + span * 0.45, -1.05, new THREE.Vector3());
            const d = pathPoint(along - span * 0.45, -1.05, new THREE.Vector3());
            const quad = new THREE.BufferGeometry().setFromPoints([a, b, c2, a, c2, d]);
            airGroup.add(new THREE.Mesh(quad, new THREE.MeshBasicMaterial({
                color: MID,
                transparent: true,
                opacity: 0.6,
                side: THREE.DoubleSide,
                depthWrite: false
            })));
        }

        const p = pathPoint(along, 0, new THREE.Vector3());
        const half = lit ? 1.35 : 0.75;
        const geo = new THREE.BufferGeometry().setFromPoints([
            p.clone().addScaledVector(perp, half),
            p.clone().addScaledVector(perp, -half)
        ]);
        airGroup.add(new THREE.Line(geo, new THREE.LineBasicMaterial({
            color: lit ? BLUE : BLUE,
            transparent: true,
            opacity: lit ? 1 : 0.55
        })));
    }
}

/** 5G: a beam that leaves the antenna narrow and arrives at you wide, with short slots inside it. */
function addBeam(halfWidth = 1.8) {
    const steps = 24;
    const left = [];
    const right = [];
    for (let i = 0; i < steps; i++) {
        const along = i / (steps - 1);
        const width = 0.05 + along * halfWidth;
        const p = pathPoint(along, 0, new THREE.Vector3());
        left.push(p.clone().addScaledVector(perp, width));
        right.push(p.clone().addScaledVector(perp, -width));
    }

    const verts = [];
    for (let i = 0; i < steps - 1; i++) {
        const l0 = left[i], l1 = left[i + 1], r0 = right[i], r1 = right[i + 1];
        verts.push(l0.x, l0.y, l0.z, r0.x, r0.y, r0.z, l1.x, l1.y, l1.z);
        verts.push(r0.x, r0.y, r0.z, r1.x, r1.y, r1.z, l1.x, l1.y, l1.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    airGroup.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: MID,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false
    })));

    const edgeMat = new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.45 });
    airGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(left), edgeMat));
    airGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(right), edgeMat));

    /* the slots: a wide channel cut into very short turns */
    [0.42, 0.6, 0.78].forEach((along) => {
        const width = 0.05 + along * halfWidth;
        const p = pathPoint(along, 0, new THREE.Vector3());
        const tick = new THREE.BufferGeometry().setFromPoints([
            p.clone().addScaledVector(perp, width),
            p.clone().addScaledVector(perp, -width)
        ]);
        airGroup.add(new THREE.Line(tick, new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.3 })));
    });
}

/** Wi-Fi: a laptop two metres away waiting for its turn on the same channel. */
function addSharedDevice() {
    const g = new THREE.Group();
    g.position.set(-11.6, 0, 1.0);
    addBox(g, 1.0, 0.09, 0.68, 0, 0.05, 0);
    const screen = addBox(g, 1.0, 0.62, 0.06, 0, 0.42, -0.3);
    screen.rotation.x = -0.28;
    airGroup.add(g);

    const from = new THREE.Vector3(-11.6, 0.8, 1.0);
    const geo = new THREE.BufferGeometry().setFromPoints([from, AIR_TO.clone()]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: LIGHT, transparent: true, opacity: 0.3 }));
    airGroup.add(line);
    contenders.push(line);
}

function disposeTree(object) {
    object.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
    });
}

function clear() {
    traces.length = 0;
    contenders.length = 0;
    while (waveGroup.children.length) {
        const child = waveGroup.children[0];
        waveGroup.remove(child);
        disposeTree(child);
    }
    while (airGroup.children.length) {
        const child = airGroup.children[0];
        airGroup.remove(child);
        disposeTree(child);
    }
    airGroup.add(waveGroup);
}

/** Rebuild the hop for the current generation. */
export function buildAir() {
    clear();
    const gen = state.gen;
    setAirEnd(gen);

    switch (GENS[gen].shape) {
        case 'wave':
            /* one carrier, drawn thick: three passes of the same sine */
            [-0.09, 0, 0.09].forEach((off, i) => addTrace({ off, opacity: i === 1 ? 0.7 : 0.32 }));
            break;
        case 'slots':
            addTrace({ opacity: 0.7 });
            addSlotRuler();
            break;
        case 'band':
            /* four users on the same wide channel: a band, not a line */
            [-0.62, -0.21, 0.21, 0.62].forEach((off, i) => addTrace({ off, phase: i * 1.7, opacity: 0.42 }));
            break;
        case 'lanes':
            /* the comb: the band cut into parallel subcarriers */
            for (let i = 0; i < 11; i++) addLane(-0.9 + i * 0.18);
            addTrace({ opacity: 0.8 });
            break;
        case 'beam':
            addBeam();
            addTrace({ opacity: 0.75 });
            break;
        default:
            addTrace({ opacity: 0.75 });
            addSharedDevice();
            break;
    }

    /* a fresh rig starts at full strength; the loop dims it again on step 1 */
    dim = 1;
    updateWave(0);
}

/** Dims the whole hop before the first air step: the channel exists, nothing is sent yet. */
export function setAirDim(value) {
    if (value === dim) return;
    dim = value;
    traces.forEach((trace) => { trace.line.material.opacity = trace.base * dim; });
}

/** Animate the moving traces, and the other device's contention on Wi-Fi. */
export function updateWave(time) {
    for (const trace of traces) {
        const positions = trace.geo.getAttribute('position');
        for (let i = 0; i < WAVE_POINTS; i++) {
            const along = i / (WAVE_POINTS - 1);
            pathPoint(along, trace.off, tmp);
            tmp.addScaledVector(perp, shape(along, time, state.gen, trace.phase));
            positions.setXYZ(i, tmp.x, tmp.y, tmp.z);
        }
        positions.needsUpdate = true;
    }

    contenders.forEach((line, i) => {
        line.material.opacity = (0.16 + 0.34 * Math.max(0, Math.sin(time * 1.4 + i * 2.2))) * dim;
    });
}

/* kept next to the rig so a caller that only wants the ends does not import three */
export const airEnds = () => ({ from: AIR_FROM, to: AIR_TO });
