import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, fitDistance, easing } from '../src/lib/math.js';

const FOV = 42;

test('clamp keeps values inside the range', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-5, 0, 10), 0);
    assert.equal(clamp(50, 0, 10), 10);
});

test('a tall narrow frame is limited by its width', () => {
    const tall = fitDistance(16, 12, FOV, 0.6);
    const wide = fitDistance(16, 12, FOV, 2.0);
    assert.ok(tall > wide, 'the narrow frame must sit further back');
});

test('a wide short frame is limited by its height', () => {
    const expected = 12 / 2 / Math.tan((FOV * Math.PI) / 360);
    assert.ok(Math.abs(fitDistance(2, 12, FOV, 4) - expected) < 1e-9);
});

test('a wider box never needs a closer camera', () => {
    let previous = 0;
    for (const width of [4, 8, 12, 16, 20]) {
        const distance = fitDistance(width, 12, FOV, 1);
        assert.ok(distance >= previous);
        previous = distance;
    }
});

test('easing stays between zero and one', () => {
    for (const dt of [0.001, 0.016, 0.05]) {
        const k = easing(dt);
        assert.ok(k > 0 && k < 1);
    }
});
