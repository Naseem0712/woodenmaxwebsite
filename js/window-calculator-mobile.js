(() => {
  const slot = document.querySelector('[data-wm-mobile-calculator]');
  if (!slot) return;
  const calculator = document.getElementById(slot.dataset.wmMobileCalculator);
  if (!calculator || calculator.contains(slot)) return;
  const phone = matchMedia('(max-width: 767px)');
  const origin = document.createComment('desktop window calculator');
  calculator.before(origin);

  // Move the existing nodes, not copies: one form, one estimate, one set of
  // listeners, and unchanged anchor IDs. The legacy fallback travels with its host.
  const form = calculator.querySelector('.domal-live form, form#minimul-form');
  const drawing = calculator.querySelector('.wm-track-drawing, [data-four-track-layout], .minimul-preview');
  const amount = calculator.querySelector('.wm-package-amount');
  const presets = form?.querySelector('fieldset:has([data-size])');
  const presetOrigin = presets ? document.createComment('desktop presets') : null;
  if (presets) presets.before(presetOrigin);
  const previewRow = document.createElement('div');
  previewRow.className = 'wm-mobile-calc-preview';
  const marks = [drawing, amount].filter(Boolean).map(node => {
    const marker = document.createComment('desktop preview position');
    node.before(marker);
    return [node, marker];
  });

  const sync = () => {
    if (phone.matches) {
      if (slot.contains(calculator)) return;
      slot.hidden = false;
      slot.append(calculator);
      if (form && drawing) {
        form.before(previewRow);
        for (const [node] of marks) previewRow.append(node);
        if (presets) form.append(presets);
      }
    } else if (slot.contains(calculator)) {
      for (const [node, marker] of marks) marker.after(node);
      previewRow.remove();
      if (presets) presetOrigin.after(presets);
      origin.after(calculator);
      slot.hidden = true;
    }
  };
  sync();
  if (phone.addEventListener) phone.addEventListener('change', sync);
  else phone.addListener(sync);
})();
