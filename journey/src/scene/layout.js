/**
 * Where everything sits, in world units. Plain numbers only: no three.js, no DOM,
 * so the routes built from it can be tested without a browser.
 */
export const SITE = { phone: -9.8, tower: -5.8, core: 0.6, net: 4.4, server: 8.6 };

/** Mast height per generation; Wi-Fi is a router, not a mast. */
export const MAST_HEIGHT = [6.4, 8, 8.6, 9, 7.4, 2.6];

export const towerTop = (gen) => MAST_HEIGHT[gen] - 0.7;

/** The wired links run along this height. */
export const WIRE_Y = 0.55;

/** The packet travels in front of the buildings, so it is never hidden inside one. */
export const FRONT_Z = 1.9;

/**
 * Where the packet rests at each step; null means "on top of the tower".
 * The tower, core and server stops sit in front of their hardware, so the packet
 * stays visible next to the work it is doing instead of vanishing into it.
 */
export const STOPS = [
    [-9.02, 3.72, 0],
    [-7.6, 4.8, 0],
    [-5.8, null, 1.1],
    [-3.6, 0.9, 0],
    [-1.9, 1.6, FRONT_Z],
    [8.6, 2.05, FRONT_Z],
    [-9.02, 3.72, 0]
];

export const stopAt = (step, gen) => {
    const [x, y, z] = STOPS[step];
    return { x, y: y === null ? towerTop(gen) : y, z };
};
