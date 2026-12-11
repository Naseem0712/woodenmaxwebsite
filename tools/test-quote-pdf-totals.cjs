/* Run with node --test tools/test-quote-pdf-totals.cjs (Poppler's pdftotext required). */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const pdf = require('../js/vendor/pdf-lib-1.17.1.min.js');

function fixture () {
  const window = {};
  const source = readFileSync(join(__dirname, '../js/allukraft-quote-pdf.js'), 'utf8');
  const logo = readFileSync(join(__dirname, '../images/allukraft-quote-logo.png'));
  new Function('window', 'fetch', source)(window, async () => ({
    ok: true, arrayBuffer: async () => logo.buffer.slice(logo.byteOffset, logo.byteOffset + logo.byteLength)
  }));
  return window.AlluKraftQuotePdf;
}
async function render (lines) {
  const result = await fixture().create({
    customer: { name: 'Demo Customer', address: 'Test Area', area: 'test area', district: 'Test City',
      city: 'Test City (123456)', pincode: '123456' },
    date: new Date('2026-12-11T06:00:00Z'),
    number: 'WMX/20261211/DEMO', lines
  }, pdf);
  assert.equal(result.filename, 'Demo Customer - WMX-20261211-DEMO.pdf');
  return execFileSync('pdftotext', ['-layout', '-', '-'], { input: Buffer.from(result.bytes), encoding: 'utf8' });
}
function line (name, amount, pending = false) {
  return { name, amount, pending, category: 'Aluminium Windows', qty: '1', area: '1000 × 900 mm',
    details: [{ label: 'Opening size', value: '1000 × 900 mm' }, { label: 'Quantity', value: '1' }] };
}
test('priced total including GST remains visible; no full total for unpriced configuration', async () => {
  const out = await render([line('Euro', 10624.29), line('3-track', 36337.68),
    line('4-track', 500, true), line('2-track', 27571.97)]);
  assert.match(out, /Priced items subtotal before GST: INR 74,533\.94/);
  assert.match(out, /GST \(18%\): INR 13,416\.11/);
  assert.match(out, /Total incl\. GST \(priced items only\): INR 87,950\.05/);
  assert.match(out, /Full project grand total: Pending/);
  assert.match(out, /Item 03 needs a confirmed price/);
  assert.doesNotMatch(out, /Grand total incl\. GST, before applicable freight/);
  assert.match(out, /Project \/ Site: Test Area, Test City, 123456/);
  assert.doesNotMatch(out, /Test City \(123456\)|Quantity:\s*1|Area \/ Size:/);
  assert.equal((out.match(/Opening size:\s+1000/g) || []).length, 4);
});
test('fully priced estimate shows the normal grand total', async () => {
  const out = await render([line('Euro', 10624.29)]);
  assert.match(out, /Grand total incl\. GST, before applicable freight: INR 12,536\.66/);
  assert.doesNotMatch(out, /grand total: Pending/i);
});
test('all pending does not show a misleading zero total', async () => {
  const out = await render([line('4-track', 0, true)]);
  assert.match(out, /Full project grand total: Pending/);
  assert.doesNotMatch(out, /INR 0\.00/);
});

test('real opening area prints separately including extended quantity area', async () => {
  const row = {
    ...line('Euro casement', 21248.58),
    qty: '2', area: '609.6 × 1219.2 mm', openingWidthMm: 609.6, openingHeightMm: 1219.2,
    details: [{label:'Opening size',value:'609.6 × 1219.2 mm'}, {label:'Quantity',value:'2'}]
  };
  const out = await render([row]);
  assert.match(out, /Opening size:\s+609\.6 × 1219\.2 mm/);
  assert.match(out, /Area per window:\s+8\.00 sq ft/);
  assert.match(out, /Total area:\s+16\.00 sq ft/);
  assert.doesNotMatch(out, /Area \/ Size:|Quantity:/);
  assert.match(out, /AMOUNT: INR 21,248\.58/);
});

test('all-export quote keeps matching local currency and excludes installation terms and domestic GST', async () => {
  const exportRow = {...line('Export window', 10000),serviceScope:'supply_only',localQuote:{currency:'AED',amount:2210.53}};
  const out = await render([exportRow, exportRow]);
  assert.match(out, /AMOUNT: AED 2,210\.53/);
  assert.match(out, /Export supply subtotal: AED 4,421\.06/);
  assert.match(out, /Installation outside India is not provided/);
  assert.match(out, /do not provide site installation outside India/);
  assert.doesNotMatch(out, /GST \(18%\)|upon installation/);
});
test('domestic and export prices never pretend to share one purchase total', async () => {
  const out = await render([line('Domestic', 10000),{...line('Export', 9000),serviceScope:'supply_only',localQuote:{currency:'AED',amount:2010}}]);
  assert.match(out, /Domestic subtotal incl. GST, before freight: INR 11,800\.00/);
  assert.match(out, /Export supply subtotal, before delivery and duties: INR 9,000\.00/);
  assert.doesNotMatch(out, /Grand total incl. GST/);
});
