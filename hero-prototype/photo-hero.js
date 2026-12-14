(() => {
  const section = document.querySelector('.photo-hero');
  const burger = document.querySelector('.masthead .photo-menu');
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

  const desktopMotion = matchMedia('(min-width: 981px) and (prefers-reduced-motion: no-preference)');
  let stopLoop;
  function updateSubject() {
    const [scene, shirt] = choice.value.split('-');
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

  function show(scene, shirt) {
    const background = scene === 'sea' ? 'background-sea.webp?v=sky3' : 'background-desert.webp?v=sand5';
    landscape.src = new URL(background, directory).href;
    updateSubject();
  }

  choice.value = scene + '-' + shirt;
  show(scene, shirt);
  choice.addEventListener('change', () => {
    const [scene, shirt] = choice.value.split('-');
    show(scene, shirt);
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    url.searchParams.set('scene', scene);
    url.searchParams.set('shirt', shirt);
    history.replaceState(null, '', url);
  });
  // Full-screen mobile menu: the burger opens a solid dark overlay that covers
  // the whole screen, reusing the shared full-screen menu styling.
  if (burger) setupMobileMenu(burger);
  setupStickyHeader();

  function setupStickyHeader() {
    const source = section.querySelector('.masthead');
    if (!source) return;
    const sticky = source.cloneNode(true);
    sticky.classList.add('photo-sticky');
    sticky.classList.remove('masthead');
    // Keep the burger: below 980px sticky hides desktop-nav, so without it only
    // the CTA remains and looks like the menu was replaced by a button.
    const stickyBurger = sticky.querySelector('.photo-menu');
    if (stickyBurger) setupMobileMenu(stickyBurger);
    // Keep roll labels as-is; hero.js will re-split on fonts.ready if needed.
    document.body.append(sticky);
    const lightSections = '.terminal-features, .rubin-ai, .pay, .rubin-press, .rubin-app, .rubin-faq, .rubin-final-cta';
    const navMap = {
      terminal: 'terminal', agent: 'agent', payments: 'agent',
      earn: 'earn', press: 'press', network: 'network', app: 'network',
      faq: 'network', trade: 'network'
    };
    const navLinks = () => document.querySelectorAll('.desktop-nav a, .photo-sticky .desktop-nav a, .mobile-menu__links a');
    let queued = false;
    const update = () => {
      queued = false;
      const pastHero = section.getBoundingClientRect().bottom <= 8;
      sticky.classList.toggle('is-visible', pastHero);
      const edge = pastHero
        ? sticky.getBoundingClientRect().bottom + 24
        : Math.max(80, innerHeight * 0.2);
      const sections = [...document.querySelectorAll('body > section[id], body > footer[id]')];
      const current = sections.find(el => {
        const r = el.getBoundingClientRect();
        return r.top <= edge && r.bottom > edge;
      });
      if (pastHero) sticky.classList.toggle('is-over-light', Boolean(current?.matches(lightSections)));
      const activeId = navMap[current?.id] || null;
      navLinks().forEach(link => {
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
    update();
  }

  function buildMobileMenu() {
    const dialog = document.createElement('dialog');
    dialog.className = 'mobile-menu';
    dialog.id = 'hero-mobile-menu';
    dialog.setAttribute('aria-label', 'Меню');

    const top = document.createElement('div');
    top.className = 'mobile-menu__top';
    const logoSource = section.querySelector('.masthead > a');
    if (logoSource) {
      const logo = logoSource.cloneNode(true);
      logo.classList.add('mobile-menu__logo');
      top.append(logo);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'mobile-menu__close';
    close.autofocus = true;
    close.setAttribute('aria-label', 'Закрыть меню');
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    top.append(close);

    const links = document.createElement('nav');
    links.className = 'mobile-menu__links';
    links.setAttribute('aria-label', 'Основное меню');
    [...section.querySelectorAll('.desktop-nav a')].forEach(source => {
      const link = document.createElement('a');
      link.setAttribute('href', source.getAttribute('href'));
      link.textContent = source.textContent;
      links.append(link);
    });

    const ctaSource = section.querySelector('.main-cta');
    const cta = document.createElement('a');
    cta.className = 'mobile-menu__cta';
    cta.href = ctaSource?.getAttribute('href') || 'https://rubin.trade/';
    cta.setAttribute('aria-label', ctaSource?.getAttribute('aria-label') || 'Начать торговлю');
    cta.textContent = 'Начать торговлю';

    dialog.append(top, links, cta);
    document.body.append(dialog);
    return dialog;
  }

  function ensureMenuCta(dialog) {
    if (dialog.querySelector('.mobile-menu__cta')) return;
    const ctaSource = section.querySelector('.main-cta');
    const cta = document.createElement('a');
    cta.className = 'mobile-menu__cta';
    cta.href = ctaSource?.getAttribute('href') || 'https://rubin.trade/';
    cta.setAttribute('aria-label', ctaSource?.getAttribute('aria-label') || 'Начать торговлю');
    cta.textContent = 'Начать торговлю';
    dialog.append(cta);
  }

  function setupMobileMenu(trigger) {
    // Reuse the shared overlay if the sticky header already built one.
    const dialog = document.querySelector('dialog.mobile-menu') || buildMobileMenu();
    ensureMenuCta(dialog);
    let previousFocus = null;
    let savedOverflow = null;

    function open() {
      if (dialog.open) return;
      previousFocus = document.activeElement;
      dialog.showModal();
      savedOverflow = { body: document.body.style.overflow, html: document.documentElement.style.overflow };
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      trigger.setAttribute('aria-expanded', 'true');
    }
    function close() { if (dialog.open) dialog.close(); }

    trigger.addEventListener('click', open);
    dialog.querySelector('.mobile-menu__close')?.addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('click', event => { if (event.target.closest('a')) close(); });
    dialog.addEventListener('close', () => {
      trigger.setAttribute('aria-expanded', 'false');
      if (savedOverflow) {
        document.body.style.overflow = savedOverflow.body;
        document.documentElement.style.overflow = savedOverflow.html;
        savedOverflow = null;
      }
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
      previousFocus = null;
    });
  }
})();
