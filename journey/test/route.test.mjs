import test from 'node:test';
import assert from 'node:assert/strict';
import { routeFor, routeEnd, routeLength, serverDoor } from '../src/scene/route.js';
import { STOPS, SITE, WIRE_Y, stopAt, towerTop } from '../src/scene/layout.js';

const GENS = 6;

test('nothing travels before the message is sent', () => {
    assert.deepEqual(routeFor(0, 4), []);
});

test('every step after that has a route', () => {
    for (let step = 1; step < 7; step++) {
        for (let gen = 0; gen < GENS; gen++) {
            const route = routeFor(step, gen);
            assert.ok(route.length >= 2, `step ${step} on gen ${gen} needs at least two points`);
            assert.ok(routeLength(route) > 1, `step ${step} on gen ${gen} must cover some ground`);
        }
    }
});

test('every point is a real position', () => {
    for (let step = 1; step < 7; step++) {
        for (const p of routeFor(step, 4)) {
            for (const axis of ['x', 'y', 'z']) {
                assert.equal(typeof p[axis], 'number');
                assert.ok(Number.isFinite(p[axis]), `step ${step}: ${axis} is not finite`);
            }
        }
    }
});

test('a route ends where the camera is already framed', () => {
    for (let step = 1; step < 7; step++) {
        for (let gen = 0; gen < GENS; gen++) {
            const route = routeFor(step, gen);
            const last = route[route.length - 1];
            const end = routeEnd(step, gen);
            const gap = Math.hypot(last.x - end.x, last.y - end.y, last.z - end.z);
            assert.ok(gap < 0.001, `step ${step} on gen ${gen} ends ${gap.toFixed(2)} away from its end point`);
        }
    }
});

test('the legs join up: each route starts where the one before it ended', () => {
    for (let gen = 0; gen < GENS; gen++) {
        for (let step = 2; step < 7; step++) {
            const previous = routeFor(step - 1, gen);
            const current = routeFor(step, gen);
            const end = previous[previous.length - 1];
            const start = current[0];
            const gap = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
            assert.ok(gap < 1.6, `step ${step} on gen ${gen} starts ${gap.toFixed(2)} from where step ${step - 1} ended`);
        }
    }
});

test('the packet goes down the mast and along the wire, not through the air', () => {
    const route = routeFor(3, 4);
    const onWire = route.filter((p) => Math.abs(p.y - WIRE_Y) < 0.01);
    assert.ok(onWire.length >= 2, 'the backhaul leg should run along the wire');
    assert.ok(route.some((p) => Math.abs(p.x - SITE.tower) < 0.01), 'the leg should pass the mast');
});

test('the reply comes back to the phone', () => {
    const route = routeFor(6, 4);
    const last = route[route.length - 1];
    assert.ok(Math.abs(last.x - STOPS[0][0]) < 0.01, 'the reply ends at the phone');
});

test('the server door sits in front of the machine, not inside it', () => {
    for (let gen = 0; gen < GENS; gen++) {
        const door = serverDoor(gen);
        assert.ok(door.z > 1.5, 'in front of the rack face');
        assert.ok(door.x === SITE.server);
        assert.ok(door.y > 0.5 && door.y < 3, 'within the height of the machine');
    }
});

test('the server leg finishes at the door, everything else at its stop', () => {
    const door = serverDoor(3);
    const end = routeEnd(5, 3);
    assert.equal(end.x, door.x);
    assert.equal(end.y, door.y);
    assert.equal(end.z, door.z);
    assert.equal(routeEnd(4, 3).x, stopAt(4, 3).x);
});

test('the tower top follows the mast of each generation', () => {
    assert.ok(Math.abs(towerTop(0) - 5.7) < 1e-9);
    assert.ok(Math.abs(towerTop(5) - 1.9) < 1e-9);
});
