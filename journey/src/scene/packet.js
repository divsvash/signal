/**
 * The thing that carries the message, the trail behind it, and the shape it takes
 * in each generation.
 *
 * On a digital network it is a packet: a cube of bytes wrapped in headers. 1G
 * carried voice, not data, so there the same route is travelled by a carrier wave
 * instead, and the trail behind it is round rather than square.
 *
 * It travels along a route at a speed that keeps every leg visible, then rests
 * with a small bob. The trail follows the route too, so it bends round the mast
 * and along the wire instead of trailing in a straight line.
 */
import * as THREE from 'three';
import { root } from './world.js';
import { BLUE, PALE, face, lineMat } from './primitives.js';

const TRAIL_COUNT = 3;
const TRAIL_GAP = 0.45;
const SPEED = 6.2;
const MIN_LEG_SECONDS = 1.4;
const MAX_LEG_SECONDS = 4.4;
const BOB = 0.02;

export const packet = new THREE.Group();
export const trail = [];

/** The digital form: one packet, byte cube with an outlined edge. */
const cube = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), face(0xffffff));
cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), lineMat));

/** The 1G form: a carrier wave with rings coming off it. */
const analog = new THREE.Group();
const analogRings = [];

(function buildAnalog() {
    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 8),
        new THREE.MeshBasicMaterial({ color: BLUE, wireframe: true, transparent: true, opacity: 0.9 })
    );
    analog.add(sphere);
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.42, 0.022, 6, 44),
            new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.5 })
        );
        analog.add(ring);
        analogRings.push(ring);
    }
})();

analog.scale.setScalar(1.3);
packet.add(cube, analog);
packet.visible = false;
root.add(packet);

/* one geometry for each form, scaled per ghost, so the shape can change on the fly */
const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const ROUND_GEO = new THREE.SphereGeometry(0.5, 8, 6);

for (let i = 0; i < TRAIL_COUNT; i++) {
    const ghost = new THREE.Mesh(
        BOX_GEO,
        new THREE.MeshBasicMaterial({ color: PALE, transparent: true, opacity: 0.55 - i * 0.15 })
    );
    ghost.userData.size = 0.56 - i * 0.12;
    ghost.visible = false;
    trail.push(ghost);
    root.add(ghost);
}

let analogForm = false;

function applyForm() {
    cube.visible = !analogForm;
    analog.visible = analogForm;
    trail.forEach((ghost) => {
        ghost.geometry = analogForm ? ROUND_GEO : BOX_GEO;
        ghost.scale.setScalar(ghost.userData.size);
    });
}

/** 1G moved a voice wave, not a packet, so the shape follows the generation. */
export function setForm(gen) {
    analogForm = gen === 0;
    applyForm();
}

let points = [];
let marks = [];
let total = 0;
let travelled = 0;
let legSeconds = MIN_LEG_SECONDS;

const sample = new THREE.Vector3();

/** The point that is `distance` along the route. */
function pointAt(distance, out) {
    if (!points.length) return out.set(0, 0, 0);
    if (distance <= 0) return out.copy(points[0]);
    if (distance >= total) return out.copy(points[points.length - 1]);
    let i = 1;
    while (i < marks.length && marks[i] < distance) i++;
    const span = marks[i] - marks[i - 1] || 1;
    const t = (distance - marks[i - 1]) / span;
    return out.lerpVectors(points[i - 1], points[i], t);
}

/** Send the packet along a route. Not instant: it starts from where it is now. */
export function travelTo(route, instant = false) {
    points = route.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    if (!instant && points.length && packet.visible) points[0].copy(packet.position);

    marks = [0];
    total = 0;
    for (let i = 1; i < points.length; i++) {
        total += points[i].distanceTo(points[i - 1]);
        marks.push(total);
    }
    legSeconds = total === 0 ? MIN_LEG_SECONDS : Math.min(MAX_LEG_SECONDS, Math.max(MIN_LEG_SECONDS, total / SPEED));
    travelled = instant ? total : 0;

    const visible = points.length > 1;
    packet.visible = visible;
    trail.forEach((ghost) => { ghost.visible = false; });
    if (visible) pointAt(travelled, packet.position);
}

export function clear() {
    points = [];
    total = 0;
    travelled = 0;
    packet.visible = false;
    trail.forEach((ghost) => { ghost.visible = false; });
}

export const packetProgress = () => (total === 0 ? 1 : travelled / total);

export function update(dt, elapsed, working = false) {
    if (!points.length) return;

    if (travelled < total) travelled = Math.min(total, travelled + (total / legSeconds) * dt);

    pointAt(travelled, packet.position);
    const resting = travelled >= total;
    if (resting) packet.position.y += Math.sin(elapsed * 2) * BOB;

    if (analogForm) {
        /* the wave keeps travelling out of the ring: nothing here is a packet */
        analogRings.forEach((ring, i) => {
            const phase = (elapsed * 0.5 + i / analogRings.length) % 1;
            ring.scale.setScalar(0.55 + phase * 1.6);
            ring.material.opacity = 0.5 * (1 - phase);
        });
    } else {
        cube.rotation.y += dt * 0.9;
        cube.rotation.x += dt * 0.35;
    }

    /* work happening: the packet swells very slightly, in step with the racks */
    const swell = working ? 1 + 0.06 * Math.sin(elapsed * 4.2) : 1;
    packet.scale.setScalar(swell);

    trail.forEach((ghost, i) => {
        const behind = travelled - (i + 1) * TRAIL_GAP;
        ghost.visible = behind > 0.02;
        if (!ghost.visible) return;
        pointAt(behind, sample);
        ghost.position.copy(sample);
        if (!analogForm) ghost.rotation.copy(cube.rotation);
    });
}
