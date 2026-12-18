(() => {
  const section = document.querySelector('.photo-hero');
  const choice = section.querySelector('.photo-variant');
  const landscape = section.querySelector('.landscape');
  const subject = section.querySelector('.subject');
  const copy = section.querySelector('.photo-copy');
  const directory = new URL('.', landscape.src);

  const measureCopy = () => section.style.setProperty('--copy-end', copy.offsetTop + copy.offsetHeight + 'px');
  const copyObserver = new ResizeObserver(measureCopy);
  copyObserver.observe(section);
  copyObserver.observe(copy);
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene') === 'sea' ? 'sea' : 'desert';
  const shirt = params.get('shirt') === 'white' ? 'white' : 'black';
  const fusedAtStart = params.get('scene') === 'turn' || (!params.has('scene') && !params.has('shirt'));

  const desktopMotion = matchMedia('(min-width: 981px) and (prefers-reduced-motion: no-preference)');
  // Phones and tablets keep the two-layer plate. The sequence only runs on desktop.
  const phone = matchMedia('(max-width: 700px), (max-height: 500px) and (max-width: 1000px), (max-width: 1100px) and (orientation: portrait), (max-width: 1366px) and (max-height: 1100px) and (min-aspect-ratio: 1/1) and (max-aspect-ratio: 3/2)');
  let stopLoop;
  function updateSubject() {
    const [scene, shirt] = (choice.value === 'turn-21' ? 'desert-black' : choice.value).split('-');
    const plate = scene === 'desert' && shirt === 'black';
    section.classList.toggle('is-plate', plate);
    stopLoop?.();
    stopLoop = null;
    if (plate) {
      subject.src = new URL('assets/hero/girl-current.png?v=turn1', new URL('./', location.href)).href;
      return;
    }
    subject.src = new URL('foreground-' + shirt + '-chair-v2.webp?v=chair7', directory).href;
  }
  desktopMotion.addEventListener('change', updateSubject);
  phone.addEventListener('change', () => {
    if (choice.value === 'turn-21') show('desert', 'black');
  });

  function show(scene, shirt) {
    const fused = choice.value === 'turn-21' && !phone.matches;
    section.classList.toggle('is-fused', fused);
    if (fused) {
      section.classList.add('is-plate');
      landscape.src = new URL('background-desert.webp?v=sand5', directory).href;
      stopLoop?.();
      stopLoop = null;
      updateSubject();
      return;
    }
    const background = scene === 'sea' ? 'background-sea.webp?v=sky3' : 'background-desert.webp?v=sand5';
    landscape.src = new URL(background, directory).href;
    updateSubject();
  }

  choice.value = fusedAtStart ? 'turn-21' : scene + '-' + shirt;
  show(scene, shirt);
  choice.addEventListener('change', () => {
    const fused = choice.value === 'turn-21';
    const [scene, shirt] = fused ? ['desert', 'black'] : choice.value.split('-');
    show(scene, shirt);
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    if (choice.value === 'turn-21') {
      url.searchParams.set('scene', 'turn');
      url.searchParams.delete('shirt');
    } else {
      url.searchParams.set('scene', scene);
      url.searchParams.set('shirt', shirt);
    }
    history.replaceState(null, '', url);
  });
  setupStickyHeader();
  setupMobileMenu();

  function setupStickyHeader() {
    const source = section.querySelector('.masthead');
    if (!source) return;
    const sticky = source.cloneNode(true);
    sticky.classList.add('photo-sticky');
    sticky.classList.remove('masthead');
    // Keep roll labels as-is; hero.js will re-split on fonts.ready if needed.
    document.body.append(sticky);
    // The first anchor meets the sticky bar exactly, with no strip of Hero above it.
    const terminal = document.getElementById('terminal');
    let anchorEdge = 0;
    function alignTerminal() {
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      anchorEdge = Math.max(sticky.offsetHeight, padding);
      if (terminal) terminal.style.scrollMarginTop = (sticky.offsetHeight - padding) + 'px';
    }
    alignTerminal();
    new ResizeObserver(alignTerminal).observe(sticky);
    window.addEventListener('resize', alignTerminal);
    const lightSections = '.terminal-features, .rubin-ai, .pay, .rubin-press, .rubin-app, .rubin-faq, .rubin-final-cta';
    const sections = document.querySelectorAll('body > section[id], body > footer[id]');
    let activeId;
    let queued = false;
    const update = () => {
      queued = false;
      const top = sticky.offsetHeight;
      const heroBottom = section.getBoundingClientRect().bottom;
      const pastHero = heroBottom <= top + 2;
      // The surface follows the header edge. The current link follows the
      // section occupying the largest share of the unobscured viewport.
      let surface, current;
      let largest = Math.max(0, heroBottom - top);
      for (const el of sections) {
        const r = el.getBoundingClientRect();
        if (r.top <= anchorEdge + 2 && r.bottom > anchorEdge + 2) surface = el;
        const visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, top);
        if (visible > largest) {
          largest = visible;
          current = el;
        }
      }
      sticky.classList.toggle('is-visible', pastHero);
      if (pastHero) sticky.classList.toggle('is-over-light', Boolean(surface?.matches(lightSections)));
      const next = current?.id;
      if (activeId === next) return;
      activeId = next;
      document.querySelectorAll('.desktop-nav a:not([hidden]), .mobile-menu__links a').forEach(link => {
        const href = link.getAttribute('href') || '';
        if (activeId && href === '#' + activeId) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    const observer = new ResizeObserver(schedule);
    sections.forEach(el => observer.observe(el));
    schedule();
  }

  function setupMobileMenu() {
    // Both headers share a single modal, scroll lock and return-focus target.
    const triggers = document.querySelectorAll('.photo-menu[aria-controls="hero-mobile-menu"]');
    if (!triggers.length) return;
    const dialog = document.getElementById('hero-mobile-menu');
    const header = section.querySelector('.masthead');
    const logo = header.querySelector('a').cloneNode(true);
    logo.classList.add('mobile-menu__logo');
    dialog.querySelector('.mobile-menu__top').prepend(logo);
    const links = dialog.querySelector('.mobile-menu__links');
    for (const source of header.querySelectorAll('.desktop-nav a')) {
      const link = document.createElement('a');
      link.setAttribute('href', source.getAttribute('href'));
      link.textContent = source.getAttribute('aria-label') || source.textContent;
      links.append(link);
    }
    dialog.querySelector('.mobile-menu__cta').href = header.querySelector('.header-cta').href;
    dialog.querySelector('.play-badge').href = document.querySelector('#app a.ap-btn').href;
    dialog.querySelector('.languages').before(header.querySelector('.night-switch').cloneNode(true));
    const root = document.documentElement;
    let opener, bodyOverflow, rootOverflow, exit;

    function open(event) {
      if (dialog.open && !exit) return;
      exit = null;
      opener?.setAttribute('aria-expanded', 'false');
      opener = event.currentTarget;
      opener.setAttribute('aria-expanded', 'true');
      if (!dialog.open) {
        bodyOverflow = document.body.style.overflow;
        rootOverflow = root.style.overflow;
        document.body.style.overflow = root.style.overflow = 'hidden';
        dialog.showModal();
        dialog.scrollTop = 0;
        // Establish the off-screen position before transitioning into view.
        dialog.getBoundingClientRect();
      }
      dialog.classList.add('is-open');
    }

    function restore() {
      if (dialog.open || !opener) return;
      exit = null;
      dialog.classList.remove('is-open');
      document.body.style.overflow = bodyOverflow;
      root.style.overflow = rootOverflow;
      opener.setAttribute('aria-expanded', 'false');
      opener.focus({ preventScroll: true });
      opener = null;
    }

    function finish() {
      dialog.close();
      restore();
    }

    function close() {
      if (!dialog.open || exit) return;
      dialog.classList.remove('is-open');
      const slide = dialog.getAnimations().find(a => a.transitionProperty === 'transform');
      if (!slide) return finish();
      exit = slide;
      // Reopening reverses the transition. A preference change can cancel it.
      const done = () => { if (exit === slide) finish(); };
      slide.finished.then(done, done);
    }

    triggers.forEach(trigger => trigger.addEventListener('click', open));
    dialog.querySelector('.mobile-menu__close')?.addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      if (link.getAttribute('href').startsWith('#')) close();
      else finish();
    });
    dialog.addEventListener('close', restore);
    matchMedia('(min-width: 981px)').addEventListener('change', event => {
      if (event.matches && dialog.open) finish();
    });
  }
})();
