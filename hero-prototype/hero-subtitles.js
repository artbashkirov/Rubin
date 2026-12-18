(() => {
  const hero = document.querySelector('.photo-hero');
  const box = hero?.querySelector('.photo-subtitles');
  if (!box) return;
  const lines = [...box.querySelectorAll('span')];
  const toggle = box.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0, visible = false, paused = false, timer;

  function advance() {
    const previous = lines[current];
    box.querySelector('.is-previous')?.classList.remove('is-previous');
    previous.classList.replace('is-current', 'is-previous');
    previous.setAttribute('aria-hidden', 'true');
    current = (current + 1) % lines.length;
    lines[current].classList.add('is-current');
    lines[current].removeAttribute('aria-hidden');
  }

  function sync() {
    clearInterval(timer);
    toggle.hidden = reduced.matches;
    if (!visible || paused || reduced.matches || document.hidden || hero.classList.contains('is-departing')) return;
    timer = setInterval(advance, 3500);
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.setAttribute('aria-pressed', String(paused));
    sync();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(box);
  new MutationObserver(sync).observe(hero, {attributes:true, attributeFilter:['class']});
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
})();
