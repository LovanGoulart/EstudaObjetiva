'use strict';
/* Tema do aparelho, independente do progresso e da conta. */
(() => {
  const KEY = 'foco-concursos-theme-v1';
  const root = document.documentElement;
  let theme = 'light';
  try { if (localStorage.getItem(KEY) === 'dark') theme = 'dark'; } catch (_) {}
  function apply() {
    const dark = theme === 'dark';
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#111827' : '#245db2';
    const button = document.getElementById('themeToggle');
    if (button) {
      const label = dark ? 'Ativar modo claro' : 'Ativar modo noturno';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }
  // Aplica antes da pintura para evitar claridade ao reabrir o aplicativo.
  apply();
  function bind() {
    apply();
    const button = document.getElementById('themeToggle');
    if (!button) return;
    button.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, theme); } catch (_) {}
      apply();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, {once:true});
  else bind();
  window.addEventListener('storage', event => {
    if (event.key === KEY || event.key === null) {
      theme = event.newValue === 'dark' ? 'dark' : 'light';
      apply();
    }
  });
})();
