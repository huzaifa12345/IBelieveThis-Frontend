import { gtinProperty, isValidGtinCheckDigit } from '../src/utils/productSchema.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// Known-valid GTIN-13 example (Wikipedia / GS1 samples often use 5901234123457)
assert(isValidGtinCheckDigit('5901234123457'), 'valid GTIN-13 should pass');
assert(gtinProperty('5901234123457')?.gtin13 === '5901234123457', 'emit gtin13');

assert(!isValidGtinCheckDigit('5901234123456'), 'bad check digit rejected');
assert(gtinProperty('5901234123456') === null, 'omit invalid check digit');

assert(gtinProperty('T-GL24MX') === null, 'alphanumeric barcode omitted');
assert(gtinProperty('123') === null, 'wrong length omitted');
assert(gtinProperty('') === null, 'empty omitted');

console.log('GTIN validation OK');
