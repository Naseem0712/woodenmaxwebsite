const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const quoteStore = require('../js/quote-store.js');
const script = fs.readFileSync('js/domal-weos-preview.js','utf8');

class El {
  constructor(value = '') { this.value = value; this.handlers = {}; this.children = []; this.hidden = false; }
  addEventListener(k, fn) { this.handlers[k] = fn; }
  removeAttribute(k) { delete this[k]; }
  replaceChildren() { this.children = []; }
  setAttribute(k,v) { this[k] = v; }
  append(...els) { this.children.push(...els); }
}
function fixture(isGuide = false) {
  const fields = {
    width: new El('1524'), height: new El('1219.2'), qty: new El('2'), market: new El('IN'),
    glass: new El('6mm_toughened'), finish: new El('black')
  };
  fields.market.selectedOptions = [{textContent:'India · INR'}];
  fields.glass.selectedOptions = [{textContent:'6 mm clear toughened'}];
  fields.finish.selectedOptions = [{textContent:'Matte black'}];
  const selectors = {};
  ['form','img','[data-window-quote]','[data-add-estimate]','[data-package-amount]',
    '[data-market-amount]','[data-estimate-items]','[data-estimate-status]',
    '[data-estimate-quote]','.domal-live-status'].forEach(x => selectors[x] = new El());
  const form = selectors.form;
  form.elements = { namedItem:k => fields[k] };
  form.checkValidity = () => Number(fields.width.value) > 0;
  const root = new El();
  root.dataset = { page: isGuide ? undefined : 'domal-window-price',
    series:'27mm_domal', tracks:isGuide ? '4':'2', quote:'https://wa.me/123?text=Fixture', productName:'Fixture Window' };
  root.querySelector = k => selectors[k]; root.querySelectorAll = () => []; root.closest=()=>null; root.id='domal-weos-preview';
  const data = {};
  quoteStore.__useMemoryBackend();
  quoteStore.__reset();
  quoteStore.add({ productName:'Existing pergola', exactAmount:8000, amount:'₹8,000' });
  const requests = [];
  const sandbox = {
    document: {getElementById:()=>isGuide?null:root,querySelector:()=>root,createElement:()=>new El(),addEventListener(){}},
    location:{origin:'https://woodenmax.in'},
    window:{WoodenMaxQuoteStore:quoteStore,addEventListener(){},woodenMaxWindowMarketAmount:async () => 'AED 99'},
    localStorage:{getItem:k=>data[k],setItem:(k,v)=>data[k]=v},
    URL:Object.assign(URL,{createObjectURL:()=>'blob:fixture',revokeObjectURL(){}}),
    fetch:async (url,o)=>{
      const x=JSON.parse(o.body); requests.push(x);
      return {ok:true,json:async()=>({product:'27mm_domal',widthMm:x.width,heightMm:x.height,quantity:x.qty,trackCount:2,glassShutters:2,meshShutters:0,glass:x.glass,finish:x.finish,priceBasis:'indicative',previewSvg:'<svg/>',priceBeforeGst:{lineTotal:2500.26}})};
    },
    Blob, AbortController, Intl, Event, TextEncoder, btoa,
    setTimeout:(f,t)=>t===250?setTimeout(f,0):0, clearTimeout
  };
  vm.runInNewContext(script,sandbox);
  return { fields,selectors,form,requests,cart:quoteStore };
}
const tick = () => new Promise(r => setTimeout(r, 15));
test('verified per-package total is copied exactly; currency display never overwrites INR', async () => {
  const a=fixture();
  await tick();
  assert.match(a.selectors['[data-package-amount]'].textContent,/2,500\.26/);
  a.fields.market.value='AE';
  a.form.handlers.input({target:a.fields.market});
  await tick();
  assert.match(a.selectors['[data-market-amount]'].textContent,/AED 99/);
  a.selectors['[data-add-estimate]'].handlers.click();
  assert.equal(a.cart.list()[1].exactAmount,2500.26);
  assert.equal(a.cart.list()[0].exactAmount,8000);
  assert.match(a.cart.list()[1].weosWindow.drawing,/^data:image\/svg\+xml;base64,/);
  assert.equal(a.requests.length,1);
});
test('wood and unverified glass are saved as selected without leaking base price', async () => {
  const a=fixture();
  await tick();
  a.fields.glass.value='dgu_5_8_5'; a.fields.glass.selectedOptions=[{textContent:'DGU · request specification'}];
  a.fields.finish.value='teak'; a.fields.finish.selectedOptions=[{textContent:'Wood-grain teak'}];
  a.form.handlers.input({target:a.fields.glass});
  await tick();
  a.selectors['[data-add-estimate]'].handlers.click();
  const x=a.cart.list()[1];
  assert.equal(x.amount,'Price pending');
  assert.match(JSON.stringify(x.details),/DGU.*Wood-grain teak/);
  assert.match(a.selectors['[data-package-amount]'].textContent,/confirmation required/i);
  assert.equal(x.weosWindow.basis,'pending');
});
test('four-track request saves a draft without calling the old 2/3-track preview', () => {
  const a=fixture(true); a.selectors['[data-add-estimate]'].handlers.click();
  const x=a.cart.list()[1];
  assert.match(JSON.stringify(x.details),/4-track/); assert.equal(x.weosWindow.basis,'pending'); assert.equal(a.requests.length,0);
});
