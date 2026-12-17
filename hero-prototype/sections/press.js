(() => {
  const section = document.querySelector('.rubin-press');
  if (!section) return;
  const track = section.querySelector('.rp-track');
  const playback = section.querySelector('.rp-playback');
  // The index exposes all five links at once, with no slideshow or timer.
  if (new URLSearchParams(location.search).get('press') === 'index') {
    section.dataset.press = 'index';
    playback.remove();
    return;
  }
  const controls = playback.querySelector('.rp-controls');
  const prev = controls.querySelector('.rp-prev');
  const next = controls.querySelector('.rp-next');
  const pages = playback.querySelector('.rp-pages');
  const toggle = playback.querySelector('.rp-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const DURATION = 8500;
  let positions = [], buttons = [], current = 0, elapsed = 0;
  let userPaused = reduced.matches, visible = false, focused = false;
  let reading = false;
  let raf = 0, previousTime = 0, settlingUntil = 0;

  function nearest() {
    return positions.reduce((best, x, i) => Math.abs(x - track.scrollLeft) < Math.abs(positions[best] - track.scrollLeft) ? i : best, 0);
  }
  function progress() {
    buttons.forEach((button, i) => {
      button.classList.toggle('is-current', i === current);
      if (i === current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
      button.style.setProperty('--rp-progress', i === current ? elapsed / DURATION : 0);
    });
  }
  function setAttribute(node, name, value) {
    if (node.getAttribute(name) !== value) node.setAttribute(name, value);
  }
  function localize() {
    const en = document.documentElement.lang.startsWith('en');
    setAttribute(pages, 'aria-label', en ? 'Publication slides' : 'Слайды публикаций');
    setAttribute(toggle, 'aria-label', userPaused
      ? (en ? 'Play publication slideshow' : 'Включить автопрокрутку публикаций')
      : (en ? 'Pause publication slideshow' : 'Приостановить автопрокрутку публикаций'));
    setAttribute(toggle, 'aria-pressed', String(userPaused));
    toggle.classList.toggle('is-paused', userPaused);
    buttons.forEach((button, i) => setAttribute(button, 'aria-label', en
      ? `Show publication slide ${i + 1} of ${positions.length}`
      : `Показать слайд ${i + 1} из ${positions.length}`));
  }
  function running() {
    return positions.length > 1 && visible && !document.hidden && !userPaused && !focused && !reading;
  }
  function syncTimer() {
    cancelAnimationFrame(raf);
    raf = 0;
    previousTime = 0;
    if (running()) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    if (!running()) return;
    if (previousTime && now >= settlingUntil) elapsed += Math.min(now - previousTime, 100);
    previousTime = now;
    if (elapsed >= DURATION) moveTo((current + 1) % positions.length);
    progress();
    raf = requestAnimationFrame(tick);
  }
  function moveTo(index) {
    current = Math.max(0, Math.min(positions.length - 1, index));
    elapsed = 0;
    settlingUntil = performance.now() + (reduced.matches ? 0 : 450);
    track.scrollTo({left: positions[current], behavior: reduced.matches ? 'instant' : 'smooth'});
    updateArrows();
    progress();
  }
  function updateArrows() {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollLeft >= max - 2;
  }
  function layout() {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    const first = track.firstElementChild;
    if (!first) return;
    // Subtract the first card, not the track: its mobile inset cancels here,
    // matching scroll-padding. Clamp to max so the last card keeps its end gutter.
    positions = [...track.children].reduce((all, card) => {
      const x = Math.min(max, Math.max(0, card.offsetLeft - first.offsetLeft));
      if (!all.length || x - all[all.length - 1] > 2) all.push(x);
      return all;
    }, []);
    if (max - positions[positions.length - 1] > 2) positions.push(max);
    controls.hidden = playback.hidden = positions.length < 2;
    if (buttons.length !== positions.length) {
      buttons = positions.map((_, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'rp-page';
        button.setAttribute('aria-controls', track.id);
        const rail = document.createElement('span');
        rail.className = 'rp-page__rail';
        rail.setAttribute('aria-hidden', 'true');
        rail.append(document.createElement('span'));
        button.append(rail);
        button.addEventListener('click', () => moveTo(i));
        return button;
      });
      pages.replaceChildren(...buttons);
    }
    current = nearest();
    elapsed = 0;
    localize();
    updateArrows();
    progress();
    syncTimer();
  }
  prev.addEventListener('click', () => moveTo(nearest() - 1));
  next.addEventListener('click', () => moveTo(nearest() + 1));
  toggle.addEventListener('click', () => { userPaused = !userPaused; focused = false; localize(); syncTimer(); });
  track.addEventListener('scroll', () => {
    updateArrows();
    // Ignore intermediate positions during our smooth transition. Native swipes
    // still choose the matching indicator and restart its reading time.
    if (performance.now() >= settlingUntil) {
      const index = nearest();
      if (index !== current) { current = index; elapsed = 0; progress(); }
    }
  }, {passive:true});
  track.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { reading = true; syncTimer(); }
  });
  track.addEventListener('pointerleave', () => { reading = false; syncTimer(); });
  track.addEventListener('pointerdown', () => {
    settlingUntil = 0;
    elapsed = 0;
    progress();
  });
  // Reading with a keyboard keeps the focused article still. Pointer hover
  // also stops a cover moving just as the visitor tries to open its link.
  function syncFocus() {
    const active = document.activeElement;
    focused = Boolean(active && track.contains(active) && active.matches('.rp-card:focus-visible'));
    syncTimer();
  }
  section.addEventListener('pointerdown', () => { focused = false; syncTimer(); });
  section.addEventListener('focusin', syncFocus);
  section.addEventListener('focusout', () => queueMicrotask(syncFocus));
  document.addEventListener('visibilitychange', syncTimer);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    syncTimer();
  }, {threshold:0.15}).observe(track);
  new ResizeObserver(layout).observe(track);
  reduced.addEventListener('change', () => { userPaused = reduced.matches; localize(); syncTimer(); });
  new MutationObserver(localize).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  window.addEventListener('rubin:languagechange', localize);
  layout();
})();
