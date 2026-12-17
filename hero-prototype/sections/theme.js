(() => {
  const root = document.documentElement;
  const key = 'rubin-theme';
  const query = new URLSearchParams(location.search);
  const initial = query.get('theme');
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  // Ссылка для просмотра не меняет сохранённый выбор.
  let dark = (['dark', 'light'].includes(initial) ? initial : saved) === 'dark';
  if (query.get('surface') === 'cut') root.dataset.surface = 'cut';

  function apply() {
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelectorAll('.night-switch').forEach(button => {
      button.setAttribute('aria-pressed', String(dark));
    });
  }

  apply();
  // Закреплённая шапка клонируется перед DOMContentLoaded.
  document.addEventListener('DOMContentLoaded', apply);
  document.addEventListener('click', event => {
    if (!event.target.closest('.night-switch')) return;
    dark = !dark;
    apply();
    try { localStorage.setItem(key, root.dataset.theme); } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('theme')) {
      url.searchParams.set('theme', root.dataset.theme);
      history.replaceState(history.state, '', url);
    }
  });
})();
