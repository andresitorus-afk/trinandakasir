import assert from 'node:assert/strict';
import { generateLicenseKey, isValidKeyFormat, normalizeKey } from '../lib/license';
import { isPaidStatus } from '../lib/orders';
import { saleReceiptHtml, shiftSlipHtml } from '../lib/receipt';

const key = generateLicenseKey('material');
assert.match(key, /^TRN8-MAT\d-\d{4}-[A-Z0-9]{4}$/);
assert.equal(key.replace(/-/g, '').length, 16);
assert.ok(isValidKeyFormat(key));
assert.ok(isValidKeyFormat(` ${key.toLowerCase()} `));
assert.equal(normalizeKey(` ${key.toLowerCase()} `), key);
assert.ok(isValidKeyFormat(generateLicenseKey('bengkel')));
assert.ok(isValidKeyFormat(generateLicenseKey('apotek')));
assert.ok(!isValidKeyFormat('TRN8-MAT7-9921'));
assert.equal(new Set(Array.from({ length: 50 }, () => generateLicenseKey('material'))).size, 50);

assert.equal(isPaidStatus('settlement'), true);
assert.equal(isPaidStatus('capture', 'accept'), true);
assert.equal(isPaidStatus('capture', 'challenge'), false);
assert.equal(isPaidStatus('pending'), false);

const receipt = saleReceiptHtml({
  storeName: 'Toko <Jaya>',
  variantName: 'Material',
  invoiceNo: 'INV-MAT-261223-0001',
  date: '2026-12-23T07:00:00.000Z',
  cashier: 'Rina',
  items: [{ name: 'Semen', qty: 2, unit: 'Sak', price: 65000, total: 130000 }],
  subtotal: 130000,
  vat: 14300,
  total: 144300,
  paid: 150000,
  change: 5700,
  isCredit: false,
  method: 'Tunai',
});
assert.ok(receipt.includes('--- POS powered by Trinanda ---'));
assert.ok(receipt.includes('Toko &lt;Jaya&gt;'));
assert.ok(receipt.includes('Rp 144.300'));
assert.ok(receipt.includes('Kembali'));

const creditReceipt = saleReceiptHtml({
  storeName: 'Toko Jaya',
  variantName: 'Material',
  invoiceNo: 'INV-MAT-261223-0002',
  date: '2026-12-23T07:00:00.000Z',
  cashier: 'Rina',
  customer: 'Kontraktor A',
  items: [],
  subtotal: 10000,
  vat: 0,
  total: 10000,
  paid: 0,
  change: 0,
  isCredit: true,
  method: 'Piutang',
});
assert.ok(creditReceipt.includes('PIUTANG'));
assert.ok(!creditReceipt.includes('Kembali'));

const slip = shiftSlipHtml({
  storeName: 'Toko Jaya',
  variantName: 'Bengkel',
  shiftNo: 'SHF-BKS-261223-1234',
  date: '2026-12-23T07:00:00.000Z',
  cashier: 'Rina',
  cashierRole: 'Kasir Senior',
  cashFloat: 150000,
});
assert.ok(slip.includes('SLIP BUKA SHIFT'));
assert.ok(slip.includes('Kasir') && slip.includes('Supervisor'));
assert.ok(slip.includes('--- POS powered by Trinanda ---'));

console.log('ALL CHECKS PASSED');
