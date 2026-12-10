/**
 * The small canvas in the card that draws what the air looks like for the
 * current generation: one analog wave, eight timeslots, a code grid, resource blocks.
 */
import { state } from './state.js';

const card = document.getElementById('card');

export const airBox = document.createElement('div');
airBox.className = 'airbox';
airBox.innerHTML = '<canvas id="aircv"></canvas><div class="aircap" id="aircap"></div>';
card.appendChild(airBox);

const canvas = airBox.querySelector('#aircv');
const caption = airBox.querySelector('#aircap');

export function drawAir() {
    const gen = state.gen;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 280;
    const h = 96;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#2a35a8';
    c.fillStyle = '#2a35a8';
    c.lineWidth = 1.5;

    const box = (x, y, bw, bh, fill) => {
        c.beginPath();
        c.rect(x, y, bw, bh);
        if (fill) {
            c.fillStyle = fill;
            c.fill();
            c.fillStyle = '#2a35a8';
        }
        c.stroke();
    };

    if (gen === 0) {
        c.beginPath();
        for (let x = 0; x < w; x++) {
            const y = h / 2 + Math.sin((x / w) * Math.PI * 8) * 26;
            x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
        }
        c.stroke();
        caption.textContent = 'one continuous wave, one pair of frequencies, yours alone';
        return;
    }

    if (gen === 1) {
        const slots = 8;
        const slotWidth = (w - (slots - 1) * 4) / slots;
        for (let i = 0; i < slots; i++) {
            const x = i * (slotWidth + 4);
            box(x, 14, slotWidth, h - 34, i === 2 ? '#bcc3f4' : null);
            if (i === 2) {
                c.beginPath();
                for (let k = 0; k < slotWidth; k += 2) {
                    const y = h / 2 + Math.sin(k * 0.7) * 14;
                    k === 0 ? c.moveTo(x + k, y) : c.lineTo(x + k, y);
                }
                c.stroke();
            }
        }
        caption.textContent = '8 timeslots in one 200 kHz channel, your frames take slot 3';
        return;
    }

    if (gen === 2) {
        for (let row = 0; row < 3; row++) {
            const y = 12 + row * 26;
            for (let i = 0; i < 26; i++) {
                box(4 + i * ((w - 8) / 26), y, (w - 8) / 26 - 2, 20, row === 0 ? '#bcc3f4' : null);
            }
        }
        caption.textContent = 'three users on the same 5 MHz at once, top row is yours, picked out by code';
        return;
    }

    if (gen === 3) {
        /* LTE: a fine grid of resource blocks, 12 subcarriers by 1 ms, handed out every millisecond */
        const cols = 14;
        const rows = 5;
        const cw = (w - 8) / cols;
        const ch = 14;
        for (let r = 0; r < rows; r++) {
            for (let i = 0; i < cols; i++) {
                const mine = (r === 1 && i > 2 && i < 7) || (r === 3 && i > 9 && i < 13);
                box(4 + i * cw, 8 + r * (ch + 3), cw - 2, ch, mine ? '#bcc3f4' : null);
            }
        }
        caption.textContent = 'resource blocks handed out per millisecond; the shaded ones are carrying your packet';
        return;
    }

    if (gen === 4) {
        /* 5G: a far wider channel, so a few very wide blocks, all inside one beam */
        const cols = 6;
        const rows = 4;
        const cw = (w - 8) / cols;
        const ch = 16;
        for (let r = 0; r < rows; r++) {
            for (let i = 0; i < cols; i++) {
                const mine = r === 1 && i > 1 && i < 4;
                box(4 + i * cw, 6 + r * (ch + 4), cw - 2, ch, mine ? '#bcc3f4' : null);
            }
        }
        c.save();
        c.globalAlpha = 0.16;
        c.fillStyle = '#8b93d8';
        c.beginPath();
        c.moveTo(4, h / 2);
        c.lineTo(w - 4, 10);
        c.lineTo(w - 4, h - 12);
        c.closePath();
        c.fill();
        c.restore();
        c.strokeStyle = '#2a35a8';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(4, h / 2);
        c.lineTo(w - 4, 10);
        c.moveTo(4, h / 2);
        c.lineTo(w - 4, h - 12);
        c.stroke();
        caption.textContent = 'a 100 MHz channel in a few very wide blocks, carried inside one beam aimed at you';
        return;
    }

    for (let i = 0; i < 20; i++) {
        const bh = 12 + ((i * 37) % 60);
        box(6 + i * ((w - 12) / 20), h - 14 - bh, (w - 12) / 20 - 3, bh, i % 4 === 0 ? '#bcc3f4' : null);
    }
    caption.textContent = 'subcarriers in an unlicensed channel, shared with everyone in range';
}
