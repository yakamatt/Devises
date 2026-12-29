// node test.mjs
import assert from 'node:assert/strict';
import { rows, crossRate, parseRate, cleanRates, formatSource, formatTarget } from './logic.js';

assert.deepEqual(rows(1), [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
assert.deepEqual(rows(2, 300).slice(0, 3), [300, 310, 320]);
assert.equal(rows(-2)[2], 0.03);
assert.equal(crossRate({ EUR: 1, USD: 1.25 }, 'USD', 'EUR'), 0.8);
assert.equal(crossRate(null, 'USD', 'EUR'), null);
assert.equal(parseRate(' 0,93635 '), 0.93635);
for (const bad of ['', '0', '-1', 'abc']) assert.equal(parseRate(bad), null);
assert.equal(cleanRates({ result: 'error' }), null);
assert.deepEqual(cleanRates({ result: 'success', rates: { EUR: 1, USD: 2, xx: 3, GBP: -1 } }), { EUR: 1, USD: 2 });
assert.equal(formatSource(1000), '1K');
assert.equal(formatSource(1100), '1,1K');
assert.equal(formatTarget(936.35), '936,35');
assert.equal(formatTarget(9.3635), '9,36');
assert.equal(formatTarget(0.0093635), '0,00936');
console.log('ok');
