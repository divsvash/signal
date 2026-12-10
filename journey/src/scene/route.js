/**
 * The path the packet takes at each step. Every leg follows the real
 * infrastructure, so the motion says what the step says: up the radio wave, onto
 * the mast, down it, along the wire, across the front of the core, past the
 * internet, into the server, and then all the way back.
 *
 * The last point of each leg is the stop the camera is already framed on, so a
 * route can change without moving the camera.
 */
import { SITE, WIRE_Y, FRONT_Z, stopAt, towerTop } from './layout.js';

const point = (x, y, z = 0) => ({ x, y, z });
const stop = (step, gen) => {
    const s = stopAt(step, gen);
    return point(s.x, s.y, s.z);
};

/** The front of the server, where the packet goes in and the reply comes out. */
export const serverDoor = (gen) => {
    const s = stopAt(5, gen);
    return point(s.x, s.y, s.z);
};

/** Where a leg finishes: the server leg ends at the machine's door. */
export function routeEnd(step, gen) {
    return step === 5 ? serverDoor(gen) : stop(step, gen);
}

export function routeFor(step, gen) {
    const top = towerTop(gen);

    switch (step) {
        /* up the radio wave, half way */
        case 1:
            return [
                stop(0, gen),
                point(-9.32, 4.6),
                point(-8.62, 5.8),
                point(-8.05, 5.55),
                stop(1, gen)
            ];
        /* the rest of the climb, onto the antenna */
        case 2:
            return [
                stop(1, gen),
                point(-7.0, 6.35),
                point(-6.28, top + 0.35),
                stop(2, gen)
            ];
        /* down the mast and away along the wire */
        case 3:
            return [
                stop(2, gen),
                point(SITE.tower, Math.max(3.0, top * 0.45)),
                point(SITE.tower, WIRE_Y),
                point(-4.4, WIRE_Y),
                stop(3, gen)
            ];
        /* up to the front of the core, where the routing happens */
        case 4:
            return [
                stop(3, gen),
                point(-2.9, 1.15, 0.9),
                point(-2.25, 1.5, 1.6),
                stop(4, gen)
            ];
        /* past the internet and into the server */
        case 5:
            return [
                stop(4, gen),
                point(1.2, 1.9, FRONT_Z),
                point(SITE.net, 2.15, FRONT_Z),
                point(6.6, 1.85, FRONT_Z),
                point(7.5, 1.7, FRONT_Z),
                routeEnd(5, gen)
            ];
        /* the reply: out of the server, back along the wire, up the mast, down the wave */
        case 6:
            return [
                routeEnd(5, gen),
                point(6.4, 1.7, FRONT_Z),
                point(SITE.net, 2.0, FRONT_Z),
                point(1.2, 1.35, 1.2),
                point(-2.4, WIRE_Y),
                point(SITE.tower, WIRE_Y),
                point(SITE.tower, Math.max(2.6, top - 0.6)),
                point(SITE.tower - 0.5, top + 0.4),
                point(-6.9, 5.4),
                point(-8.2, 4.45),
                stop(6, gen)
            ];
        /* nothing has been sent yet */
        default:
            return [];
    }
}

/** Total length of a route, in world units. */
export function routeLength(route) {
    let total = 0;
    for (let i = 1; i < route.length; i++) {
        total += Math.hypot(
            route[i].x - route[i - 1].x,
            route[i].y - route[i - 1].y,
            route[i].z - route[i - 1].z
        );
    }
    return total;
}
