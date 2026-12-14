(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const video of document.querySelectorAll('.terminal-media video')) {
    const card = video.parentElement;
    let visible = false;
    let timeout;
    let generation = 0;
    function fallback() {
      generation++;
      clearTimeout(timeout);
      card.classList.remove('is-playing');
      video.pause();
    }
    function sync() {
      fallback();
      if (!visible || reduced.matches || document.hidden || !video.requestVideoFrameCallback) return;
      const run = generation;
      let frames = 0;
      function frame() {
        if (run !== generation) return;
        clearTimeout(timeout);
        timeout = setTimeout(fallback, 1200);
        if (++frames === 2) card.classList.add('is-playing');
        video.requestVideoFrameCallback(frame);
      }
      timeout = setTimeout(fallback, 1800);
      video.requestVideoFrameCallback(frame);
      video.play().catch(() => { if (run === generation) fallback(); });
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(card);
    video.addEventListener('error', fallback);
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
  }
})();
