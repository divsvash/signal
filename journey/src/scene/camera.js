/** The orbit camera: a target, a distance, and the pointer gestures that move them. */
import * as THREE from 'three';
import { camera, renderer } from './stage.js';
import { clamp, easing } from '../lib/math.js';

const MIN_DIST = 8;
const MAX_DIST = 70;

export const view = { az: 1.45, pol: 1.36, dist: 30, target: new THREE.Vector3(0.4, 4.6, 0) };
export const goal = { az: 1.45, pol: 1.36, dist: 30, target: new THREE.Vector3(0.4, 4.6, 0) };

export function setDistance(dist) {
    view.dist = dist;
    goal.dist = dist;
}

/** Narrow screens frame the stop being shown; wide screens frame the whole path. */
export function frameStop(stop, narrow, narrowDistance) {
    if (narrow) {
        goal.target.set(stop.x * 0.5, 3.4, 0);
        goal.dist = narrowDistance;
    } else {
        goal.target.set(0.4, 4.9, 0);
        goal.dist = 30;
    }
}

export function snapToGoal() {
    view.target.copy(goal.target);
    view.dist = goal.dist;
}

export function update(dt) {
    const k = easing(dt);
    view.az += (goal.az - view.az) * k;
    view.pol += (goal.pol - view.pol) * k;
    view.dist += (goal.dist - view.dist) * k;
    view.target.lerp(goal.target, k);
    const sx = Math.sin(view.pol) * Math.cos(view.az);
    const sy = Math.cos(view.pol);
    const sz = Math.sin(view.pol) * Math.sin(view.az);
    camera.position.set(
        view.target.x + sx * view.dist,
        view.target.y + sy * view.dist,
        view.target.z + sz * view.dist
    );
    camera.lookAt(view.target);
}

/** Drag to orbit, pinch or wheel to zoom. */
export function attachControls() {
    const pointers = new Map();
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let pinchStart = 0;
    let pinchDistance = 0;
    const surface = renderer.domElement;

    surface.addEventListener('pointerdown', (e) => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 1) {
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
        } else if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
            pinchDistance = goal.dist;
        }
    });

    surface.addEventListener('pointermove', (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) {
            const [a, b] = [...pointers.values()];
            const spread = Math.hypot(a.x - b.x, a.y - b.y);
            if (pinchStart > 0) goal.dist = clamp(pinchDistance * (pinchStart / spread), MIN_DIST, MAX_DIST);
            return;
        }
        if (!dragging) return;
        goal.az -= (e.clientX - lastX) * 0.006;
        goal.pol = clamp(goal.pol - (e.clientY - lastY) * 0.004, 0.55, 1.46);
        lastX = e.clientX;
        lastY = e.clientY;
    });

    const endPointer = (e) => {
        pointers.delete(e.pointerId);
        if (pointers.size === 0) dragging = false;
        pinchStart = 0;
    };
    surface.addEventListener('pointerup', endPointer);
    surface.addEventListener('pointercancel', endPointer);
    surface.addEventListener('wheel', (e) => {
        e.preventDefault();
        goal.dist = clamp(goal.dist * (1 + e.deltaY * 0.0012), MIN_DIST, MAX_DIST);
    }, { passive: false });
}
