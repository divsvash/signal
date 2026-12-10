/** One animation frame: the packet, the server's work, the person, camera and labels. */
import { renderer, scene, camera } from './stage.js';
import { state } from './state.js';
import { personMouth, soundArcs, updateServerWork, updateSiteWork } from './world.js';
import { updateWave, setAirDim } from './air.js';
import { update as updatePacket } from './packet.js';
import { update as updateCamera } from './camera.js';
import { updateLabels } from './labels.js';
import { setProgress } from './card.js';
import { goTo } from './tour.js';

/** The server answers at this stop: that is when its racks are working. */
const SERVER_STEP = 5;

let lastTime = performance.now();
let elapsed = 0;

function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    if (state.playing) {
        state.clock += dt;
        if (state.clock >= state.stepSeconds) goTo(state.step + 1);
    }
    setProgress(state.clock / state.stepSeconds);

    /* the packet travels its route for this step, then rests and bobs */
    const working = state.step === SERVER_STEP;
    updatePacket(dt, elapsed, working);
    updateServerWork(elapsed, working);
    updateSiteWork(elapsed, state.step);

    /* nothing is on the air at the first stop: the hop is drawn, but dimmed */
    setAirDim(state.step === 0 ? 0.45 : 1);
    updateWave(elapsed);

    /* the person is talking: mouth opens, sound arcs leave the mouth */
    personMouth.scale.y = 0.3 + 0.9 * Math.abs(Math.sin(elapsed * 6.5));
    soundArcs.forEach((arc, i) => {
        const phase = (elapsed * 1.45 + i * 0.33) % 1;
        const scale = 0.55 + phase * 1.15;
        arc.scale.set(scale, scale, 1);
        arc.material.opacity = Math.sin(phase * Math.PI) * 0.8;
    });

    updateCamera(dt);
    renderer.render(scene, camera);
    updateLabels();

    requestAnimationFrame(frame);
}

export function start() {
    requestAnimationFrame(frame);
}
