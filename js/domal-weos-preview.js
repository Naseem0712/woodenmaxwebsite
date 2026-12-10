(() => {
  'use strict';
  const root = document.getElementById('domal-weos-preview');
  if (!root) return;
  const form = root.querySelector('form');
  const status = root.querySelector('[role="status"]');
  const drawing = root.querySelector('img');
  const field = name => form.elements.namedItem(name);
  let timer, active, serial = 0, blobUrl, requested = false;
  function schedule() {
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
      const request = { width: +field('width').value, height: +field('height').value,
        tracks: +field('tracks').value, glass: field('glass').value, finish: field('finish').value, qty: 1 };
      try {
        const response = await fetch('https://weos.allukraft.com/api/public/woodenmax/domal-preview', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(request), signal: controller.signal
        });
        if (!response.ok) throw Error('Preview unavailable');
        const data = await response.json();
        if (current !== serial) return;
        if (data.product !== '27mm_domal' || data.widthMm !== request.width || data.heightMm !== request.height ||
          data.trackCount !== request.tracks || data.glassShutters !== 2 || data.meshShutters !== request.tracks - 2 ||
          typeof data.previewSvg !== 'string' || !data.previewSvg.includes('<svg')) throw Error('Mismatched preview');
        // Keep the SVG in an image document, never as executable page markup.
        blobUrl = URL.createObjectURL(new Blob([data.previewSvg], { type: 'image/svg+xml' }));
        drawing.src = blobUrl;
        drawing.alt = `Domal ${request.width} × ${request.height} mm · ${request.tracks}-track · ${data.glassLabel} · ${data.finishLabel}`;
        drawing.hidden = false;
        const price = data.priceBeforeGst?.lineTotal;
        status.textContent = Number.isFinite(price) && price > 0
          ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(price) + ' before GST.'
          : 'Design preview only. A verified WEOS price is not available for this selection yet.';
      } catch {
        if (current === serial) status.textContent = 'The drawing is unavailable for this selection right now. Try another size or use the planning calculator below.';
      } finally {
        clearTimeout(timeout);
      }
    }, 250);
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    if (event.target.name === 'preset' && field('preset').value) {
      const [w, h] = field('preset').value.split(',');
      field('width').value = w; field('height').value = h;
    } else if (['width', 'height'].includes(event.target.name)) field('preset').value = '';
    requested = true;
    schedule();
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!requested) schedule();
    }, { rootMargin: '160px' });
    observer.observe(root);
  } else schedule();
})();
