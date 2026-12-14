(() => {
  'use strict';
  const header = document.querySelector('.nav');
  const navigation = header?.querySelector('.nav__mid');
  const actions = header?.querySelector('.nav__actions');
  const theme = header?.querySelector('.theme-switch');
  const cta = header?.querySelector('.nav__cta');
  const brand = header?.querySelector('.nav__logo');
  if (!header || !navigation || !actions || !theme || !cta || !brand) return;

  const mobile = matchMedia('(max-width: 1500px)');
  const themeHome = document.createComment('Desktop theme control');
  theme.before(themeHome);
  const shortCta = document.createElement('span');
  shortCta.className = 'mobile-cta-label';
  shortCta.setAttribute('aria-hidden', 'true');
  cta.append(shortCta);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'mobile-menu-toggle';
  toggle.setAttribute('aria-haspopup', 'dialog');
  toggle.setAttribute('aria-controls', 'rubin-mobile-menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>';
  actions.append(toggle);

  const dialog = document.createElement('dialog');
  dialog.id = 'rubin-mobile-menu';
  dialog.className = 'mobile-menu';
  const top = document.createElement('div');
  top.className = 'mobile-menu__top';
  const logo = brand.cloneNode(true);
  logo.className = 'mobile-menu__logo';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'mobile-menu__close';
  close.autofocus = true;
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  top.append(logo, close);
  const links = document.createElement('nav');
  links.className = 'mobile-menu__links';
  // Plain links avoid duplicating the desktop per-letter hover animation.
  const sourceLinks = [...navigation.querySelectorAll('a')];
  const menuLinks = sourceLinks.map(source => {
    const link = document.createElement('a');
    link.setAttribute('href', source.getAttribute('href'));
    for (const attribute of ['target', 'rel']) {
      if (source.hasAttribute(attribute)) link.setAttribute(attribute, source.getAttribute(attribute));
    }
    links.append(link);
    return link;
  });
  const settings = document.createElement('div');
  settings.className = 'mobile-menu__settings';
  const themeLabel = document.createElement('p');
  themeLabel.className = 'mobile-menu__theme-label';
  settings.append(themeLabel);
  const menuCta = document.createElement('a');
  menuCta.className = 'mobile-menu__cta';
  menuCta.href = cta.getAttribute('href') || 'https://rubin.trade/';
  menuCta.setAttribute('aria-label', cta.getAttribute('aria-label') || 'Начать торговлю');
  menuCta.textContent = 'Начать торговлю';
  dialog.append(top, links, settings, menuCta);
  document.body.append(dialog);

  const labels = {
    ru: ['Терминал', 'AI-агент', 'Доход', 'О нас пишут', 'Сеть Rubin', 'Своя биржа', 'Вопросы и ответы'],
    en: ['Terminal', 'AI agent', 'Earn', 'In the press', 'Rubin network', 'Your exchange', 'FAQ']
  };
  function setText(element, value) { if (element.textContent !== value) element.textContent = value; }
  function setLabel(element, value) { if (element.getAttribute('aria-label') !== value) element.setAttribute('aria-label', value); }
  function localize() {
    const english = document.documentElement.lang.startsWith('en');
    setText(shortCta, english ? 'Trade' : 'Торговать');
    setText(themeLabel, english ? 'Color theme' : 'Цветовая тема');
    setLabel(toggle, english ? 'Open menu' : 'Открыть меню');
    setLabel(close, english ? 'Close menu' : 'Закрыть меню');
    setLabel(dialog, english ? 'Site menu' : 'Меню сайта');
    setLabel(links, english ? 'Main navigation' : 'Основное');
    menuLinks.forEach((link, index) => setText(link, labels[english ? 'en' : 'ru'][index] || sourceLinks[index].getAttribute('aria-label') || sourceLinks[index].textContent));
  }

  let previousFocus = null;
  let savedOverflow = null;
  function release() {
    toggle.setAttribute('aria-expanded', 'false');
    if (savedOverflow) {
      document.body.style.overflow = savedOverflow.body;
      document.documentElement.style.overflow = savedOverflow.html;
      savedOverflow = null;
    }
    if (mobile.matches && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  }
  function dismiss() { if (dialog.open) dialog.close(); }
  toggle.addEventListener('click', () => {
    if (dialog.open || !mobile.matches) return;
    localize();
    previousFocus = document.activeElement;
    dialog.showModal();
    savedOverflow = { body: document.body.style.overflow, html: document.documentElement.style.overflow };
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    toggle.setAttribute('aria-expanded', 'true');
  });
  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('close', release);
  dialog.addEventListener('click', event => { if (event.target.closest('a')) { dismiss(); release(); } });
  function updateLayout() {
    if (mobile.matches) settings.append(theme);
    else { dismiss(); release(); themeHome.after(theme); }
  }
  mobile.addEventListener('change', updateLayout);
  new MutationObserver(localize).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('rubin:languagechange', localize);
  localize();
  updateLayout();
})();
