(() => {
  const section = document.querySelector('.rubin-builders');
  if (!section) return;
  const showcase = section.querySelector('.rb-showcase');
  const tabs = [...section.querySelectorAll('.rb-tab')];
  const pause = section.querySelector('.rb-pause');
  const panel = section.querySelector('#rb-demo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const brands = ['nova', 'orbit', 'atlas'];
  let current = 0, elapsed = 0, last = 0, frame = 0, visible = false, paused = reduced.matches;
  const duration = 6000;
  function select(index) {
    current = (index + brands.length) % brands.length;
    const name = brands[current];
    showcase.dataset.brand = name;
    section.querySelector('.rb-brand-name').textContent = name.toUpperCase();
    section.querySelector('.rb-domain').textContent = name + '.exchange';
    panel.setAttribute('aria-labelledby', tabs[current].id);
    tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === current)); tab.tabIndex = i === current ? 0 : -1; });
    elapsed = 0;
    showcase.style.setProperty('--rb-progress', '0');
  }
  function tick(now) {
    frame = 0;
    if (!visible || paused || document.hidden) { last = 0; return; }
    if (last) elapsed += Math.min(now - last, 100);
    last = now;
    if (elapsed >= duration) select(current + 1);
    showcase.style.setProperty('--rb-progress', String(elapsed / duration));
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    pause.setAttribute('aria-pressed', String(paused));
    pause.setAttribute('aria-label', paused ? 'Продолжить смену брендов' : 'Приостановить смену брендов');
    if (frame) cancelAnimationFrame(frame);
    frame = 0; last = 0;
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = current + 1;
      if (event.key === 'ArrowLeft') next = current - 1;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault(); select(next); tabs[current].focus();
    });
  });
  pause.addEventListener('click', () => { paused = !paused; sync(); });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, {threshold: .25}).observe(showcase);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
  // Illustrative data, deliberately static: only the brand presentation changes.
  const svgNS = 'http://www.w3.org/2000/svg';
  const candles = section.querySelector('.rb-chart-candle-data');
  const volumes = section.querySelector('.rb-chart-volume');
  let previous = 220;
  const series = [210,217,196,202,181,169,178,155,166,150,137,147,171,163,143,129,140,121,110,123,108,90,101,114,99,81,94,72,83,60,74,89,77,95,82,69,78,94];
  series.forEach((value, i) => {
    const x = 12 + i * 22;
    const rising = value < previous;
    const color = rising ? 'var(--rb-bright)' : 'var(--rb-falling, #6c6574)';
    const wick = document.createElementNS(svgNS, 'path');
    wick.setAttribute('d', `M${x} ${Math.min(previous,value)-9-(i%3)*3}V${Math.max(previous,value)+8}`);
    wick.setAttribute('stroke',color); wick.setAttribute('stroke-width','1.4');
    const body = document.createElementNS(svgNS,'rect');
    for (const [key,val] of Object.entries({x:x-5,y:Math.min(previous,value),width:10,height:Math.max(4,Math.abs(previous-value)),rx:1,fill:color})) body.setAttribute(key,String(val));
    const volume = document.createElementNS(svgNS,'rect');
    const height = 8 + ((i*17)%29);
    for (const [key,val] of Object.entries({x:x-5,y:310-height,width:10,height,fill:color,opacity:.17})) volume.setAttribute(key,String(val));
    candles.append(wick,body); volumes.append(volume); previous=value;
  });
  for (const side of ['asks','bids']) {
    const container = section.querySelector('.rb-book-' + side);
    for (let i=0; i<3; i++) {
      const row = document.createElement('div'); row.className = 'rb-book-row';
      row.style.setProperty('--depth', (30 + ((i*23 + (side==='asks'?13:7))%65)) + '%');
      const price = document.createElement('span');
      price.textContent = (67240.5 + (side==='asks' ? (5-i)*2.5 : -(i+1)*2.5)).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
      const amount = document.createElement('span'); amount.textContent = (0.028 + ((i*13)%31)/100).toFixed(3);
      row.append(price,amount); container.append(row);
    }
  }
  sync();
})();
