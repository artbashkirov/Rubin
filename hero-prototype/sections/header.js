(() => {
  const header = document.querySelector('.nav');
  const hero = document.querySelector('.hero-scroll');
  if (!header || !hero) return;
  const sections = [...document.querySelectorAll('body > section, body > footer')];
  let queued = false;
  function update() {
    queued = false;
    const edge = header.getBoundingClientRect().bottom + 44;
    const overContent = hero.getBoundingClientRect().bottom <= edge;
    header.classList.toggle('is-over-content', overContent);
    const current = sections.find(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= edge && rect.bottom > edge;
    });
    // Read position, rather than the last clicked link, so manual scrolling stays in sync.
    const readingEdge = Math.max(edge, innerHeight * .25);
    const active = sections.find(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= readingEdge && rect.bottom > readingEdge;
    });
    document.querySelectorAll('.nav__mid a, .mobile-menu__links a').forEach(link => {
      if (active?.id && link.getAttribute('href') === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    // A light page still has dark photographic and AI chapters.
    const lightSurface = overContent && current && (current.matches('.terminal-features') ||
      (document.documentElement.dataset.theme === 'light' && !current.matches('.rubin-ai, .rubin-faq, .rubin-footer, .hero-scroll')));
    header.classList.toggle('is-over-light', Boolean(lightSurface));
    header.style.setProperty('--header-surface', current ? getComputedStyle(current).backgroundColor : '#101012');
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(schedule).observe(document.body);
  update();
})();
