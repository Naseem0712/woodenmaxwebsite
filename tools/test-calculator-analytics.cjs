const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function boot({ delayed = false } = {}) {
  const calls = [], timers = new Map();
  let nextTimer = 0;
  const gtag = (...args) => calls.push(args);
  const ctx = {
    location: {pathname: '/products/aluminium-windows/domal-window-price'},
    document: {addEventListener() {}},
    addEventListener() {},
    setTimeout: fn => timers.set(++nextTimer, fn) && nextTimer,
    clearTimeout: n => timers.delete(n),
    ...(delayed ? {} : {gtag})
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  const evaluate = () => vm.runInContext(read('js/analytics.js'), ctx);
  evaluate();
  return {ctx, calls, evaluate, flush: () => { for (const f of timers.values()) f(); timers.clear(); }};
}

test('PDF gate notify, download, and paid order notification never produce a lead', () => {
  const {ctx, calls} = boot();
  ctx.trackMobileLeadSubmit('export-pdf', 2, {}, 'weos');
  ctx.trackMobileLeadSubmit('order-booking', 2, {}, 'mixed');
  ctx.trackEstimatePdfDownload(2, 3000, 'weos');
  assert.deepEqual(calls.map(x => x[1]), ['calculator_pdf_download']);
  assert.equal(calls[0][2].calculator_source, 'weos');
});

test('distinct intentional successful requests each produce one lead; duplicate callbacks do not', () => {
  const {ctx, calls} = boot();
  const first = {};
  ctx.trackMobileLeadSubmit('exact', 2, first, 'mixed');
  ctx.trackMobileLeadSubmit('exact', 2, first, 'mixed');
  ctx.trackMobileLeadSubmit('exact', 2, {}, 'weos');
  const legacy = {};
  ctx.trackCalculatorFormSubmit('quote_request', true, legacy);
  ctx.trackCalculatorFormSubmit('quote_request', true, legacy);
  assert.deepEqual(calls.map(x => x[1]), ['calculator_mobile_submit','generate_lead','calculator_mobile_submit','generate_lead','calculator_quote_submit','generate_lead']);
  assert.deepEqual(calls.filter(x => x[1] === 'generate_lead').map(x => x[2].calculator_source), ['mixed','weos','legacy']);
  assert.equal(Object.keys(calls[1][2]).includes('requestToken'), false);
});

test('legacy and WEOS views/estimates are distinct; repeat renders/invalid results are ignored', () => {
  const {ctx, calls, flush, evaluate} = boot();
  ctx.trackCalculatorPageView('s29', 'Legacy Name');
  ctx.trackCalculatorPageView('s29', 'Different Name');
  ctx.trackMatchedCalculatorView('s29', 'S29');
  evaluate();
  ctx.trackMatchedCalculatorView('s29', 'S29');
  ctx.trackCalculatorCalculation(15000, 16, {glass:'6mm'}, 's29', '1');
  ctx.trackCalculatorCalculation(15000, 16, {glass:'6mm'}, 's29', '1');
  flush();
  ctx.trackCalculatorCalculation(15000, 16, {glass:'6mm'}, 's29', '1');
  flush();
  ctx.trackMatchedCalculatorCalculation({product_id:'s29', total_cost:15000, total_area:16, config_key:'A'});
  ctx.trackMatchedCalculatorCalculation({product_id:'s29', total_cost:15000, total_area:16, config_key:'A'});
  ctx.trackMatchedCalculatorCalculation({product_id:'s29', total_cost:0, total_area:16, config_key:'FAIL'});
  ctx.trackMatchedCalculatorCalculation({product_id:'s29', total_cost:15000, total_area:16, config_key:'B'});
  ctx.trackMatchedCalculatorCalculation({product_id:'s29', total_cost:15000, total_area:16, config_key:'A'});
  assert.deepEqual(calls.filter(x => x[1] === 'calculator_view').map(x => x[2].calculator_source), ['legacy','weos']);
  assert.deepEqual(calls.filter(x => x[1] === 'calculator_calculation').map(x => x[2].calculator_source), ['legacy','weos','weos','weos']);
  assert.equal(calls.some(x => 'config_key' in x[2]), false);
});

test('late Google tag still receives the canonical gtag event command', () => {
  const {ctx} = boot({delayed:true});
  ctx.trackEstimatePdfDownload(1, 1000, 'legacy');
  assert.equal(ctx.dataLayer.length, 1);
  assert.equal(ctx.dataLayer[0][0], 'event');
  assert.equal(ctx.dataLayer[0][1], 'calculator_pdf_download');
});

test('integration registers PDF tracking on the save link, not on opening the dialog or failed exports', () => {
  const source = read('js/calculator-mobile-ux.js');
  const start = source.indexOf('function openQuoteDownload');
  const end = source.indexOf('function downloadProjectQuote');
  assert.match(source.slice(start,end), /anchor\.addEventListener\('click', onDownload, \{once:true\}\)/);
  assert.match(source.slice(end), /openQuoteDownload\(result, function \(\) \{\s+try \{\s+if \(typeof window\.trackEstimatePdfDownload/);
  assert.match(source, /onSuccess: function \(\) \{\s+try \{\s+if \(intent === 'exact' && typeof window\.trackMobileLeadSubmit/);
  assert.doesNotMatch(source, /gtag\('event', 'estimate_pdf_download'/);
});
