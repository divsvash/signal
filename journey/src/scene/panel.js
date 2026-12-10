/** "Inside this stop": the plain-words depth for the current step and generation. */
import { insideFor } from '../content/inside.js';
import { GENS } from '../content/generations.js';
import { STEPS } from '../content/steps.js';
import { state } from './state.js';

const overlay = document.getElementById('inside');
const blocksEl = document.getElementById('in-blks');
const eyebrowEl = document.getElementById('in-eyebrow');
const titleEl = document.getElementById('in-title');
const subEl = document.getElementById('in-sub');
const closeBtn = document.getElementById('inside-x');
const openBtn = document.getElementById('inside-btn');

export function renderInside() {
    const step = STEPS[state.step];
    const gen = GENS[state.gen];
    const panel = insideFor(state.step, state.gen);
    eyebrowEl.textContent = `STEP ${state.step + 1} OF ${STEPS.length} · ${gen.k}`;
    titleEl.textContent = step.title;
    subEl.textContent = panel.sub;
    blocksEl.innerHTML = panel.blocks.map((block, i) => {
        const rows = block.rows ? `<div class="in-rows">${block.rows.join('\n')}</div>` : '';
        return `<div class="in-blk"><div class="in-bh"><i>${i + 1}</i><b>${block.n}</b><span>${block.v || ''}</span></div>`
            + `<p>${block.t}</p>${rows}</div>`;
    }).join('');
}

export function refreshPanelIfOpen() {
    if (!overlay.hidden) renderInside();
}

export function attachPanel(onOpen) {
    openBtn.addEventListener('click', () => {
        try {
            renderInside();
        } catch (err) {
            console.error('inside panel failed', err);
        }
        if (onOpen) onOpen();
        overlay.hidden = false;
    });
    closeBtn.addEventListener('click', () => {
        overlay.hidden = true;
    });
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.hidden = true;
    });
}
