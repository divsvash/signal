/**
 * The canvas, the camera and the box the scene is allowed to occupy.
 * Everything here is measured from the real container, because the File is shown
 * inside the viewer's iframe, whose size and pixel ratio are not ours to assume.
 */
import * as THREE from 'three';
import { clamp } from '../lib/math.js';

const rootEl = document.querySelector('.sj3-root');
const headerEl = document.querySelector('header');
const cardEl = document.getElementById('card');

export const stage = document.getElementById('stage');
export const labelLayer = document.getElementById('labels');

export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
stage.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 800);

export const width = () => stage.clientWidth || 900;
export const height = () => stage.clientHeight || 620;
export const isNarrow = () => window.innerWidth <= 700 || rootEl.clientWidth <= 700;
export const offset = () => ({ x: stage.offsetLeft, y: stage.offsetTop });

const projected = new THREE.Vector3();

/** World point to stage pixels, with the depth flag used to hide labels behind the camera. */
export function project(point) {
    projected.copy(point).project(camera);
    return {
        x: (projected.x * 0.5 + 0.5) * width(),
        y: (-projected.y * 0.5 + 0.5) * height(),
        behind: projected.z > 1
    };
}

export function resize() {
    renderer.setSize(width(), height(), false);
    camera.aspect = width() / height();
    camera.updateProjectionMatrix();
}

/** Phone layout: compact root, scene fitted between the header and the card. */
export function layout() {
    if (!isNarrow()) {
        rootEl.style.height = '';
        stage.style.top = '';
        stage.style.bottom = '';
        stage.style.height = '';
        resize();
        return;
    }
    const viewport = window.innerHeight || 700;
    rootEl.style.height = `${Math.round(clamp(viewport, 500, 620))}px`;
    const rootBox = rootEl.getBoundingClientRect();
    const headerBottom = headerEl.getBoundingClientRect().bottom - rootBox.top;
    const top = Math.max(48, Math.round(headerBottom) + 4);
    const cardTop = cardEl.offsetTop;
    let bottom = Math.round(rootBox.height - cardTop) + 6;
    if (rootBox.height - top - bottom < 170) bottom = Math.max(48, rootBox.height - top - 170);
    stage.style.top = `${top}px`;
    stage.style.bottom = `${bottom}px`;
    stage.style.height = 'auto';
    resize();
}
