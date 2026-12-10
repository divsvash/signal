/** Moving through the seven stops: the step list, the controls and the generation chips. */
import { STEPS } from '../content/steps.js';
import { GENS } from '../content/generations.js';
import { state } from './state.js';
import { isNarrow, width, height, camera } from './stage.js';
import { STOPS, buildTower, towerTopY } from './world.js';
import { buildAir } from './air.js';
import { travelTo, clear as clearPacket, setForm } from './packet.js';
import { routeFor } from './route.js';
import { frameStop, snapToGoal } from './camera.js';
import { renderCard } from './card.js';
import { setGenerationLabels } from './labels.js';
import { fitDistance } from '../lib/math.js';

const stepsEl = document.getElementById('steps');
const header = document.querySelector('header');
const btnPrev = document.getElementById('prev');
const btnPlay = document.getElementById('play');
const btnNext = document.getElementById('next');

let stepButtons = [];

/* generation chips replace the static eyebrow line */
const tabs = document.createElement('div');
tabs.className = 'rtabs';
tabs.innerHTML = GENS.map((gen, i) => `<button type="button" data-g="${i}">${gen.k}</button>`).join('');

export function pause() {
    state.playing = false;
    btnPlay.textContent = 'Play';
}

export function goTo(index, instant = false) {
    state.step = (index + STEPS.length) % STEPS.length;
    const stop = STOPS[state.step];
    const route = routeFor(state.step, state.gen);
    if (route.length) travelTo(route, instant); else clearPacket();

    const narrow = isNarrow();
    frameStop(stop, narrow, fitDistance(16, 12, camera.fov, width() / height()));
    if (instant) snapToGoal();

    state.clock = 0;
    renderCard();
    markCurrentStep();
}

export function setGen(index) {
    state.gen = index;
    buildTower();
    /* 1G carries a voice wave, everything after it carries a packet */
    setForm(index);
    tabs.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === index));
    /* the hop ends at this generation's antenna, and its shape changes with it */
    buildAir();
    STOPS[2].y = towerTopY();
    /* the route depends on the mast height, so it is rebuilt for the new generation */
    const route = routeFor(state.step, state.gen);
    if (route.length) travelTo(route); else clearPacket();
    setGenerationLabels();
    renderCard();
    markCurrentStep();
}

export function initTour() {
    const eyebrow = header.querySelector('.eyebrow');
    if (eyebrow) eyebrow.replaceWith(tabs); else header.prepend(tabs);

    stepsEl.innerHTML = STEPS.map((s, i) => `<button type="button" data-i="${i}"><b>${i + 1}</b>${s.title}</button>`).join('');
    stepButtons = [...stepsEl.querySelectorAll('button')];

    tabs.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (button) setGen(Number(button.dataset.g));
    });
    stepsEl.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;
        pause();
        goTo(Number(button.dataset.i));
    });
    btnPrev.addEventListener('click', () => {
        pause();
        goTo(state.step - 1);
    });
    btnNext.addEventListener('click', () => {
        pause();
        goTo(state.step + 1);
    });
    btnPlay.addEventListener('click', () => {
        state.playing = !state.playing;
        btnPlay.textContent = state.playing ? 'Pause' : 'Play';
    });
}

/** Keeps the step list highlight in sync without re-rendering the card. */
export function markCurrentStep() {
    stepButtons.forEach((b, i) => b.classList.toggle('on', i === state.step));
}
