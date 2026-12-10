/**
 * Everything that exists in the 3D scene: the sites, the person, the tower that is
 * rebuilt per generation, the packet, and the radio wave above the air path.
 */
import * as THREE from 'three';
import { scene } from './stage.js';
import { state } from './state.js';
import { BLUE, LIGHT, MID, PALE, SOFT, face, lineMat, addBox, addCyl, addSlab, addLink } from './primitives.js';
import { MAST_HEIGHT, SITE as SITE_X, STOPS as STOP_NUMBERS, towerTop, stopAt } from './layout.js';
import { airGroup } from './air.js';

/** The sites on the ground. The numbers live in layout.js, shared with the routes. */
export const SITE = {
    phone: new THREE.Vector3(SITE_X.phone, 0, 0),
    tower: new THREE.Vector3(SITE_X.tower, 0, 0),
    core: new THREE.Vector3(SITE_X.core, 0, 0),
    net: new THREE.Vector3(SITE_X.net, 0, 0),
    server: new THREE.Vector3(SITE_X.server, 0, 0)
};

/** Where the packet rests at each of the seven steps; the camera frames these. */
export const STOPS = STOP_NUMBERS.map((_, step) => {
    const s = stopAt(step, state.gen);
    return new THREE.Vector3(s.x, s.y, s.z);
});

export const root = new THREE.Group();
scene.add(root);

export const world = new THREE.Group();
root.add(world);

/* the hop between the handset and the antenna: air.js owns everything about it */
world.add(airGroup);

/* ground under each site */
addSlab(world, 3.6, 3.6, SITE.phone.x, SITE.phone.z);
addSlab(world, 3.4, 3.6, SITE.tower.x, SITE.tower.z);
addSlab(world, 5.2, 3.8, SITE.core.x, SITE.core.z);
addSlab(world, 3.4, 3.6, SITE.server.x, SITE.server.z);

/* the person holding the phone, and the shapes that make them talk */
export const personMouth = new THREE.Group();
export const soundArcs = [];

(function buildPerson() {
    const g = new THREE.Group();
    g.position.set(SITE.phone.x, 0, SITE.phone.z);
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

    addLink(g, V(-0.15, 1.55), V(-0.33, 0.1, 0.02), 0.085);
    addLink(g, V(0.15, 1.55), V(0.33, 0.1, 0.02), 0.085);
    addBox(g, 0.36, 0.1, 0.24, -0.42, 0.05, 0.06);
    addBox(g, 0.36, 0.1, 0.24, 0.42, 0.05, 0.06);
    addLink(g, V(0, 1.5), V(0, 2.5), 0.135);
    addLink(g, V(-0.16, 2.4), V(-0.5, 1.98, 0.02), 0.072);
    addLink(g, V(-0.5, 1.98, 0.02), V(-0.58, 1.5, 0.02), 0.072);
    addLink(g, V(0.16, 2.4), V(0.5, 2.32, 0.02), 0.072);
    addLink(g, V(0.5, 2.32, 0.02), V(0.47, 2.88, 0.05), 0.072);

    const headGeo = new THREE.CircleGeometry(0.45, 30);
    const head = new THREE.Mesh(headGeo, face(0xffffff));
    head.position.set(0, 3.08, 0.02);
    head.add(new THREE.LineSegments(new THREE.EdgesGeometry(headGeo), lineMat));
    g.add(head);

    [-0.15, 0.15].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.CircleGeometry(0.052, 10), face(BLUE));
        eye.position.set(x, 3.16, 0.06);
        g.add(eye);
    });

    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.145, 16), face(BLUE));
    mouth.position.set(0, 2.93, 0.06);
    mouth.scale.set(1, 0.35, 1);
    personMouth.add(mouth);
    g.add(personMouth);

    /* the handset at the ear */
    addBox(g, 0.2, 0.42, 0.07, 0.5, 2.95, 0.1, -0.12, SOFT);
    addBox(g, 0.13, 0.3, 0.02, 0.5, 2.95, 0.15, -0.12);

    /* three arcs leaving the mouth: the visible sign that they are talking */
    for (let i = 0; i < 3; i++) {
        const curve = new THREE.EllipseCurve(0, 0, 0.3, 0.3, Math.PI * 0.62, Math.PI * 1.38, false, 0);
        const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(18).map((p) => new THREE.Vector3(p.x, p.y, 0)));
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0 }));
        line.position.set(-0.62, 2.94, 0.12);
        g.add(line);
        soundArcs.push(line);
    }

    g.scale.setScalar(1.15);
    world.add(g);
})();

/* two houses for scale */
(function buildHouses() {
    const g = new THREE.Group();
    g.position.set(-12.2, 0, -2.8);
    addBox(g, 1.9, 1.3, 1.5, 0, 0.65, 0);
    addBox(g, 1.1, 0.7, 0.05, 0.35, 0.75, 0.76);
    const second = new THREE.Group();
    second.position.set(2.4, 0, -1.2);
    addBox(second, 1.4, 1.0, 1.2, 0, 0.5, 0);
    addBox(second, 0.5, 0.5, 0.05, 0.2, 0.6, 0.62);
    g.add(second);
    world.add(g);
})();

/* the tower, rebuilt whenever the generation changes */
const towerGroup = new THREE.Group();

/** The antenna panels of the current generation: they light when the signal arrives. */
export const towerPanels = [];
/** The front windows of the core: they light in turn while it routes. */
export const corePanels = [];
towerGroup.position.set(SITE.tower.x, 0, SITE.tower.z);
world.add(towerGroup);

export const towerTopY = () => towerTop(state.gen);

export function buildTower() {
    while (towerGroup.children.length) towerGroup.remove(towerGroup.children[0]);
    towerPanels.length = 0;
    const g = towerGroup;
    const gen = state.gen;

    if (gen === 5) {
        /* Wi-Fi: a router on a shelf instead of a mast */
        addBox(g, 2.0, 0.16, 1.3, 0, 0.9, 0);
        [-0.85, 0.85].forEach((x) => [-0.45, 0.45].forEach((z) => addBox(g, 0.09, 0.75, 0.09, x, 0.45, z)));
        addBox(g, 1.3, 0.22, 0.75, 0, 1.06, 0, 0, SOFT);
        [-0.4, 0, 0.4].forEach((x) => towerPanels.push(addCyl(g, 0.035, 0.035, 0.9, x, 1.6, -0.3, 8)));
        for (let i = 0; i < 4; i++) addBox(g, 0.08, 0.04, 0.03, -0.35 + i * 0.24, 1.12, 0.39);
        return;
    }

    const H = MAST_HEIGHT[gen];
    addCyl(g, 0.16, 0.34, H, 0, H / 2, 0, 12);
    for (let i = 1; i <= 3; i++) addCyl(g, 0.04, 0.04, 1.5, 0, (H / 3.4) * i, 0, 4);

    const top = H - 0.4;
    const panels = gen === 0 ? 1 : gen === 1 ? 2 : 3;

    /* an LTE or 5G sector antenna is an array of small elements, and that shows on the
       panel itself: three rows of elements on LTE, five on 5G */
    const arrayCols = gen === 3 ? 3 : gen === 4 ? 4 : 0;
    const arrayRows = gen === 4 ? 5 : 3;
    const elementSize = gen === 4 ? 0.06 : 0.09;

    for (let i = 0; i < panels; i++) {
        const angle = (i / panels) * Math.PI * 2;
        const panel = addBox(g, 0.5, 1.5, 0.14, Math.cos(angle) * 0.5, top - 0.4, Math.sin(angle) * 0.5, -angle + Math.PI / 2);
        towerPanels.push(panel);
        if (!arrayCols) continue;
        for (let r = 0; r < arrayRows; r++) {
            for (let c = 0; c < arrayCols; c++) {
                addBox(
                    panel,
                    elementSize, elementSize, 0.02,
                    (c - (arrayCols - 1) / 2) * 0.13,
                    (r - (arrayRows - 1) / 2) * 0.3,
                    0.08,
                    0,
                    MID
                );
            }
        }
    }
    addCyl(g, 0.04, 0.04, 1.1, 0, H + 0.35, 0, 6);

    /* microwave backhaul dish from 2G on */
    if (gen >= 1) {
        const dish = addCyl(g, 0.52, 0.52, 0.12, 0.7, top - 1.5, 0, 14);
        dish.rotation.z = Math.PI / 2;
        addBox(g, 0.5, 0.1, 0.1, 0.4, top - 1.5, 0);
    }

    /* 3G hangs its radio unit on the mast, under the antennas */
    if (gen === 2) addCyl(g, 0.32, 0.32, 0.46, 0, top - 2.0, 0, 12);

    /* LTE keeps its baseband in a cabinet at the foot of the mast */
    if (gen === 3) {
        addBox(g, 1.1, 1.2, 0.7, 1.25, 0.6, 1.1);
        for (let i = 0; i < 3; i++) addBox(g, 0.86, 0.09, 0.03, 1.25, 0.36 + i * 0.3, 1.47, 0, PALE);
    }

    /* small cells on the site from 4G on; 5G adds a second one with a mmWave panel */
    if (gen >= 3) {
        addBox(g, 0.9, 0.7, 0.9, -1.5, 0.35, 1.4, 0, SOFT);
        addCyl(g, 0.03, 0.03, 1.4, -1.5, 1.1, 1.4, 6);
    }
    if (gen === 4) {
        addBox(g, 0.8, 0.6, 0.8, 1.7, 0.3, -1.3, 0, SOFT);
        addCyl(g, 0.03, 0.03, 1.2, 1.7, 1.0, -1.3, 6);
        addBox(g, 0.3, 0.5, 0.12, 1.7, 1.75, -1.3, 0, MID);
    }
}

/* core network */
(function buildCore() {
    const g = new THREE.Group();
    g.position.set(SITE.core.x, 0, SITE.core.z);
    addBox(g, 4.0, 2.7, 3.0, 0, 1.35, 0);
    addBox(g, 4.3, 0.16, 3.3, 0, 2.7, 0, 0, PALE);
    for (let i = 0; i < 5; i++) {
        corePanels.push(addBox(g, 0.54, 0.85, 0.05, -1.5 + i * 0.75, 1.7, 1.53, 0, SOFT));
        addBox(g, 0.54, 0.45, 0.05, -1.5 + i * 0.75, 0.6, 1.53, 0, SOFT);
    }
    addBox(g, 0.85, 1.9, 0.85, 1.9, 0.95, -0.5);
    world.add(g);
})();

/* the internet */
export const cloud = new THREE.Group();
cloud.position.set(SITE.net.x, 4.4, 0);
(function buildGlobe() {
    cloud.add(new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 8), new THREE.MeshBasicMaterial({ color: LIGHT, wireframe: true })));
    [0, Math.PI / 3, -Math.PI / 3].forEach((tilt) => {
        const points = [];
        for (let i = 0; i <= 72; i++) {
            const t = (i / 72) * Math.PI * 2;
            points.push(new THREE.Vector3(Math.cos(t) * 2.34, 0, Math.sin(t) * 2.34));
        }
        const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(points),
            new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.45 })
        );
        line.rotation.z = tilt;
        cloud.add(line);
    });
})();
world.add(cloud);

/* server */
export const serverRacks = [];

(function buildServer() {
    const g = new THREE.Group();
    g.position.set(SITE.server.x, 0, SITE.server.z);
    addBox(g, 2.9, 3.0, 2.7, 0, 1.5, 0);
    addBox(g, 3.2, 0.16, 3.0, 0, 3.0, 0, 0, PALE);
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 3; col++) {
            const base = row === 1 && col === 2 ? MID : SOFT;
            const rack = addBox(g, 0.84, 0.34, 0.05, -0.98 + col * 0.98, 0.5 + row * 0.72, 1.53, 0, base);
            serverRacks.push({ rack, base, order: row * 3 + col });
        }
    }
    world.add(g);
})();

const RACK_BASE = new THREE.Color(SOFT);
const RACK_LIT = new THREE.Color(MID);
const RACK_HOT = new THREE.Color(BLUE);
const rackColor = new THREE.Color();

/**
 * The work the server does: the racks light one after another, and the light
 * runs across the front of the machine while the packet is inside.
 */
export function updateServerWork(time, working) {
    for (const { rack, base, order } of serverRacks) {
        if (!working) {
            rack.material.color.setHex(base);
            continue;
        }
        const phase = Math.sin(time * 3.4 - order * 0.42);
        const level = Math.max(0, phase);
        rackColor.copy(base === SOFT ? RACK_BASE : RACK_LIT).lerp(base === SOFT ? RACK_LIT : RACK_HOT, level * 0.85);
        rack.material.color.copy(rackColor);
    }
}

const SITE_LIT = new THREE.Color(MID);
const SITE_HOT = new THREE.Color(BLUE);
const siteColor = new THREE.Color();
const siteBase = new THREE.Color();

/** A row of panels lights in turn, so you can see the work moving across them. */
function lightPanels(panels, time, active, speed) {
    panels.forEach((panel, i) => {
        /* the colour it was built with is the colour it goes back to */
        if (panel.userData.base === undefined) panel.userData.base = panel.material.color.getHex();
        if (!active) {
            panel.material.color.setHex(panel.userData.base);
            return;
        }
        const level = Math.max(0, Math.sin(time * speed - i * 0.5));
        siteBase.setHex(panel.userData.base);
        siteColor.copy(siteBase).lerp(SITE_LIT, level).lerp(SITE_HOT, level * 0.4);
        panel.material.color.copy(siteColor);
    });
}

/**
 * Where the work is happening on this step: the antenna takes the signal at the
 * tower step, the core's front panels light in turn while it routes.
 */
export function updateSiteWork(time, step) {
    lightPanels(towerPanels, time, step === 2, 2.8);
    lightPanels(corePanels, time, step === 4, 2.2);
}

/* the wired path: tower -> core -> internet -> server */
(function buildLinks() {
    const links = new THREE.Group();
    addLink(links, new THREE.Vector3(SITE.tower.x + 0.35, 0.5, 0), new THREE.Vector3(SITE.core.x - 2.0, 0.5, 0), 0.09);
    addLink(links, new THREE.Vector3(SITE.core.x + 2.0, 0.5, 0), new THREE.Vector3(SITE.net.x - 1.0, 0.5, 0), 0.09);
    addLink(links, new THREE.Vector3(SITE.net.x + 1.2, 0.5, 0), new THREE.Vector3(SITE.server.x - 1.4, 0.5, 0), 0.09);
    world.add(links);
})();

/* the packet itself lives in packet.js: it owns the route and the trail */
