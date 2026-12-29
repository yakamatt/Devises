// node test.mjs
import assert from 'node:assert/strict';
import { rows, crossRate, parseRate, calc, cleanRates, formatSource, formatTarget, formatField, group } from './logic.js';

assert.deepEqual(rows(1), [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
assert.deepEqual(rows(2, 300).slice(0, 3), [300, 310, 320]);
assert.equal(rows(-2)[2], 0.03);
assert.equal(crossRate({ EUR: 1, USD: 1.25 }, 'USD', 'EUR'), 0.8);
assert.equal(crossRate(null, 'USD', 'EUR'), null);
assert.equal(parseRate(' 0,93635 '), 0.93635);
for (const bad of ['', '0', '-1', 'abc']) assert.equal(parseRate(bad), null);
assert.equal(calc('12,5+3×2'), 18.5);
assert.equal(calc('100−10÷4'), 97.5);
assert.equal(calc('0,1+0,2'), 0.3);
assert.equal(calc('45+'), 45);
for (const bad of ['', '+', '5−9', '1÷0', '2++3', '1,2,3', 'alert(1)']) assert.equal(calc(bad), null, bad);
assert.equal(cleanRates({ result: 'error' }), null);
assert.deepEqual(cleanRates({ result: 'success', rates: { EUR: 1, USD: 2, xx: 3, GBP: -1 } }), { EUR: 1, USD: 2 });
assert.equal(formatSource(1000), '1K');
assert.equal(formatSource(1100), '1,1K');
assert.equal(formatTarget(936.35), '936,35');
assert.equal(formatTarget(9.3635), '9,36');
assert.equal(formatTarget(0.0093635), '0,00936');
assert.equal(formatField(1234567.891), '1\u202f234\u202f567,89');
assert.equal(group('100000+2500,12345'), '100\u202f000+2\u202f500,12345');
assert.equal(group('10\u202f0000'), '100\u202f000');
assert.equal(calc(formatField(1234567.891)), 1234567.89);
console.log('ok');
