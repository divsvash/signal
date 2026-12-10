import test from 'node:test';
import assert from 'node:assert/strict';
import { GENS } from '../src/content/generations.js';
import { STEPS } from '../src/content/steps.js';

const GENS_COUNT = GENS.length;

test('every generation carries the facts the card and the diagram need', () => {
    assert.equal(GENS_COUNT, 6);
    for (const gen of GENS) {
        for (const key of ['k', 'name', 'era', 'air', 'access', 'bw', 'rate', 'lat', 'note', 'tag']) {
            assert.equal(typeof gen[key], 'string', `${gen.k} is missing ${key}`);
            assert.ok(gen[key].length > 0, `${gen.k} has an empty ${key}`);
        }
    }
});

test('each generation says what the air is doing, in its own words', () => {
    const tags = GENS.map((gen) => gen.tag);
    assert.equal(new Set(tags).size, GENS_COUNT, 'two generations share the same air tag');
    for (const tag of tags) assert.ok(tag.length > 8, `the tag "${tag}" is too short to say anything`);
});

test('the journey has seven stops', () => {
    assert.equal(STEPS.length, 7);
    for (const step of STEPS) {
        assert.equal(typeof step.title, 'string');
        assert.equal(typeof step.body, 'function');
        assert.equal(typeof step.hdr, 'function');
    }
});

test('every step reads correctly for every generation', () => {
    for (let gen = 0; gen < GENS_COUNT; gen++) {
        for (const [i, step] of STEPS.entries()) {
            const body = step.body(GENS[gen], gen);
            assert.equal(typeof body, 'string', `step ${i} body for ${GENS[gen].k}`);
            assert.ok(body.length > 20, `step ${i} body for ${GENS[gen].k} is too short`);

            const rows = step.hdr(GENS[gen], gen);
            assert.equal(rows.length, 3, `step ${i} for ${GENS[gen].k} should have three rows`);
            for (const [key, value] of rows) {
                assert.equal(typeof key, 'string');
                assert.equal(typeof value, 'string');
                assert.ok(key.length > 0 && value.length > 0, `step ${i} for ${GENS[gen].k} has an empty row`);
            }
        }
    }
});

test('each generation draws a different shape of air', () => {
    const shapes = GENS.map((gen) => gen.shape);
    for (const shape of shapes) assert.equal(typeof shape, 'string', 'every generation needs a shape');
    assert.equal(new Set(shapes).size, GENS_COUNT, 'two generations draw the same air');
    const known = new Set(['wave', 'slots', 'band', 'lanes', 'beam', 'shared']);
    for (const shape of shapes) assert.ok(known.has(shape), `air.js has no rig for "${shape}"`);
});
