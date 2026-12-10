import test from 'node:test';
import assert from 'node:assert/strict';
import { MESSAGE, MESSAGE_BYTES, byteLength } from '../src/lib/text.js';

test('the message is 31 bytes, which is what the card claims', () => {
    assert.equal(MESSAGE, 'hi this is how a packet travels');
    assert.equal(MESSAGE_BYTES, 31);
    assert.equal(byteLength('hi'), 2);
});

test('bytes are counted as UTF-8, not characters', () => {
    assert.equal(byteLength('é'), 2);
    assert.equal(byteLength('hi'), 'hi'.length);
});
