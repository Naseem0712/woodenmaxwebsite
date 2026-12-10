(() => {
  'use strict';
  const root = document.getElementById('domal-weos-preview') || document.querySelector('[data-estimate-only]');
  if (!root) return;
  const { page, series, tracks: fixedTracks, quote, productName } = root.dataset;
  const tracks = Number(fixedTracks || 4);
  const quoteLink = root.querySelector('[data-window-quote]');
  const add = root.querySelector('[data-add-estimate]');
  const amount = root.querySelector('[data-package-amount]');
  const foreignAmount = root.querySelector('[data-market-amount]');
  const list = root.querySelector('[data-estimate-items]');
  const listStatus = root.querySelector('[data-estimate-status]');
  const listLink = root.querySelector('[data-estimate-quote]');
  const sizes = [...root.querySelectorAll('[data-size]')];
  const form = root.querySelector('form');
  const status = root.querySelector('.domal-live-status');
  const drawing = root.querySelector('img');
  const field = name => form.elements.namedItem(name);
  const chosen = name => field(name).selectedOptions[0].textContent.split(' · ')[0];
  const format = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);
  const STORE = 'wm_window_project_draft_v1';
  const LIMIT = 20;
  let timer, active, serial = 0, marketSerial = 0, blobUrl, requested = false, latest = null;
  let memory = [];
  const load = () => {
    try {
      const data = JSON.parse(localStorage.getItem(STORE) || '[]');
      return Array.isArray(data) ? data.filter(x => x && typeof x.description === 'string').slice(0, LIMIT) : [];
    } catch { return memory; }
  };
  function save(data) {
    memory = data;
    try { localStorage.setItem(STORE, JSON.stringify(data)); } catch {}
  }
  const priced = x => typeof x?.amountInr === 'number' && Number.isFinite(x.amountInr) && x.amountInr > 0;
  function input() {
    return { width: +field('width').value, height: +field('height').value, qty: +field('qty').value,
      glass: field('glass').value, finish: field('finish').value };
  }
  function configText() {
    const x = input();
    const layout = tracks === 4 ? '4-track, panel/mesh plan to confirm' :
      `${tracks}-track, 2 glass${tracks === 3 ? ' + 1 sliding mesh' : ', no mesh'}`;
    return `${x.width} × ${x.height} mm · Qty ${x.qty} · ${layout} · ${chosen('glass')} · ${chosen('finish')}`;
  }
  function quoteUrl(lines) {
    const url = new URL(quote);
    if (lines.length) url.searchParams.set('text', lines.join('\n'));
    return url.toString();
  }
  function syncQuoteLink() {
    add.disabled = !form.checkValidity();
    quoteLink.href = add.disabled ? quote : quoteUrl([
      new URL(quote).searchParams.get('text'), configText(), `Market: ${chosen('market')}`
    ]);
  }
  function renderEstimate(message) {
    const items = load();
    list.replaceChildren();
    listLink.hidden = !items.length;
    if (items.length) {
      listLink.href = quoteUrl(['Hi WoodenMax, please quote this window project:', ...items.map((item, i) => {
        return `${i + 1}. ${item.description}`;
      }), `Market: ${chosen('market')}`]);
    }
    items.forEach((item, index) => {
      const li = document.createElement('li');
      const line = document.createElement('span');
      line.textContent = item.description + ' · ' + (priced(item) ? format(item.amountInr) + ' before GST' : 'Price pending');
      const remove = document.createElement('button');
      remove.type = 'button'; remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove window ' + (index + 1));
      remove.addEventListener('click', () => {
        save(load().filter((_, j) => j !== index));
        renderEstimate('Window removed.');
      });
      li.append(line, remove); list.append(li);
    });
    const sum = items.length && items.every(priced) ? format(items.reduce((p, x) => p + x.amountInr, 0)) + ' before GST' : 'Total pending price confirmation';
    listStatus.textContent = (message ? message + ' ' : '') + (items.length ? `${items.length} saved window line(s). ${sum}.` : 'Save windows here to request a project quote.');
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
  function schedule() {
    syncQuoteLink();
    active?.abort();
    clearTimeout(timer);
    const current = ++serial;
    latest = null;
    setPrice(null);
    if (!page) {
      status.textContent = add.disabled ? 'Enter valid opening dimensions.' : 'Save your four-track opening for a custom quote. No other track is substituted.';
      return;
    }
    drawing.hidden = true;
    drawing.removeAttribute('src');
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    if (add.disabled) { status.textContent = 'Enter valid dimensions and quantity.'; return; }
    status.textContent = 'Updating window drawing…';
    timer = setTimeout(async () => {
      const controller = new AbortController();
      active = controller;
      const timeout = setTimeout(() => controller.abort(), 8000);
      const selection = input();
      const directGlass = ['5mm_clear_toughened','6mm_toughened'].includes(selection.glass);
      const directFinish = ['black','white'].includes(selection.finish);
      const visualOnly = !directGlass || !directFinish;
      // Current WEOS public route can draw the track layout for these options
      // but has not approved all glass/finish combinations for costing.
      const request = { ...selection, page, glass: directGlass ? selection.glass : '6mm_toughened',
        finish: directFinish ? selection.finish : 'black' };
      try {
        const response = await fetch('https://weos.allukraft.com/api/public/woodenmax/window-preview', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(request), signal: controller.signal
        });
        if (!response.ok) throw Error('Preview unavailable');
        const data = await response.json();
        if (current !== serial) return;
        if (data.product !== series || data.widthMm !== request.width || data.heightMm !== request.height ||
          data.quantity !== request.qty || data.trackCount !== tracks || data.glassShutters !== 2 || data.meshShutters !== tracks - 2 ||
          typeof data.previewSvg !== 'string' || !data.previewSvg.includes('<svg')) throw Error('Mismatched preview');
        // An SVG image document is not executable page markup.
        blobUrl = URL.createObjectURL(new Blob([data.previewSvg], { type: 'image/svg+xml' }));
        drawing.src = blobUrl;
        drawing.alt = `${tracks}-track layout drawing for ${request.width} × ${request.height} mm`;
        drawing.hidden = false;
        const n = visualOnly ? null : data.priceBeforeGst?.lineTotal;
        latest = { amountInr: typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null };
        setPrice(latest.amountInr);
        status.textContent = visualOnly
          ? 'Layout preview only. Selected glass or finish is saved as requested and must be confirmed before pricing.'
          : latest.amountInr ? 'Verified package amount for this configuration.' : 'Layout ready. Add your configuration to the estimate to request a confirmed price.';
      } catch {
        if (current === serial) status.textContent = 'Drawing unavailable. You can still save this configuration for a quote.';
      } finally { clearTimeout(timeout); }
    }, 250);
  }
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    if (e.target === field('market')) {
      syncQuoteLink(); renderEstimate(); void showMarket(latest?.amountInr);
      return;
    }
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
    if (!form.checkValidity()) return;
    const items = load();
    if (items.length >= LIMIT) { renderEstimate('Project is full. Remove a window before adding another.'); return; }
    items.push({ page: page || '4-track-sliding-window-price', description:
      (productName || document.querySelector('h1').textContent.trim()) + ' · ' + configText(), amountInr: latest?.amountInr ?? null });
    save(items); renderEstimate('Window added.');
  });
  window.addEventListener('storage', e => { if (e.key === STORE) renderEstimate(); });
  renderEstimate();
  syncQuoteLink();
  if (page && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!requested) schedule();
    }, { rootMargin: '160px' });
    observer.observe(root);
  } else schedule();
})();
