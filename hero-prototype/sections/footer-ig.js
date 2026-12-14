(() => {
  const root = document.querySelector('.rft-instagram');
  const track = root?.querySelector('.rft-ig-track');
  if (!root || !track) return;
  const count = track.children.length;
  [...track.children].forEach(tile => {
    const clone = tile.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.tabIndex = -1;
    track.append(clone);
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let timer = 0;
  const stepSize = () => {
    const tile = track.children[0];
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    return tile.getBoundingClientRect().width + gap;
  };
  const advance = () => {
    index += 1;
    track.style.transition = 'transform .5s cubic-bezier(.22,1,.36,1)';
    track.style.transform = `translateX(${-index * stepSize()}px)`;
    if (index < count) return;
    window.setTimeout(() => {
      track.style.transition = 'none';
      index = 0;
      track.style.transform = 'translateX(0)';
    }, 520);
  };
  const stop = () => { window.clearInterval(timer); timer = 0; };
  const start = () => {
    stop();
    if (reduced.matches || document.hidden) return;
    timer = window.setInterval(advance, 2800);
  };
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', start);
  start();
})();
