/** The card under (or beside) the scene: step title, paragraph, key rows, progress. */
import { GENS } from '../content/generations.js';
import { STEPS } from '../content/steps.js';
import { state } from './state.js';
import { setBubbleMessage } from './labels.js';
import { airBox, drawAir } from './air-diagram.js';
import { refreshPanelIfOpen } from './panel.js';

const card = document.getElementById('card');
const numberEl = document.getElementById('cnum');
const titleEl = document.getElementById('ctitle');
const bodyEl = document.getElementById('cbody');
const rowsEl = document.getElementById('chdr');
const progressEl = document.getElementById('fill');

const genNote = document.createElement('div');
genNote.className = 'gnote';
card.appendChild(genNote);

const AIR_STEPS = new Set([1, 2, 6]);

export function renderCard() {
    const step = STEPS[state.step];
    const gen = GENS[state.gen];
    numberEl.textContent = `STEP ${state.step + 1} OF ${STEPS.length}`;
    titleEl.textContent = step.title;
    bodyEl.textContent = step.body(gen, state.gen);
    rowsEl.innerHTML = step.hdr(gen, state.gen)
        .map(([key, value]) => `<div>${key}<span>${value}</span></div>`)
        .join('');

    const showAir = AIR_STEPS.has(state.step);
    airBox.hidden = !showAir;
    if (showAir) drawAir();

    genNote.textContent = gen.note;
    genNote.hidden = state.step > 2;

    setBubbleMessage(state.step);
    refreshPanelIfOpen();
}

export function setProgress(ratio) {
    progressEl.style.width = `${Math.min(100, ratio * 100)}%`;
}
