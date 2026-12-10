/**
 * The floating labels and the speech bubble. They live in the DOM above the canvas,
 * so every position is a projected world point plus the stage's offset in the root.
 */
import * as THREE from 'three';
import { labelLayer, project, width, offset, isNarrow } from './stage.js';
import { SITE, towerTopY } from './world.js';
import { AIR_FROM, AIR_TO } from './air.js';
import { packet } from './packet.js';
import { state } from './state.js';
import { MESSAGE, MESSAGE_BYTES } from '../lib/text.js';
import { GENS } from '../content/generations.js';

function createLabel(className, text = '') {
    const el = document.createElement('div');
    el.className = className;
    el.textContent = text;
    labelLayer.appendChild(el);
    return el;
}

export const stopLabels = [
    { text: 'you', pos: new THREE.Vector3(-11.45, 3.85, 0) },
    { text: 'tower', pos: new THREE.Vector3(-5.8, 9.9, 0) },
    { text: 'core network', pos: new THREE.Vector3(0.6, 4.0, 0) },
    { text: 'internet', pos: new THREE.Vector3(4.4, 7.6, 0) },
    { text: 'server', pos: new THREE.Vector3(8.6, 5.0, 0) }
].map(({ text, pos }) => ({ el: createLabel('lbl', text), pos }));

export const packetLabel = createLabel('lbl');
packetLabel.innerHTML = '<b></b><span></span>';
const packetTagHead = packetLabel.querySelector('b');
const packetTagSub = packetLabel.querySelector('span');

let packetTagKey = '';

/**
 * The tag on the packet says what it is at this point: a byte count while it is
 * a packet, and on 1G the truth that there are no bytes to count.
 */
function updatePacketTag() {
    const key = `${state.gen}:${state.step}:${isNarrow()}`;
    if (key === packetTagKey) return;
    packetTagKey = key;

    const analog = state.gen === 0;
    const onAir = state.step === 1 || state.step === 2;
    const sub = analog
        ? (onAir ? 'no bits, no packet' : 'circuit held open')
        : (onAir ? GENS[state.gen].tag : '');

    packetTagHead.textContent = analog ? 'analog voice' : `${MESSAGE_BYTES} bytes`;
    packetTagSub.textContent = sub;
    packetTagSub.style.display = sub && !isNarrow() ? '' : 'none';
}
export const airLabel = createLabel('lbl');

export const bubble = document.createElement('div');
bubble.className = 'bubble';
bubble.style.opacity = '0';
labelLayer.appendChild(bubble);
export const BUBBLE_AT = new THREE.Vector3(SITE.phone.x + 0.15, 5.05, 0);

/** The message they are sending, and the reply landing at the end. */
export function setBubbleMessage(step) {
    bubble.innerHTML = step === 6
        ? '&#10003;&#10003; got it'
        : `"${MESSAGE}"<span class="dots"><i></i><i></i><i></i></span>`;
    state.bubbleWidth = bubble.offsetWidth || 150;
}

/** Labels that name the middle stop depend on the generation. */
export function setGenerationLabels() {
    const router = state.gen === 5;
    stopLabels[1].pos.set(router ? -3.7 : -3.9, router ? 3.0 : towerTopY() - 2.2, 0);
    stopLabels[1].el.textContent = router ? 'your router' : 'tower';
    airLabel.textContent = router ? 'wi-fi radio' : `${GENS[state.gen].k} radio`;
}

function placeLabel(el, pos) {
    const p = project(pos);
    const underCard = !isNarrow() && p.x > width() - 380 && p.y < 470;
    el.style.opacity = p.behind || underCard ? '0' : '1';
    const o = offset();
    el.style.transform = `translate(-50%,-100%) translate(${p.x + o.x}px,${p.y + o.y}px)`;
}

/** Where the tag sits relative to the packet, per step: clear of the stop pills. */
const TAG_OFFSET = [
    [0, 0.95],
    [0, 0.95],
    [0, 0.95],
    [-1.35, 0.35],
    [0, 0.95],
    [0, 0.95],
    [0, 0.95]
];

const airMid = new THREE.Vector3();
const packetLabelAt = new THREE.Vector3();

export function updateLabels() {
    const narrow = isNarrow();
    stopLabels.forEach((label, i) => {
        if (narrow && (i === 2 || i === 3)) {
            label.el.style.display = 'none';
            return;
        }
        placeLabel(label.el, label.pos);
    });

    updatePacketTag();
    packetLabel.style.display = state.step === 0 || state.step === 6 ? 'none' : '';
    if (state.step !== 0 && state.step !== 6) {
        const [dx, dy] = TAG_OFFSET[state.step];
        packetLabelAt.copy(packet.position);
        packetLabelAt.x += dx;
        packetLabelAt.y += dy;
        placeLabel(packetLabel, packetLabelAt);
    }

    /* on the two air legs the packet tag already says what the air is doing, and
       the two labels would sit on top of each other */
    const showAir = state.step >= 3;
    airLabel.style.display = showAir ? '' : 'none';
    if (showAir) {
        airMid.lerpVectors(AIR_FROM, AIR_TO, 0.45);
        airMid.y += state.gen === 5 ? 2.4 : 1.5;
        placeLabel(airLabel, airMid);
    }

    const head = project(BUBBLE_AT);
    const half = state.bubbleWidth / 2 || 60;
    const x = Math.min(Math.max(head.x, half + 6), Math.max(half + 6, width() - half - 6));
    const o = offset();
    bubble.style.transform = `translate(-50%,-100%) translate(${x + o.x}px,${head.y + o.y}px)`;
    bubble.style.opacity = !head.behind && (state.step === 0 || state.step === 6) ? '1' : '0';
}
