(() => {
  'use strict';
  const root = document.querySelector('.rubin-vault');
  if (!root) return;
  const amount = root.querySelector('#rv-amount');
  const slider = root.querySelector('#rv-slider');
  const profit = root.querySelector('#rv-profit');
  const total = root.querySelector('#rv-total');
  const startLabel = root.querySelector('#rv-start-label');
  const endLabel = root.querySelector('#rv-end-label');
  const graphic = root.querySelector('#rv-chart-graphic');
  const scaleLabel = root.querySelector('#rv-scale-label');
  // Exact return of the published example; this is not a forecast or a fixed rate.
  const exampleReturn = 840.88 / 3840;
  const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const min = Number(slider.min);
  const max = Number(slider.max);
  // One linear scale for every input, so the chart never rescales to identical bars.
  const chartMax = Math.ceil(max * (1 + exampleReturn) / 5000) * 5000;
  const clamp = value => Math.round(Math.min(max, Math.max(min, value)) * 100) / 100;
  const parse = text => {
    const raw = text.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
    return /^\d+(\.\d{0,2})?$/.test(raw) ? Number(raw) : NaN;
  };
  let currentAmount = clamp(parse(amount.value) || Number(slider.value));
  let displayedAmount = currentAmount;
  let frame = 0;
  let introToken = 0;
  let introTimer = 0;
  let touched = false;
  const measure = document.createElement('span');
  measure.setAttribute('aria-hidden', 'true');
  measure.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;pointer-events:none;';
  const fitAmount = () => {
    const style = getComputedStyle(amount);
    measure.style.font = style.font;
    measure.style.letterSpacing = style.letterSpacing;
    measure.textContent = amount.value || '0';
    if (!measure.isConnected) amount.parentElement.append(measure);
    const width = Math.ceil(measure.getBoundingClientRect().width) + 2;
    amount.style.width = width + 'px';
    amount.style.minWidth = width + 'px';
  };
  const stopIntro = () => { introToken += 1; clearTimeout(introTimer); cancelAnimationFrame(frame); };
  const render = value => {
    const gain = value * exampleReturn;
    const end = value + gain;
    profit.textContent = '+' + format.format(gain);
    total.textContent = format.format(end);
    startLabel.textContent = format.format(value);
    endLabel.textContent = format.format(end);
    graphic.style.setProperty('--rv-start-ratio', (value / chartMax).toFixed(6));
    graphic.style.setProperty('--rv-end-ratio', (end / chartMax).toFixed(6));
    displayedAmount = value;
  };
  const update = (value, animate = true, duration = 320) => {
    currentAmount = clamp(value);
    slider.value = currentAmount;
    slider.style.setProperty('--rv-fill', ((currentAmount - min) / (max - min) * 100) + '%');
    slider.setAttribute('aria-valuetext', format.format(currentAmount) + ' USDC');
    graphic.setAttribute('aria-label', `Пример: ${format.format(currentAmount)} USDC в начале, ${format.format(currentAmount * (1 + exampleReturn))} USDC через три месяца. Общая линейная шкала от 0 до ${format.format(chartMax)} USDC.`);
    cancelAnimationFrame(frame);
    if (!animate || reducedMotion.matches) { render(currentAmount); return; }
    const from = displayedAmount;
    const target = currentAmount;
    const started = performance.now();
    const tick = now => {
      const t = Math.min((now - started) / duration, 1);
      // Fast response under the pointer, then a soft landing at the exact result.
      render(from + (target - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  slider.addEventListener('pointerdown', () => { touched = true; stopIntro(); });
  slider.addEventListener('input', () => {
    touched = true;
    stopIntro();
    const value = Number(slider.value);
    amount.value = format.format(value);
    fitAmount();
    update(value, true, 180);
  });
  amount.addEventListener('input', () => {
    touched = true;
    stopIntro();
    fitAmount();
    const value = parse(amount.value);
    if (Number.isFinite(value) && value >= min && value <= max) update(value);
  });
  amount.addEventListener('blur', () => {
    const parsed = parse(amount.value);
    const value = Number.isFinite(parsed) ? clamp(parsed) : currentAmount;
    update(value);
    amount.value = format.format(value);
    fitAmount();
  });
  amount.addEventListener('keydown', event => { if (event.key === 'Enter') amount.blur(); });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) { cancelAnimationFrame(frame); render(currentAmount); }
  });
  if (scaleLabel) scaleLabel.textContent = format.format(chartMax) + ' USDC';
  fitAmount();
  update(currentAmount, false);
  const refit = () => fitAmount();
  if (document.fonts) {
    document.fonts.ready.then(refit);
    document.fonts.addEventListener('loadingdone', refit);
  }
  addEventListener('resize', refit);

  const desktop = matchMedia('(min-width: 1181px)');
  const playIntro = () => {
    if (touched || reducedMotion.matches || !desktop.matches) return;
    const token = ++introToken;
    // Single one-directional sweep from 20 000 up to the resting value (25 000); no back-and-forth.
    const origin = currentAmount;
    const introStart = 20000;
    const stops = [
      { value: origin, duration: 1100 }
    ];
    let index = 0;
    const show = value => {
      const stepped = clamp(Math.round(value / 10) * 10);
      slider.value = stepped;
      slider.style.setProperty('--rv-fill', ((stepped - min) / (max - min) * 100) + '%');
      const text = format.format(stepped);
      if (amount.value !== text) {
        amount.value = text;
        fitAmount();
      }
      render(stepped);
      currentAmount = stepped;
    };
    const ease = t => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
    const next = () => {
      if (token !== introToken || touched) return;
      const stop = stops[index];
      if (!stop) return;
      const from = currentAmount;
      const started = performance.now();
      const tick = now => {
        if (token !== introToken || touched || reducedMotion.matches) return;
        const t = Math.min((now - started) / stop.duration, 1);
        show(from + (stop.value - from) * ease(t));
        if (t < 1) frame = requestAnimationFrame(tick);
        else { index += 1; next(); }
      };
      frame = requestAnimationFrame(tick);
    };
    introTimer = setTimeout(() => { if (token === introToken) { show(introStart); next(); } }, 420);
  };
  const card = root.querySelector('.rv-calculator');
  if (card && 'IntersectionObserver' in window) {
    const watch = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      watch.disconnect();
      if (desktop.matches) playIntro();
    }, { threshold: 0.6 });
    watch.observe(card);
  }
})();
