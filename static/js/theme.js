/* Preferência visual aplicada antes da renderização; sem alterar o estudo. */
(() => {
  'use strict';

  const KEY = 'foco.theme';
  const root = document.documentElement;
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const icons = {
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
    dark: '<path d="M20.5 14.2A8.7 8.7 0 0 1 9.8 3.5 8.8 8.8 0 1 0 20.5 14.2Z"/>',
  };
  let preference = readPreference();
  let current = preference || (systemTheme.matches ? 'dark' : 'light');
  let button;
  let icon;
  let label;

  function normalize(value) {
    return value === 'light' || value === 'dark' ? value : null;
  }

  function readPreference() {
    try { return normalize(localStorage.getItem(KEY)); }
    catch { return null; }
  }

  function applyTheme(value) {
    current = normalize(value) || 'light';
    const dark = current === 'dark';
    root.dataset.theme = current;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = dark ? '#0b1322' : '#0e2345';
    const appleBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (appleBar) appleBar.content = dark ? 'black-translucent' : 'default';
    if (button) {
      const action = dark ? 'Ativar modo dia' : 'Ativar modo noite';
      button.setAttribute('aria-label', action);
      button.setAttribute('title', action);
      button.setAttribute('aria-pressed', String(dark));
    }
    if (icon) icon.innerHTML = icons[current];
    if (label) label.textContent = dark ? 'Noite' : 'Dia';
  }

  function toggleTheme() {
    preference = current === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, preference); }
    catch { /* O botão continua funcionando nesta página sem armazenamento. */ }
    applyTheme(preference);
  }

  function bindControls() {
    button = document.getElementById('themeToggle');
    icon = document.getElementById('themeToggleIcon');
    label = document.getElementById('themeToggleLabel');
    button?.addEventListener('click', toggleTheme);
    applyTheme(current);

    const header = document.getElementById('stickyHeader');
    if (!header) return;
    let previousHeight = -1;
    const measureHeader = () => {
      const height = Math.ceil(header.getBoundingClientRect().height);
      if (height === previousHeight) return;
      previousHeight = height;
      root.style.setProperty('--app-header-height', `${height}px`);
    };
    measureHeader();
    if ('ResizeObserver' in window) new ResizeObserver(measureHeader).observe(header);
    window.addEventListener('resize', measureHeader, { passive: true });
    window.visualViewport?.addEventListener('resize', measureHeader, { passive: true });
  }

  applyTheme(current);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindControls, { once: true });
  } else {
    bindControls();
  }

  systemTheme.addEventListener?.('change', event => {
    if (preference === null) applyTheme(event.matches ? 'dark' : 'light');
  });
  window.addEventListener('storage', event => {
    if (event.key !== KEY && event.key !== null) return;
    preference = event.key === KEY ? normalize(event.newValue) : readPreference();
    applyTheme(preference || (systemTheme.matches ? 'dark' : 'light'));
  });
})();
