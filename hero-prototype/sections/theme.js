(() => {
  const key = 'rubin-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference = 'dark';
  try { preference = localStorage.getItem(key) || 'dark'; } catch (_) {}
  if (!['light', 'dark', 'system'].includes(preference)) preference = 'dark';
  function apply() {
    document.documentElement.dataset.theme = preference === 'system' ? (system.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.themePreference = preference;
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === preference)));
  }
  apply();
  system.addEventListener('change', () => { if (preference === 'system') apply(); });
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', () => {
      preference = button.dataset.themeChoice;
      try { localStorage.setItem(key, preference); } catch (_) {}
      apply();
    }));
    apply();
  });
})();
