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
  const phone = matchMedia('(max-width: 700px), (max-height: 500px) and (max-width: 1000px), (max-width: 1100px) and (max-aspect-ratio: 4/5), (max-width: 1366px) and (max-height: 1100px) and (min-aspect-ratio: 1/1) and (max-aspect-ratio: 3/2)');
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
    const navMap = {
      terminal: 'terminal', agent: 'agent', earn: 'earn', press: 'press', network: 'network'
    };
    const navLinks = () => document.querySelectorAll('.desktop-nav a, .photo-sticky .desktop-nav a, .mobile-menu__links a');
    let queued = false;
    const update = () => {
      queued = false;
      const pastHero = section.getBoundingClientRect().bottom <= sticky.offsetHeight + 2;
      sticky.classList.toggle('is-visible', pastHero);
      const edge = pastHero
        ? anchorEdge + 2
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
      link.textContent = source.getAttribute('aria-label') || source.textContent;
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

  function setupMobileMenu() {
    // Both headers share a single modal, scroll lock and return-focus target.
    const triggers = document.querySelectorAll('.photo-menu[aria-controls="hero-mobile-menu"]');
    if (!triggers.length) return;
    const dialog = buildMobileMenu();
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
      // Leave navigation to the original link, including the preview's extra links.
      if (link.getAttribute('href').startsWith('#')) close();
      else finish();
    });
    dialog.addEventListener('close', restore);
  }
})();
