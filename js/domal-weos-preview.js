(() => {
  'use strict';
  const root = document.getElementById('domal-weos-preview') || document.querySelector('[data-estimate-only]');
  if (!root) return;
  const { page, series, tracks: fixedTracks, quote, productName } = root.dataset;
  const tracks = Number(fixedTracks || 4);
  const casement = root.dataset.family === 'casement';
  const fourTrackBudget = tracks === 4 && page === '4-track-sliding-window-price';
  const key = page || '4-track-sliding-window-price';
  const name = productName || document.querySelector('h1').textContent.trim();
  const quoteLink = root.querySelector('[data-window-quote]');
  const add = root.querySelector('[data-add-estimate]');
  const amount = root.querySelector('[data-package-amount]');
  const foreignAmount = root.querySelector('[data-market-amount]');
  const sizes = [...root.querySelectorAll('[data-size]')];
  const form = root.querySelector('form');
  const status = root.querySelector('.domal-live-status');
  let specPanel, specTable;
  if (status && typeof status.insertAdjacentElement === 'function') {
    specPanel = document.createElement('details');
    specPanel.className = 'wm-track-selected-specs';
    specPanel.open = true;
    specPanel.hidden = true;
    const heading = document.createElement('summary');
    heading.textContent = 'Selected window specifications';
    specTable = document.createElement('dl');
    specPanel.append(heading, specTable);
    status.insertAdjacentElement('afterend', specPanel);
  }
  function showSpecs(rows) {
    if (!specTable) return;
    specTable.replaceChildren();
    rows.forEach(row => {
      if (!row?.label || !row?.value) return;
      const key = document.createElement('dt');
      key.textContent = row.label;
      const value = document.createElement('dd');
      value.textContent = row.value;
      specTable.append(key, value);
    });
    specPanel.hidden = specTable.childElementCount === 0;
  }
  const drawing = root.querySelector('img');
  const field = name => form.elements.namedItem(name);
  const chosen = name => field(name).selectedOptions[0].textContent.split(' · ')[0];
  const format = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);
  const store = () => window.WoodenMaxQuoteStore;
  const layout = fourTrackBudget ? '4 tracks · 4 sliding glass shutters · no mesh track' : tracks === 4 ? '4-track layout to confirm' :
    `${tracks} tracks · 2 glass${tracks === 3 ? ' + 1 sliding mesh shutter' : ' · no mesh'}`;
  const openingLabel = () => field('opening')?.selectedOptions[0]?.textContent || '';
  const layoutLabel = () => casement ? openingLabel() + (field('extras')?.value !== 'none' ? ' · ' + chosen('extras') : '') : layout;
  const CASEMENT_GLASS = new Set(['6mm_toughened','8mm_toughened']);
  const GLASS = new Set(['5mm_clear_toughened','6mm_toughened','8mm_toughened','10mm_toughened','lam_5_152_5','dgu_5_8_5']);
  const FOUR_TRACK_GLASS = new Set(['6mm_toughened','8mm_toughened']);
  const FINISH = new Set(['black','white','oak']);
  let timer, active, serial = 0, marketSerial = 0, blobUrl, requested = false, latest = null, waiting = false;

  const input = () => ({
    width: +field('width').value, height: +field('height').value, qty: +field('qty').value,
    glass: field('glass').value, finish: field('finish').value, market: field('market').value,
    ...(casement ? { opening: field('opening').value, extras: field('extras').value } : {}),
    ...(fourTrackBudget ? {stackSide: field('stack_side')?.value === 'left' ? 'left' : 'right'} : {})
  });
  function syncButtonAndQuoteLink() {
    const valid = form.checkValidity();
    add.disabled = !valid || waiting || !store();
    const edit = store()?.get(store()?.getEditing());
    const quoted = latest?.amountInr != null;
    add.textContent = edit?.weosWindow?.page === key ? 'Update in My Estimate'
      : page && !quoted && !waiting ? 'Save for a custom quote' : 'Add to My Estimate';
    const url = new URL(quote);
    if (valid) {
      const x = input();
      url.searchParams.set('text', url.searchParams.get('text') + '\n' +
        `${x.width} × ${x.height} mm · Qty ${x.qty} · ${layoutLabel()} · ${chosen('glass')} · ${chosen('finish')} · ${chosen('market')}${fourTrackBudget ? ' · Stack ' + x.stackSide + ' (inside view)' : ''}`);
    }
    quoteLink.href = url.toString();
  }
  async function showMarket(n) {
    const seq = ++marketSerial;
    foreignAmount.hidden = true;
    const cc = field('market').value;
    if (!(n > 0) || cc === 'IN' || typeof window.woodenMaxWindowMarketAmount !== 'function') return;
    const display = await window.woodenMaxWindowMarketAmount(n, cc).catch(() => null);
    if (seq !== marketSerial) return;
    foreignAmount.textContent = display
      ? display + ' indicative local-market amount. Final export terms on quote.'
      : 'Local conversion unavailable. INR package total shown.';
    foreignAmount.hidden = false;
  }
  function setPrice(n) {
    amount.textContent = n == null ? 'Price confirmation required' : `${format(n)} before GST`;
    void showMarket(n);
  }
  function fourTrackSpecs(selection) {
    return [
      {label:'Stacking side', value:selection.stackSide === 'left' ? 'Left, viewed from inside' : 'Right, viewed from inside'},
      {label:'Nominal clear opening', value:'Approx. 75% of width when open; exact clear width confirmed on the approved drawing'},
      {label:'Shutter interlock', value:'Three overlapping joints when closed; all four glass shutters move on separate tracks'}
    ];
  }
  function schedule() {
    active?.abort();
    clearTimeout(timer);
    const current = ++serial;
    latest = null;
    showSpecs([]);
    waiting = false;
    setPrice(null);
    if (drawing) {
      drawing.hidden = true;
      drawing.removeAttribute('src');
    }
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    if (!page || !form.checkValidity() || (casement && field('opening').value === 'custom')) {
      syncButtonAndQuoteLink();
      status.textContent = !form.checkValidity() ? 'Enter valid opening dimensions and quantity.' : casement ? 'Save your custom layout to My Estimate for a matching quotation.' : 'Add the actual four-track opening to My Estimate. Price and panel layout need a custom quote.';
      return;
    }
    waiting = true;
    syncButtonAndQuoteLink();
    status.textContent = fourTrackBudget ? 'Updating 4-track CAD drawing and budget…' : 'Updating window drawing and price…';
    timer = setTimeout(async () => {
      const controller = new AbortController();
      active = controller;
      const timeout = setTimeout(() => controller.abort(), 8000);
      const selection = input();
      const directGlass = (fourTrackBudget ? FOUR_TRACK_GLASS : casement ? CASEMENT_GLASS : GLASS).has(selection.glass);
      const directFinish = FINISH.has(selection.finish);
      const visualOnly = !directGlass || !directFinish || (casement && selection.extras !== 'none');
      const { market, extras, stackSide, ...dataInput } = selection;
      const request = { ...dataInput, page, glass: directGlass ? selection.glass : '6mm_toughened',
        finish: directFinish ? selection.finish : 'black', ...(fourTrackBudget ? {stack_side: stackSide} : {}) };
      try {
        const response = await fetch('https://weos.allukraft.com/api/public/woodenmax/window-preview', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(request), signal: controller.signal
        });
        if (!response.ok) throw Error('Preview unavailable');
        const data = await response.json();
        if (current !== serial) return;
        const sameLayout = fourTrackBudget
          ? (data.system === 'sliding' && data.trackCount === 4 && data.estimateMethod === 'three_track_cost_reference' &&
            data.glassShutters === 4 && data.meshShutters === 0 && data.stackSide === stackSide &&
            data.drawingBasis === 'layout_only')
          : casement
          ? (data.system === 'casement' && data.opening === selection.opening && data.glassShutters === 1 && data.meshShutters === 0)
          : (data.trackCount === tracks && data.glassShutters === 2 && data.meshShutters === tracks - 2);
        if (data.product !== series || data.widthMm !== request.width || data.heightMm !== request.height ||
          data.quantity !== request.qty || !sameLayout ||
          typeof data.previewSvg !== 'string' || !data.previewSvg.includes('<svg')) throw Error('Mismatched preview');
        blobUrl = URL.createObjectURL(new Blob([data.previewSvg], { type: 'image/svg+xml' }));
        if (drawing) {
          drawing.src = blobUrl;
          drawing.alt = `${casement ? openingLabel() : tracks + "-track"} layout drawing for ${request.width} × ${request.height} mm`;
          drawing.hidden = false;
        }
        const savedDrawing = toSafeImage(data.previewSvg);
        const isPriceForSelection = !visualOnly && !!savedDrawing &&
          data.glass === selection.glass && data.finish === selection.finish &&
          ['verified','indicative'].includes(data.priceBasis);
        const n = isPriceForSelection ? data.priceBeforeGst?.lineTotal : null;
        latest = { amountInr: typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null,
          basis: isPriceForSelection ? data.priceBasis : 'pending', svg: data.previewSvg, savedDrawing,
          specs: fourTrackBudget ? fourTrackSpecs(selection) : Array.isArray(data.windowSpecs) ? data.windowSpecs.filter(row => isPriceForSelection ||
            (row && /^(profile series|track section|top \/ bottom track|side tracks|outer frame)$/i.test(row.label))) : [],
          notes: isPriceForSelection && Array.isArray(data.priceNotes) ? data.priceNotes : [] };
        setPrice(latest.amountInr);
        showSpecs(latest.specs);
        status.textContent = fourTrackBudget
          ? (latest.amountInr ? '4-track budget amount. Exact clear opening, glass fit and price are confirmed on the project quote.'
            : 'CAD layout shown. Selected glass or finish needs a custom 4-track quote.')
          : latest.amountInr
          ? [latest.basis === 'indicative' ? 'WEOS budget estimate.' : 'WEOS package amount.', ...latest.notes].join(' ')
          : 'Base layout preview. The selected glass, finish or add-on still needs price confirmation.';
      } catch {
        if (current === serial) status.textContent = 'Drawing or price unavailable. You can still save this configuration to My Estimate.';
      } finally {
        clearTimeout(timeout);
        if (current === serial) { waiting = false; syncButtonAndQuoteLink(); }
      }
    }, 250);
  }
  function editFromStore() {
    const item = store()?.get(store()?.getEditing());
    if (item?.weosWindow?.page !== key) return false;
    const x = item.weosWindow.selection || {};
    if (fourTrackBudget && field('stack_side')) field('stack_side').value = x.stackSide === 'left' ? 'left' : 'right';
    ['width','height','qty','glass','finish','market','opening','extras'].forEach(k => { if (x[k] != null && field(k)) field(k).value = x[k]; });
    return true;
  }
  function toSafeImage(svg) {
    if (!svg || svg.length > 65000) return '';
    const bytes = new TextEncoder().encode(svg);
    return 'data:image/svg+xml;base64,' + btoa(String.fromCharCode(...bytes));
  }
  function migrateDrafts() {
    const s = store();
    if (!s) return;
    try {
      const storageKey = 'wm_window_project_draft_v1';
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const items = JSON.parse(raw);
      if (!Array.isArray(items)) return;
      items.slice(0,20).forEach((it, i) => {
        if (!it || typeof it.description !== 'string') return;
        const source = `wm-draft-${i}:${it.description}`;
        if (s.list().some(row => row.weosDraftSource === source)) return;
        s.add({ productType:'Aluminium Windows', category:'Aluminium Windows',
          productName:it.description.split(' · ')[0], amount:'Price pending', exactAmount:0,
          details:[{ label:'Saved configuration',value:it.description },{label:'Price status',value:'Confirmation required'}],
          weosWindow:{basis:'pending'}, weosDraftSource:source });
      });
      // Only retire the old cache after every saved row is present in My Estimate.
      if (s.list().filter(row => row.weosDraftSource).length >= items.filter(it=>it && typeof it.description==='string').length) localStorage.removeItem(storageKey);
    } catch {}
  }
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    if (e.target === field('market')) { syncButtonAndQuoteLink(); void showMarket(latest?.amountInr); return; }
    requested = true;
    sizes.forEach(b => {
      const [w,h] = b.dataset.size.split(',').map(Number);
      b.setAttribute('aria-pressed', String(w === +field('width').value && h === +field('height').value));
    });
    schedule();
  });
  sizes.forEach(b => b.addEventListener('click', () => {
    const [w,h] = b.dataset.size.split(',');
    field('width').value = w; field('height').value = h;
    field('width').dispatchEvent(new Event('input', { bubbles: true }));
  }));
  add.addEventListener('click', () => {
    const s = store();
    if (!s || waiting || !form.checkValidity()) return;
    const sel = input(), price = latest?.amountInr ?? null;
    const activeEdit = s.get(s.getEditing());
    const edit = activeEdit?.weosWindow?.page === key;
    const productUrl = new URL('/products/aluminium-windows/' + key, location.origin).href + '#' +
      (root.closest('[id^="price-calculator-"]')?.id || root.id || 'price-calculator-seo-4track');
    const actualProductUrl = document.querySelector('link[rel="canonical"]')?.href;
    const pageUrl = actualProductUrl && actualProductUrl.endsWith('/aluminium-window-price-calculator')
      ? actualProductUrl + '#price-calculator-aluminium-windows' : productUrl;
    const details = [
      {label:'Opening size',value:`${sel.width} × ${sel.height} mm`},
      {label:'Window layout',value:layoutLabel()},
      {label:'Quantity',value:String(sel.qty)},
      {label:'Extrusion',value:'6063-T6 aluminium'},
      {label:'Glass',value:chosen('glass')},
      {label:'Exterior finish',value:chosen('finish')},
      ...(latest?.specs || []),
      ...(fourTrackBudget && price != null ? [{label:'Estimate basis',value:'4-track budget amount. Drawing is for layout only. Confirm clear opening, glass fit and price before manufacture.'}] : []),
      {label:'Price status',value:price == null ? 'Confirmation required' : latest.basis === 'indicative' ? 'WEOS budget estimate' : 'WEOS package amount'},
      ...(latest?.notes || []).map(value => ({label:'Estimate note',value})),
      ...(casement && price == null && latest?.svg ? [{label:'Drawing note',value:'Base layout only; selected glass or add-ons need confirmation.'}] : [])
    ];
    const row = {
      productName:name, savedProductName:name, productType:'Aluminium Windows', category:'Aluminium Windows',
      productId:series || key, calculatorId:key, pageUrl, area:`${sel.width} × ${sel.height} mm`,
      qty:sel.qty, exactAmount:price ?? 0, amount:price == null ? 'Price pending' : format(price),
      range:{min:price ?? 0,max:price ?? 0}, details,
      weosWindow:{page:key,selection:sel,basis:price == null ? 'pending' : latest.basis, drawing:latest?.savedDrawing || ''}
    };
    if (edit) { s.update(activeEdit.itemId,row); s.clearEditing(); } else s.add(row);
    syncButtonAndQuoteLink();
    status.textContent = edit ? 'Window updated in My Estimate.' : 'Window added to My Estimate.';
    window.WoodenMaxQuote?.openCart();
  });
  document.addEventListener('wm-weos-edit-window', () => { if (editFromStore()) schedule(); });
  migrateDrafts();
  const editing = editFromStore();
  syncButtonAndQuoteLink();
  if (!editing && page && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!requested) schedule();
    }, { rootMargin: '160px' });
    observer.observe(root);
  } else schedule();
})();
