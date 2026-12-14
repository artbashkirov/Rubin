/* Scroll reveal: fade/rise elements in as they enter the viewport.
   The hidden state is gated on html.reveal (set in an inline head script only
   when motion is allowed), so reduced-motion users never get the hidden state. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('reveal')) return;
  if (!('IntersectionObserver' in window)) {
    // No observer support: reveal everything so nothing stays hidden.
    document.querySelectorAll(
      '.rn-title,#terminal-title,#ra-title,#pay-title,#rv-title,#rp-title,#ap-title,.ap-card-title,#rq-title,#rf-title,.rf-sub,.terminal-grid>li,.pay-card,.rv-card,.rq-item,.ap-card,.rf-mark,.rf-button'
    ).forEach(el => el.classList.add('is-revealed'));
    return;
  }

  const selector =
    '.rn-title,#terminal-title,#ra-title,#pay-title,#rv-title,#rp-title,#ap-title,.ap-card-title,#rq-title,#rf-title,.rf-sub,' +
    '.terminal-grid>li,.pay-card,.rv-card,.rq-item,.ap-card,.rf-mark,.rf-button';

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  const targets = [...document.querySelectorAll(selector)];
  // Small stagger inside a group of same-parent siblings.
  targets.forEach((el) => {
    const group = [...(el.parentElement ? el.parentElement.children : [])].filter(c => targets.includes(c));
    const idx = group.indexOf(el);
    if (idx > 0) el.style.transitionDelay = Math.min(idx * 70, 280) + 'ms';
    io.observe(el);
  });
})();
