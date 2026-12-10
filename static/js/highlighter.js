/* Marca-texto de estudo: intervalos de texto, sem alterar respostas ou conteúdo. */
(() => {
  'use strict';
  const PREFIX = 'foco.highlights.v1:';
  const ENABLED_KEY = 'foco.highlighter.enabled';
  const cardStates = new WeakMap();
  const regionStates = new WeakMap();
  const cards = new Set();
  const memory = new Map();
  let enabled = true;
  let gesture = null;
  let selectionCache = [];
  let suppressClick = null;
  let scheduled = false;
  try { enabled = localStorage.getItem(ENABLED_KEY) !== 'false'; } catch (_) { /* Preferência da sessão. */ }

  function fingerprint(text) {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
    return `${text.length}:${(hash >>> 0).toString(36)}`;
  }
  function normalizeRanges(ranges, length) {
    if (!Array.isArray(ranges)) return [];
    const sorted = ranges.slice(0, 1000).filter(r => Array.isArray(r) && r.length === 2 && r.every(Number.isInteger))
      .map(([start, end]) => [Math.max(0, Math.min(length, start)), Math.max(0, Math.min(length, end))])
      .filter(([start, end]) => end > start).sort((a, b) => a[0] - b[0]);
    const result = [];
    for (const range of sorted) {
      const last = result[result.length - 1];
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else result.push(range);
    }
    return result;
  }
  function readRecord(key) {
    if (memory.has(key)) return memory.get(key);
    let record = {version:1, regions:{}};
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      if (value?.version === 1 && value.regions && typeof value.regions === 'object' && !Array.isArray(value.regions)) record = value;
    } catch (_) { /* Dados antigos/inválidos e armazenamento bloqueado não impedem a leitura. */ }
    memory.set(key, record);
    return record;
  }
  function saveRecord(state) {
    memory.set(state.key, state.record);
    try { localStorage.setItem(state.key, JSON.stringify(state.record)); }
    catch (_) { announce(state, 'Marcação mantida nesta sessão. O navegador não permitiu salvar.'); }
  }
  function textNodes(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const result = [];
    while (walker.nextNode()) result.push(walker.currentNode);
    return result;
  }
  function paint(region) {
    const element = region.element;
    for (const mark of element.querySelectorAll('mark[data-foco-highlight]')) mark.replaceWith(...mark.childNodes);
    element.normalize();
    if (!region.ranges.length) return;
    let position = 0;
    for (const node of textNodes(element)) {
      const start = position, end = start + node.length;
      position = end;
      const pieces = region.ranges.filter(([a, b]) => a < end && b > start);
      if (!pieces.length) continue;
      const fragment = document.createDocumentFragment();
      let offset = 0;
      for (const [a, b] of pieces) {
        const left = Math.max(0, a - start), right = Math.min(node.length, b - start);
        if (left > offset) fragment.append(document.createTextNode(node.data.slice(offset, left)));
        const mark = document.createElement('mark');
        mark.setAttribute('data-foco-highlight', '');
        mark.textContent = node.data.slice(left, right);
        fragment.append(mark);
        offset = right;
      }
      if (offset < node.length) fragment.append(document.createTextNode(node.data.slice(offset)));
      node.replaceWith(fragment);
    }
  }
  function announce(state, message) {
    const status = state.tools.querySelector('.highlighter-status');
    if (status.textContent !== message) status.textContent = message;
  }
  function updateTools(state) {
    state.card.classList.toggle('highlighter-on', enabled);
    const toggle = state.tools.querySelector('[data-hl-action="toggle"]');
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.setAttribute('aria-label', enabled ? 'Desativar marca-texto por gesto' : 'Ativar marca-texto por gesto');
    toggle.querySelector('.highlighter-label').textContent = enabled ? 'Marca-texto ligado' : 'Marca-texto desligado';
    state.tools.querySelector('[data-hl-action="clear"]').disabled = !Object.values(state.record.regions).some(item => item?.ranges?.length);
    const hasSelection = selectionCache.some(item => item.region.state === state && item.region.element.isConnected);
    state.tools.querySelector('.highlighter-selection').dataset.hasSelection = String(hasSelection);
    for (const button of state.tools.querySelectorAll('[data-hl-action="mark"],[data-hl-action="erase"]')) button.disabled = !hasSelection;
  }
  function mutateRegion(region, start, end, erase, persist = true) {
    const from = Math.max(0, Math.min(start, end)), to = Math.min(region.text.length, Math.max(start, end));
    if (to <= from) return false;
    let ranges;
    if (erase) {
      ranges = [];
      for (const [a, b] of region.ranges) {
        if (b <= from || a >= to) ranges.push([a, b]);
        else { if (a < from) ranges.push([a, from]); if (b > to) ranges.push([to, b]); }
      }
    } else ranges = [...region.ranges, [from, to]];
    region.ranges = normalizeRanges(ranges, region.text.length);
    region.state.record.regions[region.name] = {fingerprint:region.signature, ranges:region.ranges};
    paint(region);
    if (persist) saveRecord(region.state);
    updateTools(region.state);
    return true;
  }
  function pointOffset(element, x, y) {
    let node, offset;
    if (document.caretPositionFromPoint) {
      const caret = document.caretPositionFromPoint(x, y);
      node = caret?.offsetNode; offset = caret?.offset;
    } else if (document.caretRangeFromPoint) {
      const caret = document.caretRangeFromPoint(x, y);
      node = caret?.startContainer; offset = caret?.startOffset;
    }
    if (!node || (node !== element && !element.contains(node))) return null;
    try {
      const range = document.createRange();
      range.selectNodeContents(element); range.setEnd(node, offset);
      return range.toString().length;
    } catch (_) { return null; }
  }
  function offsetOf(element, node, offset) {
    const range = document.createRange();
    range.selectNodeContents(element); range.setEnd(node, offset);
    return range.toString().length;
  }
  function captureSelection() {
    const selection = getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return [];
    const chosen = selection.getRangeAt(0), result = [];
    for (const state of cards) {
      if (!state.card.isConnected) continue;
      for (const region of state.regions.values()) {
        if (!region.element.isConnected || !chosen.intersectsNode(region.element)) continue;
        const range = document.createRange(); range.selectNodeContents(region.element);
        if (chosen.compareBoundaryPoints(Range.START_TO_START, range) > 0) range.setStart(chosen.startContainer, chosen.startOffset);
        if (chosen.compareBoundaryPoints(Range.END_TO_END, range) < 0) range.setEnd(chosen.endContainer, chosen.endOffset);
        try {
          const start = offsetOf(region.element, range.startContainer, range.startOffset);
          const end = offsetOf(region.element, range.endContainer, range.endOffset);
          if (end > start) result.push({region, start, end});
        } catch (_) { /* Uma seleção que termina fora do texto não altera outros elementos. */ }
      }
    }
    return result;
  }
  function registerRegion(state, element, name) {
    if (!element || regionStates.has(element)) return;
    const text = element.textContent, signature = fingerprint(text);
    const saved = state.record.regions[name];
    const region = {element, name, text, signature, state, ranges:saved?.fingerprint === signature ? normalizeRanges(saved.ranges, text.length) : []};
    element.dataset.hlRegion = name;
    regionStates.set(element, region); state.regions.set(name, region); paint(region);
  }
  function registerContent(state) {
    registerRegion(state, state.card.querySelector('.question-statement'), 'statement');
    registerRegion(state, state.card.querySelector('.context-content'), 'context');
    for (const element of state.card.querySelectorAll('.option-text')) registerRegion(state, element, `option-${element.closest('.alternative')?.querySelector('input')?.value || ''}`);
    registerRegion(state, state.card.querySelector('.feedback-body > p:first-of-type'), 'explanation');
    for (const [index, element] of [...state.card.querySelectorAll('.explanation-item')].entries()) registerRegion(state, element, `other-explanation-${index}`);
    registerRegion(state, state.card.querySelector('.explanation-selected .prewrap'), 'selected-explanation');
    registerRegion(state, state.card.querySelector('.tip-box'), 'tip');
  }
  function installCard(card) {
    const user = card.dataset.highlightUser || 'visitante';
    const key = `${PREFIX}${encodeURIComponent(user)}:${encodeURIComponent(card.dataset.questionId)}`;
    let state = cardStates.get(card);
    if (state && state.key === key) { registerContent(state); return; }
    if (state) {
      state.tools.remove(); cards.delete(state);
      for (const region of state.regions.values()) { region.ranges = []; paint(region); regionStates.delete(region.element); }
    }
    const tools = document.createElement('section');
    tools.className = 'highlighter-tools';
    tools.setAttribute('aria-label', 'Marca-texto da questão');
    tools.innerHTML = '<div class="highlighter-main"><button type="button" class="highlighter-toggle" data-hl-action="toggle" aria-pressed="true"><span class="highlighter-swatch" aria-hidden="true"></span><span class="highlighter-label">Marca-texto ligado</span></button><button type="button" data-hl-action="clear" disabled>Limpar marcações</button></div><p class="highlighter-hint">Deslize → para marcar · ← para apagar.<span class="highlighter-mouse-hint"><br>No computador, selecione o texto e use os botões abaixo.</span></p><div class="highlighter-selection"><button type="button" data-hl-action="mark" disabled>Marcar seleção</button><button type="button" data-hl-action="erase" disabled>Apagar seleção</button></div><output class="highlighter-status" aria-live="polite">As marcações ficam neste navegador.</output>';
    const target = card.querySelector('.context-box,.question-statement');
    if (target) target.before(tools); else card.prepend(tools);
    state = {card, key, record:readRecord(key), regions:new Map(), tools};
    cardStates.set(card, state); cards.add(state); registerContent(state); updateTools(state);
    tools.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || !event.target.closest('[data-hl-action="mark"],[data-hl-action="erase"]')) return;
      const selected = captureSelection(); if (selected.length) selectionCache = selected;
      event.preventDefault();
    });
    tools.addEventListener('click', event => {
      const button = event.target.closest('[data-hl-action]'); if (!button) return;
      event.preventDefault(); event.stopPropagation();
      if (button.dataset.hlAction === 'toggle') {
        enabled = !enabled;
        try { localStorage.setItem(ENABLED_KEY, String(enabled)); } catch (_) { /* Sessão atual. */ }
        for (const item of cards) updateTools(item);
        announce(state, enabled ? 'Gesto ativado: direita marca, esquerda apaga.' : 'Gesto desativado. Você pode selecionar texto normalmente.');
      } else if (button.dataset.hlAction === 'clear') {
        state.record.regions = {};
        for (const region of state.regions.values()) { region.ranges = []; paint(region); }
        saveRecord(state); updateTools(state); announce(state, 'Marcações desta questão apagadas.');
      } else {
        const selected = captureSelection(); if (selected.length) selectionCache = selected;
        const parts = selectionCache.filter(item => item.region.state === state && item.region.element.isConnected);
        const erase = button.dataset.hlAction === 'erase';
        for (const {region, start, end} of parts) mutateRegion(region, start, end, erase, false);
        if (parts.length) { saveRecord(state); announce(state, erase ? 'Marcação do trecho apagada.' : 'Trecho marcado em amarelo.'); }
        selectionCache = []; getSelection()?.removeAllRanges(); updateTools(state);
      }
    });
  }
  function scan() {
    scheduled = false;
    for (const state of cards) if (!state.card.isConnected) cards.delete(state);
    for (const card of document.querySelectorAll('.question-card[data-question-id]')) installCard(card);
  }
  function scheduleScan() { if (!scheduled) { scheduled = true; queueMicrotask(scan); } }
  function finishGesture(cancelled) {
    if (!gesture) return;
    const current = gesture; gesture = null;
    current.region.element.classList.remove('highlighter-dragging');
    if (current.locked) {
      suppressClick = {card:current.region.state.card, until:Date.now() + 700};
      if (!cancelled && current.end !== null && mutateRegion(current.region, current.start, current.end, current.erase)) {
        announce(current.region.state, current.erase ? 'Marcação do trecho apagada.' : 'Trecho marcado em amarelo.');
        selectionCache = []; getSelection()?.removeAllRanges();
      }
    }
  }
  function bind() {
    const main = document.getElementById('main'); if (!main) return;
    new MutationObserver(scheduleScan).observe(main, {childList:true, subtree:true, attributes:true, attributeFilter:['data-question-id','data-highlight-user']});
    scan();
    document.addEventListener('selectionchange', () => {
      if (gesture?.locked) return;
      selectionCache = captureSelection();
      for (const state of cards) updateTools(state);
    });
    document.addEventListener('pointerdown', event => {
      suppressClick = null;
      if (!event.isPrimary) { finishGesture(true); return; }
      if (!enabled || !['touch','pen'].includes(event.pointerType)) return;
      const element = event.target.closest?.('[data-hl-region]');
      const region = element && regionStates.get(element);
      if (!region) return;
      const start = pointOffset(element, event.clientX, event.clientY);
      if (start === null) return;
      gesture = {region, id:event.pointerId, x:event.clientX, y:event.clientY, start, end:start, locked:false, erase:false};
    }, {passive:true});
    document.addEventListener('pointermove', event => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
      if (!gesture.locked) {
        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { finishGesture(true); return; }
        if (Math.abs(dx) < 18 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        gesture.locked = true; gesture.erase = dx < 0;
        gesture.region.element.classList.add('highlighter-dragging');
      }
      const offset = pointOffset(gesture.region.element, event.clientX, event.clientY);
      if (offset !== null) gesture.end = offset;
    }, {passive:true});
    document.addEventListener('pointerup', event => { if (gesture?.id === event.pointerId) finishGesture(false); }, {passive:true});
    document.addEventListener('pointercancel', event => { if (gesture?.id === event.pointerId) finishGesture(true); }, {passive:true});
    document.addEventListener('click', event => {
      if (!suppressClick || Date.now() > suppressClick.until || !suppressClick.card.contains(event.target)) return;
      event.preventDefault(); event.stopImmediatePropagation(); suppressClick = null;
    }, true);
    window.addEventListener('storage', event => {
      if (event.key === ENABLED_KEY) {
        enabled = event.newValue !== 'false'; for (const state of cards) updateTools(state); return;
      }
      if (!event.key?.startsWith(PREFIX)) return;
      memory.delete(event.key);
      for (const state of cards) if (state.key === event.key) {
        state.record = readRecord(state.key);
        for (const region of state.regions.values()) {
          const saved = state.record.regions[region.name];
          region.ranges = saved?.fingerprint === region.signature ? normalizeRanges(saved.ranges, region.text.length) : [];
          paint(region);
        }
        updateTools(state);
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, {once:true}); else bind();
})();
