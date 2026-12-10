import test from 'node:test';
import assert from 'node:assert/strict';
import { GENS } from '../src/content/generations.js';
import { INSIDE, insideFor } from '../src/content/inside.js';

test('there is a depth panel for every stop', () => {
    assert.equal(INSIDE.length, 7);
    for (const entry of INSIDE) {
        assert.equal(typeof entry.sub, 'function');
        assert.equal(typeof entry.blocks, 'function');
    }
});

test('every panel renders for every generation', () => {
    for (let gen = 0; gen < GENS.length; gen++) {
        for (const [step, entry] of INSIDE.entries()) {
            const where = `step ${step + 1} on ${GENS[gen].k}`;
            const sub = entry.sub(GENS[gen], gen);
            assert.ok(typeof sub === 'string' && sub.length > 10, `${where}: sub`);

            const blocks = entry.blocks(GENS[gen], gen);
            assert.ok(Array.isArray(blocks) && blocks.length >= 3, `${where}: needs at least three blocks`);

            for (const block of blocks) {
                assert.ok(typeof block.n === 'string' && block.n.length > 0, `${where}: block name`);
                assert.ok(typeof block.t === 'string' && block.t.length > 20, `${where}: ${block.n} text`);
                const value = Array.isArray(block.v) ? block.v[gen] : block.v;
                assert.ok(typeof value === 'string' && value.length > 0, `${where}: ${block.n} value`);
                if (block.rows !== undefined && block.rows !== null) {
                    assert.ok(Array.isArray(block.rows) && block.rows.length > 0, `${where}: ${block.n} rows`);
                    for (const row of block.rows) assert.equal(typeof row, 'string');
                }
            }
        }
    }
});

test('the resolved panel hands the renderer plain strings', () => {
    for (let gen = 0; gen < GENS.length; gen++) {
        for (let step = 0; step < INSIDE.length; step++) {
            const panel = insideFor(step, gen);
            assert.ok(panel.sub.length > 0);
            for (const block of panel.blocks) {
                assert.equal(typeof block.v, 'string', `step ${step + 1} on ${GENS[gen].k}: value must be a string`);
                assert.ok(block.v.length > 0);
                assert.equal(typeof block.t, 'string');
                assert.ok(block.rows === null || Array.isArray(block.rows));
            }
        }
    }
});

test('an unknown step is an error rather than an empty panel', () => {
    assert.throws(() => insideFor(9, 0), /no depth panel/);
});
