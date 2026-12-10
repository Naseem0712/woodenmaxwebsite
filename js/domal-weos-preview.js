(() => {
  'use strict';
  const root = document.getElementById('domal-weos-preview');
  if (!root?.dataset.page) return;
  const { page, series, tracks: fixedTracks, quote } = root.dataset;
  const tracks = Number(fixedTracks);
  const quoteLink = root.querySelector('[data-window-quote]');
  const sizes = [...root.querySelectorAll('[data-size]')];
  const form = root.querySelector('form');
  const status = root.querySelector('[role="status"]');
  const drawing = root.querySelector('img');
  const field = name => form.elements.namedItem(name);
  let timer, active, serial = 0, blobUrl, requested = false;
  function syncQuoteLink() {
    quoteLink.href = quote;
    if (!form.checkValidity()) return;
    const url = new URL(quote);
    const glass = field('glass').selectedOptions[0].textContent;
    const finish = field('finish').selectedOptions[0].textContent;
    url.searchParams.set('text', url.searchParams.get('text') + '\n' +
      `Opening: ${field('width').value} × ${field('height').value} mm. ${glass}. ${finish}.`);
    quoteLink.href = url.toString();
  }
  function schedule() {
    syncQuoteLink();
    clearTimeout(timer);
    active?.abort();
    const current = ++serial;
    drawing.hidden = true;
    drawing.removeAttribute('src');
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    if (!form.checkValidity()) {
      status.textContent = 'Enter a valid width and height to see the window.';
      return;
    }
    status.textContent = 'Updating window drawing…';
    timer = setTimeout(async () => {
      const controller = new AbortController();
      active = controller;
      const timeout = setTimeout(() => controller.abort(), 8000);
      const request = { page, width: +field('width').value, height: +field('height').value,
        glass: field('glass').value, finish: field('finish').value, qty: 1 };
      try {
        const response = await fetch('https://weos.allukraft.com/api/public/woodenmax/window-preview', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(request), signal: controller.signal
        });
        if (!response.ok) throw Error('Preview unavailable');
        const data = await response.json();
        if (current !== serial) return;
        if (data.product !== series || data.widthMm !== request.width || data.heightMm !== request.height ||
          data.trackCount !== tracks || data.glassShutters !== 2 || data.meshShutters !== tracks - 2 ||
          typeof data.previewSvg !== 'string' || !data.previewSvg.includes('<svg')) throw Error('Mismatched preview');
        // Keep the SVG in an image document, never as executable page markup.
        blobUrl = URL.createObjectURL(new Blob([data.previewSvg], { type: 'image/svg+xml' }));
        drawing.src = blobUrl;
        drawing.alt = `${series.replaceAll("_", " ")} ${request.width} × ${request.height} mm · ${tracks}-track · ${data.glassLabel} · ${data.finishLabel}`;
        drawing.hidden = false;
        const price = data.priceBeforeGst?.lineTotal;
        status.textContent = Number.isFinite(price) && price > 0
          ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(price) + ' before GST.'
          : 'Live drawing ready. Send your size for a confirmed price.';
      } catch {
        if (current === serial) status.textContent = 'The drawing is unavailable for this size. You can still send the opening size for a quote.';
      } finally {
        clearTimeout(timeout);
      }
    }, 250);
  }
  form.addEventListener('submit', event => event.preventDefault());
  const updatePressed = () => sizes.forEach(b => {
    const [w, h] = b.dataset.size.split(',').map(Number);
    b.setAttribute('aria-pressed', String(w === +field('width').value && h === +field('height').value));
  });
  function update() {
    requested = true;
    updatePressed();
    schedule();
  }
  sizes.forEach(b => b.addEventListener('click', () => {
    const [w, h] = b.dataset.size.split(',');
    field('width').value = w;
    field('height').value = h;
    update();
  }));
  form.addEventListener('input', update);
  syncQuoteLink();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!requested) schedule();
    }, { rootMargin: '160px' });
    observer.observe(root);
  } else schedule();
})();
