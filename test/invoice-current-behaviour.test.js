'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function assertInvoiceMatchesBilling(items, coupon) {
  const billed = pricing.computeTotals(items, coupon);
  const order = {
    items: items,
    coupon: coupon,
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    total: billed.total
  };
  const printed = invoice.computeInvoiceFigures(order);

  assert.equal(printed.subtotal, billed.subtotal);
  assert.equal(printed.discount, billed.discount);
  assert.equal(printed.tax, billed.tax);
  assert.equal(printed.cgst, billed.cgst);
  assert.equal(printed.sgst, billed.sgst);
  assert.equal(printed.total, billed.total);
  assert.equal(printed.rows.length, billed.lines.length);

  billed.lines.forEach(function (line, index) {
    assert.equal(printed.rows[index].gstPercent, line.gstPercent);
    assert.equal(printed.rows[index].lineTax, line.tax);
  });
}

test('Invoice uses the same HSN GST breakdown as billing', function () {
  const items = [
    { id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 100, qty: 2 }
  ];

  assertInvoiceMatchesBilling(items, '');
});

test('Invoice uses the same capped percent coupon and post-discount tax as billing', function () {
  const items = [
    { id: 2, sku: 'COFFEE-1', name: 'Coffee', hsn: '0901', price: 300, qty: 10 }
  ];

  assertInvoiceMatchesBilling(items, 'SAVE10');
});

test('Invoice does not apply a coupon that billing rejects as inactive', function () {
  const items = [
    { id: 3, sku: 'COFFEE-2', name: 'Coffee', hsn: '0901', price: 100, qty: 20 }
  ];

  assertInvoiceMatchesBilling(items, 'DIWALI20');
});

test('Invoice preserves recorded totals after a coupon becomes inactive', function () {
  const items = [
    { id: 4, sku: 'COFFEE-3', name: 'Coffee', hsn: '0901', price: 100, qty: 20 }
  ];
  const order = {
    items: items,
    coupon: 'DIWALI20',
    subtotal: 2000,
    discount: 250,
    tax: 315,
    total: 2065
  };
  const printed = invoice.computeInvoiceFigures(order);

  assert.equal(printed.discount, 250);
  assert.equal(printed.tax, 315);
  assert.equal(printed.cgst, 157.5);
  assert.equal(printed.sgst, 157.5);
  assert.equal(printed.rows[0].lineTax, 315);
  assert.equal(printed.total, 2065);
});
