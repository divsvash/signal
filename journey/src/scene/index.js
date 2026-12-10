/**
 * Boot: measure the container, wire the controls, then start the loop.
 * Import order matters only in that stage.js creates the canvas the world draws into.
 */
import { layout, isNarrow, resize, stage } from './stage.js';
import { setDistance } from './camera.js';
import { attachControls } from './camera.js';
import { initTour, setGen, goTo, pause } from './tour.js';
import { attachPanel } from './panel.js';
import { drawAir, airBox } from './air-diagram.js';
import { state } from './state.js';
import { start } from './loop.js';

const INITIAL_NARROW_DISTANCE = 44;
const INITIAL_WIDE_DISTANCE = 30;

layout();
setDistance(isNarrow() ? INITIAL_NARROW_DISTANCE : INITIAL_WIDE_DISTANCE);
initTour();
attachControls();
attachPanel(pause);

window.addEventListener('resize', () => {
    layout();
    if (!airBox.hidden) drawAir();
});
window.addEventListener('orientationchange', () => setTimeout(layout, 250));
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => layout());
if (window.ResizeObserver) {
    new ResizeObserver(() => {
        resize();
        if (!airBox.hidden) drawAir();
    }).observe(stage);
}
[80, 250, 600, 1200, 2200].forEach((delay) => setTimeout(layout, delay));

setGen(state.gen);
goTo(0, true);
start();
