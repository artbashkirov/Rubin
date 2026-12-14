(() => {
  'use strict';
  const list = document.querySelector('.rubin-faq .rq-list');
  if (!list) return;

  const items = [...list.querySelectorAll('.rq-item')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ms = 520;

  const panel = el => el.querySelector('.rq-reveal');

  function finish(el, open) {
    const p = panel(el);
    if (!p) return;
    if (open) {
      p.style.height = 'auto';
      el.open = true;
    } else {
      el.open = false;
      p.style.height = '';
    }
  }

  function setOpen(el, open) {
    const p = panel(el);
    if (!p || el.classList.contains('is-open') === open) return;

    if (reduced.matches) {
      el.classList.toggle('is-open', open);
      el.open = open;
      p.style.height = '';
      return;
    }

    el.style.setProperty('--rq-dur', ms + 'ms');
    if (open) {
      el.open = true;
      el.classList.add('is-open');
      p.style.height = '0px';
      p.offsetHeight;
      p.style.height = p.scrollHeight + 'px';
      const onEnd = event => {
        if (event.propertyName !== 'height') return;
        p.removeEventListener('transitionend', onEnd);
        if (el.classList.contains('is-open')) finish(el, true);
      };
      p.addEventListener('transitionend', onEnd);
    } else {
      p.style.height = p.scrollHeight + 'px';
      p.offsetHeight;
      el.classList.remove('is-open');
      p.style.height = '0px';
      const onEnd = event => {
        if (event.propertyName !== 'height') return;
        p.removeEventListener('transitionend', onEnd);
        if (!el.classList.contains('is-open')) finish(el, false);
      };
      p.addEventListener('transitionend', onEnd);
    }
  }

  items.forEach(el => {
    const summary = el.querySelector('summary');
    if (!summary) return;
    summary.addEventListener('click', event => {
      event.preventDefault();
      const willOpen = !el.classList.contains('is-open');
      items.forEach(other => {
        if (other !== el && other.classList.contains('is-open')) setOpen(other, false);
      });
      setOpen(el, willOpen);
    });
  });

  // Keep height in sync if type reflow changes answer size while open.
  window.addEventListener('resize', () => {
    items.forEach(el => {
      if (!el.classList.contains('is-open')) return;
      const p = panel(el);
      if (p && p.style.height === 'auto') return;
      if (p) p.style.height = 'auto';
    });
  });
})();
