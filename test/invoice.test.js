'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// The route persists price, qty, and HSN on order lines, but does not persist
// gstRate. Keep the property explicit and undefined to pin the fallback path.
function item(name, price, qty, hsn, gstRate) {
  return { id: name, name, sku: name, price, qty, hsn, gstRate };
}

function invoiceFigures(order) {
  const result = invoice.computeInvoiceFigures(order);
  return {
    subtotal: result.subtotal,
    discount: result.discount,
    tax: result.tax,
    cgst: result.cgst,
    sgst: result.sgst,
    total: result.total,
    rows: result.rows.map(({ hsn, gstPercent, line, lineTax }) => ({ hsn, gstPercent, line, lineTax }))
  };
}

function checkoutFigures(items, coupon) {
  const result = pricing.computeTotals(items, coupon);
  return {
    subtotal: result.subtotal,
    discount: result.discount,
    tax: result.tax,
    cgst: result.cgst,
    sgst: result.sgst,
    total: result.total
  };
}

test('CURRENT BEHAVIOUR: order #1001 invoice applies HSN 5% and 12% slabs without a coupon', () => {
  const items = [
    item('Rice', 200, 1, '1006', undefined),
    item('Ghee', 100, 1, '0405', undefined)
  ];
  const order = { id: 1001, coupon: '', items };

  const invoiceResult = invoiceFigures(order);
  const checkoutResult = checkoutFigures(items, order.coupon);

  assert.deepEqual(invoiceResult, {
    subtotal: 300,
    discount: 0,
    tax: 22,
    cgst: 11,
    sgst: 11,
    total: 322,
    rows: [
      { hsn: '1006', gstPercent: 5, line: 200, lineTax: 10 },
      { hsn: '0405', gstPercent: 12, line: 100, lineTax: 12 }
    ]
  });
  assert.deepEqual(checkoutResult, {
    subtotal: 300,
    discount: 0,
    tax: 22,
    cgst: 11,
    sgst: 11,
    total: 322
  });
});

test('CURRENT BEHAVIOUR: order #1002 invoice applies SAVE10 to subtotal before GST', () => {
  const items = [item('Tea', 600, 1, '0902', undefined)];
  const order = { id: 1002, coupon: 'SAVE10', items };

  const invoiceResult = invoiceFigures(order);
  const checkoutResult = checkoutFigures(items, order.coupon);

  assert.deepEqual(invoiceResult, {
    subtotal: 600,
    discount: 60,
    tax: 97.2,
    cgst: 48.6,
    sgst: 48.6,
    total: 637.2,
    rows: [{ hsn: '0902', gstPercent: 18, line: 600, lineTax: 97.2 }]
  });
  assert.deepEqual(checkoutResult, {
    subtotal: 600,
    discount: 60,
    tax: 97.2,
    cgst: 48.6,
    sgst: 48.6,
    total: 637.2
  });
});

test('CURRENT BEHAVIOUR: order #1004 invoice applies the SAVE10 cap on ₹2,240 before GST', () => {
  const items = [item('Syrup', 2240, 1, '2106', undefined)];
  const order = { id: 1004, coupon: 'SAVE10', items };

  const invoiceResult = invoiceFigures(order);
  const checkoutResult = checkoutFigures(items, order.coupon);

  assert.deepEqual(invoiceResult, {
    subtotal: 2240,
    discount: 150,
    tax: 376.2,
    cgst: 188.1,
    sgst: 188.1,
    total: 2466.2,
    rows: [{ hsn: '2106', gstPercent: 18, line: 2240, lineTax: 376.2 }]
  });
  assert.deepEqual(checkoutResult, {
    subtotal: 2240,
    discount: 150,
    tax: 376.2,
    cgst: 188.1,
    sgst: 188.1,
    total: 2466.2
  });
});

test('CURRENT BEHAVIOUR: order #1008 18% invoice GST matches checkout without a coupon', () => {
  const items = [item('Coffee', 1000, 1, '0901', undefined)];
  const order = { id: 1008, coupon: '', items };

  const invoiceResult = invoiceFigures(order);
  const checkoutResult = checkoutFigures(items, order.coupon);

  assert.deepEqual(invoiceResult, {
    subtotal: 1000,
    discount: 0,
    tax: 180,
    cgst: 90,
    sgst: 90,
    total: 1180,
    rows: [{ hsn: '0901', gstPercent: 18, line: 1000, lineTax: 180 }]
  });
  assert.deepEqual(checkoutResult, {
    subtotal: 1000,
    discount: 0,
    tax: 180,
    cgst: 90,
    sgst: 90,
    total: 1180
  });
});

test('correct behaviour: invoice matches checkout HSN GST and capped coupon', () => {
  const items = [
    item('Rice', 1600, 1, '1006', undefined),
    item('Ghee', 640, 1, '0405', undefined)
  ];
  const order = { id: 1004, coupon: 'SAVE10', items };
  const checkout = pricing.computeTotals(items, order.coupon);
  const invoiceResult = invoiceFigures(order);

  assert.deepEqual(invoiceResult, {
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
    rows: checkout.lines.map(({ hsn, gstPercent, gross, tax }) => ({
      hsn,
      gstPercent,
      line: gross,
      lineTax: tax
    }))
  });

  const html = invoice.render(order);
  assert.match(html, /<td class="r">5%<\/td>/);
  assert.match(html, /<td class="r">12%<\/td>/);
  assert.match(html, /<td>CGST<\/td><td class="r">₹73\.15<\/td>/);
  assert.match(html, /<td>SGST<\/td><td class="r">₹73\.15<\/td>/);
  assert.match(html, /₹2236\.30/);
});
