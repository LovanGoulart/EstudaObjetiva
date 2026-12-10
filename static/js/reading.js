/* Aplica a preferência antes de desenhar o conteúdo; funciona também na página offline. */
(() => {
  'use strict';

  // Escala recalibrada: a antiga ampliação global não é reaplicada na atualização.
  const STORAGE_KEY = 'foco.reading.scale.v2';
  const levels = ['comfortable', 'large', 'extra-large'];
  const labels = ['Normal', 'Maior', 'Ampliado'];
  const root = document.documentElement;
  let current = readPreference();
  let decrease;
  let increase;
  let indicator;

  function normalize(value) {
    return levels.includes(value) ? value : levels[0];
  }

  function readPreference() {
    try {
      return normalize(localStorage.getItem(STORAGE_KEY));
    } catch {
      return levels[0];
    }
  }

  function applyPreference(value, persist = false) {
    current = normalize(value);
    root.dataset.readingSize = current;

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, current);
      } catch {
        // A escolha continua ativa nesta página mesmo com armazenamento bloqueado.
      }
    }

    const index = levels.indexOf(current);
    if (decrease) decrease.disabled = index === 0;
    if (increase) increase.disabled = index === levels.length - 1;
    if (indicator) indicator.textContent = labels[index];
  }

  function changeBy(amount) {
    const nextIndex = Math.min(levels.length - 1, Math.max(0, levels.indexOf(current) + amount));
    applyPreference(levels[nextIndex], true);
  }

  function bindControls() {
    decrease = document.getElementById('readingDecrease');
    increase = document.getElementById('readingIncrease');
    indicator = document.getElementById('readingSizeValue');
    decrease?.addEventListener('click', () => changeBy(-1));
    increase?.addEventListener('click', () => changeBy(1));
    applyPreference(current);
  }

  // A alteração é somente visual: não navega, não recarrega e não recria a questão.
  applyPreference(current);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindControls, { once: true });
  } else {
    bindControls();
  }

  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) applyPreference(event.newValue);
    else if (event.key === null) applyPreference(readPreference());
  });
})();
