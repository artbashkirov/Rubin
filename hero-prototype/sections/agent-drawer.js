(() => {
  'use strict';
  const root = document.querySelector('#agent');
  const cta = root && root.querySelector('.ra-model-cta');
  if (!cta) return;

  const icons = '../assets/landing/model-icons/';
  const server = { name: 'Rubin Mainnet', url: 'https://mcp.mainnet.rubin.trade/mcp' };
  const guide = 'https://vc.ru/crypto/3034556-podklyuchenie-ai-agenta-k-torgovle-na-kripto-birzhe';
  const copyStep = { text: 'Скопируйте адрес MCP-сервера Rubin', copy: server.url };
  const models = {
    ChatGPT: {
      wordmark: 'chatgpt-wordmark.svg',
      label: 'Подключение ChatGPT к Rubin',
      steps: [
        copyStep,
        { text: 'В веб-версии ChatGPT откройте Settings → Security and login и включите Developer mode. В мобильном приложении этого режима нет.', action: ['открыть настройки chatgpt', 'https://chatgpt.com/#settings'] },
        { text: 'В разделе Plugins выберите Browse plugins, нажмите + и New Plugin. Название — «Rubin Mainnet», Server URL — адрес из шага 1, Authentication — OAuth.' },
        { text: 'Сохраните плагин, подключите его, войдите на бирже Rubin и получите торговый ключ.' }
      ]
    },
    Claude: {
      icon: 'claude.svg',
      wordmark: 'claude-wordmark.svg',
      lockup: true,
      label: 'Подключение Claude к Rubin',
      steps: [
        copyStep,
        { text: 'Откройте Claude — коннектор Rubin откроется уже заполненным, останется нажать Add. Перед этим войдите в Claude в этом браузере.', action: ['открыть настройки claude', 'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=' + encodeURIComponent(server.name) + '&connectorUrl=' + encodeURIComponent(server.url)] },
        { text: 'Если окно не появилось, добавьте коннектор вручную: Customize → Connectors → Add custom connector. Название — «Rubin Mainnet», адрес — из шага 1.' },
        { text: 'Нажмите Connect у коннектора Rubin Mainnet, войдите на бирже Rubin и получите торговый ключ.' }
      ]
    },
    Grok: {
      wordmark: 'grok-wordmark.svg',
      label: 'Подключение Grok к Rubin',
      steps: [
        copyStep,
        { text: 'Откройте в Grok раздел Skills and Connectors, выберите New Connector, затем Custom.', action: ['открыть настройки grok', 'https://grok.com/connectors'] },
        { text: 'Название — «Rubin Mainnet», в Server URL вставьте адрес из шага 1 и нажмите Add Connector.' },
        { text: 'Войдите на бирже Rubin в окне, которое откроет Grok, и получите торговый ключ.' }
      ]
    }
  };

  const copyIcon = '<svg class="ra-drawer-copy-icon" viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="1.5"/><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7"/></svg>';
  const checkIcon = '<svg class="ra-drawer-done-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>';

  const dialog = document.createElement('dialog');
  dialog.className = 'ra-drawer';
  dialog.innerHTML = `
    <div class="ra-drawer-scrim"></div>
    <div class="ra-drawer-card">
      <div class="ra-drawer-head ra-drawer-row">
        <div class="ra-drawer-brand" aria-hidden="true">
          <img class="ra-drawer-mark" alt="">
          <img class="ra-drawer-wordmark" alt="">
        </div>
        <button class="ra-drawer-close" type="button" aria-label="Закрыть">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <div class="ra-drawer-scroll">
        <ol class="ra-drawer-steps"></ol>
        <p class="ra-drawer-note ra-drawer-row">До первой сделки задайте агенту лимиты риска и начните с доступа только к чтению. <a href="${guide}" target="_blank" rel="noopener">Подробная инструкция</a></p>
      </div>
      <p class="ra-drawer-status" role="status"></p>
    </div>`;
  document.body.append(dialog);

  const $ = selector => dialog.querySelector(selector);
  const status = $('.ra-drawer-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let opening = 0, closing = 0, openedAt = 0;

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }
  function step(index, data) {
    const item = node('li', 'ra-drawer-step ra-drawer-row');
    item.append(node('span', 'ra-drawer-num', String(index).padStart(2, '0')));
    const body = node('div', 'ra-drawer-step-body');
    body.append(node('p', null, data.text));
    if (data.copy) {
      const copy = node('button', 'ra-drawer-copy');
      copy.type = 'button';
      copy.dataset.copy = data.copy;
      copy.setAttribute('aria-label', 'Скопировать адрес MCP-сервера');
      copy.append(node('span', null, data.copy));
      copy.insertAdjacentHTML('beforeend', copyIcon + checkIcon);
      body.append(copy);
    }
    if (data.action) {
      const link = node('a', 'ra-drawer-action', data.action[0]);
      link.href = data.action[1];
      link.target = '_blank';
      link.rel = 'noopener';
      body.append(link);
    }
    item.append(body);
    return item;
  }

  function render(name) {
    const model = models[name] || models.ChatGPT;
    dialog.setAttribute('aria-label', model.label);
    const brand = $('.ra-drawer-brand');
    brand.classList.toggle('is-lockup', !!model.lockup);
    const mark = $('.ra-drawer-mark');
    if (model.icon) mark.src = icons + model.icon;
    else mark.removeAttribute('src');
    $('.ra-drawer-wordmark').src = icons + model.wordmark;
    $('.ra-drawer-steps').replaceChildren(...model.steps.map((data, n) => step(n + 1, data)));
    dialog.querySelectorAll('.ra-drawer-row').forEach((row, n) => row.style.setProperty('--delay', 280 + n * 80 + 'ms'));
    $('.ra-drawer-scroll').scrollTop = 0;
  }

  function open(name) {
    clearTimeout(closing);
    closing = 0;
    cancelAnimationFrame(opening);
    render(name);
    if (!dialog.open) dialog.showModal();
    openedAt = scrollY;
    addEventListener('scroll', onScroll, { passive: true });
    if (reduced.matches) dialog.classList.add('is-open');
    else opening = requestAnimationFrame(() => {
      opening = requestAnimationFrame(() => dialog.classList.add('is-open'));
    });
  }
  function close() {
    if (!dialog.open || closing) return;
    cancelAnimationFrame(opening);
    removeEventListener('scroll', onScroll);
    const visible = dialog.classList.contains('is-open');
    dialog.classList.remove('is-open');
    if (reduced.matches || !visible) dialog.close();
    else closing = setTimeout(() => {
      closing = 0;
      dialog.close();
    }, 300);
  }
  function onScroll() { if (Math.abs(scrollY - openedAt) > 8) close(); }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      // file:// pages have no async clipboard.
      const area = node('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      dialog.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
  }

  dialog.addEventListener('click', event => {
    const copy = event.target.closest('.ra-drawer-copy');
    if (copy) {
      copyText(copy.dataset.copy).then(() => {
        copy.classList.add('is-done');
        status.textContent = 'Скопировано';
        clearTimeout(copy.timer);
        copy.timer = setTimeout(() => { copy.classList.remove('is-done'); status.textContent = ''; }, 1600);
      });
      return;
    }
    if (event.target.closest('.ra-drawer-close') || event.target.classList.contains('ra-drawer-scrim')) close();
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });

  cta.setAttribute('aria-haspopup', 'dialog');
  cta.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    const tab = root.querySelector('.ra-tabs [aria-selected="true"]');
    open(tab ? tab.getAttribute('aria-label') : 'ChatGPT');
  });
})();
