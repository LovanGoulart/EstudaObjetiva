/* Foco Concurso: instalação opcional, sem redirecionamentos ou recargas forçadas. */
(() => {
  'use strict';

  const HINT_KEY = 'foco.pwa.installation-hint';
  const DISMISS_KEY = 'foco.pwa.promotion-dismissed-until';
  const WEEK = 7 * 24 * 60 * 60 * 1000;
  const HINT_LIFETIME = 90 * 24 * 60 * 60 * 1000;
  const APP_ID = new URL('/', location.origin).href;
  const MANIFEST_URL = new URL('/manifest.webmanifest', location.origin).href;
  const modes = ['standalone', 'fullscreen', 'minimal-ui'].map(mode => matchMedia(`(display-mode: ${mode})`));
  const $ = selector => document.querySelector(selector);
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const state = {
    deferredPrompt: null,
    confirmed: false,
    hint: readHint(),
    pending: false,
    registration: null,
    detectionSerial: 0,
    ignoreDetection: false,
    feedbackTimer: null,
    dialogMode: null,
  };

  function readValue(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function writeValue(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch { /* Instalação continua funcionando quando o armazenamento é bloqueado. */ }
  }
  function readHint() {
    try {
      const hint = JSON.parse(readValue(HINT_KEY));
      if (hint && typeof hint.at === 'number' && Date.now() - hint.at < HINT_LIFETIME && hint.at <= Date.now()) return hint;
    } catch { /* Preferência ausente ou inválida. */ }
    return null;
  }
  function rememberInstallation(source) {
    state.hint = { at: Date.now(), source };
    writeValue(HINT_KEY, JSON.stringify(state.hint));
  }
  function isStandalone() {
    return navigator.standalone === true || modes.some(mode => mode.matches);
  }
  function hasInstallAPI() {
    return window.isSecureContext && typeof navigator.install === 'function';
  }
  function hasInstallationEvidence() {
    return state.confirmed || !!state.hint;
  }
  function promotionDismissed() {
    const until = Number(readValue(DISMISS_KEY));
    return Number.isFinite(until) && until > Date.now();
  }
  function closeSidebar() {
    $('#sidebar')?.classList.remove('open');
    if ($('#sidebarBackdrop')) $('#sidebarBackdrop').hidden = true;
    $('#mobileMenuToggle')?.setAttribute('aria-expanded', 'false');
  }
  function feedback(message, offerHelp = false) {
    clearTimeout(state.feedbackTimer);
    const box = $('#pwaFeedback');
    box.textContent = message;
    if (offerHelp) {
      const help = document.createElement('button');
      help.type = 'button';
      help.className = 'pwa-feedback-help';
      help.dataset.pwaAction = 'instructions';
      help.textContent = 'Ver orientações';
      box.append(help);
    }
    box.hidden = false;
    const dialogStatus = $('#pwaDialogStatus');
    if (dialogStatus && $('#pwaDialog').open) {
      dialogStatus.textContent = message;
      dialogStatus.hidden = false;
    }
    state.feedbackTimer = setTimeout(() => { box.hidden = true; }, 10000);
  }
  function setPending(pending) {
    state.pending = pending;
    document.querySelectorAll('[data-pwa-action="primary"], [data-pwa-action="open"], [data-pwa-action="install"]').forEach(button => {
      button.disabled = pending;
      button.setAttribute('aria-busy', String(pending));
    });
  }
  function render() {
    const standalone = isStandalone();
    const installed = hasInstallationEvidence();
    const label = standalone ? 'Você está no aplicativo' : installed ? 'Abrir aplicativo' : 'Instalar aplicativo';
    $('#pwaMenuLabel').textContent = label;
    $('#pwaMenuButton').setAttribute('aria-label', standalone ? 'Informações sobre o aplicativo instalado' : label);
    $('#pwaBannerTitle').textContent = installed ? 'Quer continuar pelo aplicativo?' : 'Seus estudos, a um toque.';
    $('#pwaBannerDescription').textContent = installed
      ? state.confirmed
        ? 'Acesse pelo aplicativo instalado ou continue estudando neste navegador.'
        : 'Se você já instalou, acesse pelo ícone ou continue neste navegador.'
      : 'Instale o Foco Concurso e acesse pelo ícone na tela inicial.';
    $('#pwaBannerAction').textContent = installed ? 'Abrir aplicativo' : 'Instalar aplicativo';
    $('#pwaBannerDismiss').textContent = installed ? 'Continuar no navegador' : 'Agora não';
    const canPromote = installed || !!state.deferredPrompt || hasInstallAPI() || isIOS || isAndroid;
    $('#pwaBanner').hidden = standalone || promotionDismissed() || !window.isSecureContext || !canPromote;
    document.documentElement.dataset.appDisplay = standalone ? 'standalone' : 'browser';
    setPending(state.pending);
  }
  function dismissPromotion() {
    writeValue(DISMISS_KEY, String(Date.now() + WEEK));
    render();
  }
  function clearInstallationHint() {
    state.confirmed = false;
    state.hint = null;
    state.ignoreDetection = true;
    state.detectionSerial += 1;
    writeValue(HINT_KEY, null);
    writeValue(DISMISS_KEY, null);
    render();
    showDialog('install');
  }
  function dialogFrame(title, intro, content, actions = '') {
    return `<button class="dialog-close" type="button" data-pwa-action="close" aria-label="Fechar orientações">×</button>
      <div class="pwa-dialog-brand"><img src="/static/icons/icon-192.png" alt="" width="46" height="46"><span>FOCO CONCURSO</span></div>
      <h2 id="pwaTitle" tabindex="-1">${title}</h2><p id="pwaIntro" class="pwa-intro">${intro}</p>
      ${content}<div id="pwaDialogStatus" class="pwa-dialog-status" role="status" hidden></div>${actions}`;
  }
  function installSteps() {
    if (!window.isSecureContext) {
      return '<div class="pwa-help-note"><p>Para instalar no celular, abra o endereço <strong>HTTPS</strong> do Foco Concurso. Um endereço local de rede iniciado por HTTP permite estudar, mas pode impedir a instalação.</p></div>';
    }
    if (isIOS) {
      return `<ol class="pwa-steps"><li><span>Abra o menu <strong>Compartilhar</strong> do navegador.</span></li><li><span>Escolha <strong>Adicionar à Tela de Início</strong>. Se aparecer a opção <strong>Abrir como App da Web</strong>, mantenha-a ativada.</span></li><li><span>Confirme em <strong>Adicionar</strong>. O ícone <strong>Foco Concurso</strong> ficará na tela inicial.</span></li></ol><div class="pwa-help-note"><p>Se essa opção não aparecer, abra este endereço no Safari e repita os passos.</p></div>`;
    }
    if (isAndroid) {
      return `<ol class="pwa-steps"><li><span>Abra o menu de <strong>três pontos</strong> do navegador.</span></li><li><span>Toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</span></li><li><span>Confirme a instalação e procure o ícone <strong>Foco Concurso</strong>.</span></li></ol><div class="pwa-help-note"><p>Se estiver dentro de outro aplicativo, abra este endereço no Chrome ou em outro navegador compatível.</p></div>`;
    }
    return `<ol class="pwa-steps"><li><span>No Chrome ou no Edge, procure o <strong>ícone de instalação</strong> na barra de endereço ou abra o menu do navegador.</span></li><li><span>Escolha <strong>Instalar aplicativo</strong> ou <strong>Instalar página como aplicativo</strong> e confirme.</span></li><li><span>Abra o <strong>Foco Concurso</strong> pelo atalho criado no computador.</span></li></ol><div class="pwa-help-note"><p>As opções variam conforme o navegador. No Safari do Mac, procure <strong>Arquivo → Adicionar ao Dock</strong>.</p></div>`;
  }
  function showDialog(mode = 'install') {
    closeSidebar();
    const dialog = $('#pwaDialog');
    state.dialogMode = mode;
    if (isStandalone()) {
      dialog.innerHTML = dialogFrame('Você já está no aplicativo.', 'Continue estudando por aqui. O mesmo acesso à sua conta mantém seu progresso.', '<div class="pwa-help-note"><p>Questões, respostas e sincronização do histórico precisam de conexão com o servidor. Se perder a conexão, retome quando ela estiver disponível.</p></div>', '<div class="pwa-dialog-actions"><button class="btn btn-primary" type="button" data-pwa-action="close">Continuar estudando</button></div>');
    } else if (mode === 'open') {
      const intro = state.confirmed
        ? 'O navegador reconheceu o Foco Concurso como instalado. Escolha como continuar.'
        : 'Se o Foco Concurso continua instalado, abra-o pelo ícone do seu aparelho. A preferência de instalação ficou lembrada neste navegador.';
      const deviceInstruction = isIOS || isAndroid
        ? 'Volte à tela inicial do celular e toque no ícone <strong>Foco Concurso</strong>.'
        : 'Abra o <strong>Foco Concurso</strong> pelo atalho do computador ou pela opção <strong>Abrir no aplicativo</strong> do navegador, quando disponível.';
      const openButton = hasInstallAPI() ? '<button class="btn btn-primary" type="button" data-pwa-action="open">Solicitar abertura</button>' : '';
      dialog.innerHTML = dialogFrame('Abra seus estudos pelo app.', intro, `<div class="pwa-help-note"><p>${deviceInstruction}</p></div><p class="pwa-intro">A abertura por um botão depende do navegador. Você também pode continuar normalmente por este site.</p>`, `<div class="pwa-dialog-actions">${openButton}<button class="btn btn-secondary" type="button" data-pwa-action="close">Continuar no navegador</button></div><button class="pwa-text-action" type="button" data-pwa-action="forget">Não está mais instalado</button>`);
    } else {
      const canPrompt = hasInstallAPI() || !!state.deferredPrompt;
      const installButton = canPrompt ? '<button class="btn btn-primary" type="button" data-pwa-action="install">Instalar aplicativo</button>' : '';
      dialog.innerHTML = dialogFrame('Instale para acessar mais rápido.', 'Tenha o Foco Concurso na tela inicial e abra seus estudos em uma janela própria.', installSteps() + '<p class="pwa-intro">A instalação é opcional. Para estudar e salvar respostas, o aplicativo precisa se conectar ao servidor.</p>', `<div class="pwa-dialog-actions">${installButton}<button class="btn btn-secondary" type="button" data-pwa-action="close">Continuar no navegador</button></div><button class="pwa-text-action" type="button" data-pwa-action="already-installed">Já instalei neste aparelho</button>`);
    }
    if (!dialog.open) dialog.showModal();
    $('#pwaTitle').focus();
    setPending(state.pending);
  }
  function nativeInstallOrOpen() {
    if (state.pending) return;
    setPending(true);
    // A chamada acontece antes de qualquer await para preservar o clique do usuário.
    let operation;
    try { operation = navigator.install(); }
    catch (error) { operation = Promise.reject(error); }
    Promise.resolve(operation).then(() => {
      rememberInstallation('install-api');
      writeValue(DISMISS_KEY, null);
      render();
      if ($('#pwaDialog').open) $('#pwaDialog').close();
      feedback('A solicitação foi concluída pelo navegador. O Foco Concurso também pode ser aberto pelo ícone no aparelho.');
      refreshInstalledRelatedApps();
    }).catch(error => {
      if (error?.name === 'AbortError' || error?.name === 'NotAllowedError') {
        dismissPromotion();
        feedback('A solicitação não foi concluída. Você pode continuar estudando no navegador.', true);
      } else {
        showDialog(hasInstallationEvidence() ? 'open' : 'install');
        feedback('Não foi possível concluir pelo botão. Use as orientações do seu navegador para instalar ou abrir o aplicativo.');
      }
    }).finally(() => setPending(false));
  }
  async function installApp() {
    if (state.pending || isStandalone()) return;
    closeSidebar();
    if (hasInstallAPI()) { nativeInstallOrOpen(); return; }
    const installPrompt = state.deferredPrompt;
    if (!installPrompt) { showDialog('install'); return; }
    state.deferredPrompt = null;
    setPending(true);
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        rememberInstallation('prompt-accepted');
        writeValue(DISMISS_KEY, null);
        if ($('#pwaDialog').open) $('#pwaDialog').close();
        feedback('Instalação autorizada. Aguarde o navegador concluir e procure o ícone Foco Concurso.');
      } else {
        dismissPromotion();
        feedback('Tudo bem. Você pode continuar no navegador e instalar quando quiser pelo menu.');
      }
    } catch {
      showDialog('install');
      feedback('O convite de instalação não está mais disponível. Use o menu do navegador para instalar.');
    } finally {
      setPending(false);
      render();
    }
  }
  function focusOpenApp() {
    return new Promise(resolve => {
      const worker = navigator.serviceWorker?.controller || state.registration?.active;
      if (!worker || typeof MessageChannel !== 'function') { resolve(false); return; }
      const channel = new MessageChannel();
      let finished = false;
      const done = focused => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        channel.port1.close();
        resolve(focused === true);
      };
      const timer = setTimeout(() => done(false), 1600);
      channel.port1.onmessage = event => done(event.data?.focused);
      try { worker.postMessage({ type: 'FOCUS_APP' }, [channel.port2]); }
      catch { done(false); }
    });
  }
  function openApp() {
    if (state.pending) return;
    closeSidebar();
    if (isStandalone()) { showDialog('about'); return; }
    if (hasInstallAPI()) { nativeInstallOrOpen(); return; }
    setPending(true);
    focusOpenApp().then(focused => {
      if (!focused) showDialog('open');
      else if ($('#pwaDialog').open) $('#pwaDialog').close();
    }).finally(() => setPending(false));
  }
  function primaryAction() {
    if (isStandalone()) showDialog('about');
    else if (hasInstallationEvidence()) openApp();
    else installApp();
  }
  function matchesThisApp(app) {
    if (!app || app.platform !== 'webapp' || (!app.id && !app.url)) return false;
    try {
      if (app.id && new URL(app.id, location.origin).href !== APP_ID) return false;
      if (app.url && new URL(app.url, location.origin).href !== MANIFEST_URL) return false;
      return true;
    } catch { return false; }
  }
  async function refreshInstalledRelatedApps() {
    if (isStandalone()) {
      state.confirmed = true;
      rememberInstallation('standalone');
      render();
      return;
    }
    if (state.ignoreDetection || !window.isSecureContext || typeof navigator.getInstalledRelatedApps !== 'function') {
      render();
      return;
    }
    const serial = ++state.detectionSerial;
    try {
      const apps = await navigator.getInstalledRelatedApps();
      if (serial !== state.detectionSerial || state.ignoreDetection) return;
      const installed = Array.isArray(apps) && apps.some(matchesThisApp);
      state.confirmed = installed;
      if (installed) rememberInstallation('related-apps');
      render();
    } catch { render(); }
  }
  async function registerWorker() {
    if (!window.isSecureContext || !('serviceWorker' in navigator)) return;
    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js', { scope: '/', updateViaCache: 'none' });
      state.registration = registration;
      const showUpdate = () => {
        if (registration.waiting && navigator.serviceWorker.controller) $('#pwaUpdateNotice').hidden = false;
      };
      showUpdate();
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed') showUpdate();
        });
      });
    } catch {
      // Uma falha no recurso de instalação não impede a navegação e o estudo online.
    }
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    state.deferredPrompt = event;
    state.confirmed = false;
    state.hint = null;
    state.ignoreDetection = false;
    state.detectionSerial += 1;
    writeValue(HINT_KEY, null);
    render();
  });
  window.addEventListener('appinstalled', () => {
    state.deferredPrompt = null;
    state.confirmed = true;
    state.ignoreDetection = false;
    rememberInstallation('appinstalled');
    writeValue(DISMISS_KEY, null);
    render();
    feedback('O navegador confirmou a instalação. Procure o ícone Foco Concurso para acessar seus estudos.');
  });
  modes.forEach(mode => mode.addEventListener?.('change', () => {
    if (isStandalone()) {
      rememberInstallation('standalone');
      if ($('#pwaDialog').open) $('#pwaDialog').close();
    }
    refreshInstalledRelatedApps();
  }));
  window.addEventListener('storage', event => {
    if (event.key === HINT_KEY) { state.hint = readHint(); render(); }
    if (event.key === DISMISS_KEY) render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshInstalledRelatedApps();
  });
  navigator.serviceWorker?.addEventListener('message', event => {
    if (event.data?.type === 'QUERY_DISPLAY_MODE' && event.ports?.[0]) {
      event.ports[0].postMessage({ standalone: isStandalone() });
    }
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-pwa-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.pwaAction;
    event.preventDefault();
    if (action === 'primary') primaryAction();
    else if (action === 'install') installApp();
    else if (action === 'open') openApp();
    else if (action === 'dismiss') dismissPromotion();
    else if (action === 'instructions') showDialog(hasInstallationEvidence() ? 'open' : 'install');
    else if (action === 'close') $('#pwaDialog').close();
    else if (action === 'forget') clearInstallationHint();
    else if (action === 'already-installed') {
      rememberInstallation('manual');
      writeValue(DISMISS_KEY, null);
      render();
      showDialog('open');
    } else if (action === 'dismiss-update') $('#pwaUpdateNotice').hidden = true;
  });
  $('#pwaDialog').addEventListener('click', event => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close();
  });
  // Diagnóstico local sem dados pessoais; útil para conferir recursos por navegador.
  window.FocoPWA = Object.freeze({
    getState: () => Object.freeze({
      standalone: isStandalone(),
      installed: state.confirmed,
      installationRemembered: !!state.hint,
      canPrompt: !!state.deferredPrompt,
      nativeInstallAvailable: hasInstallAPI(),
      secureContext: window.isSecureContext,
      promotionDismissed: promotionDismissed(),
      workerActive: !!(navigator.serviceWorker?.controller || state.registration?.active),
    }),
    showInstructions: () => showDialog(hasInstallationEvidence() ? 'open' : 'install'),
  });
  render();
  registerWorker();
  refreshInstalledRelatedApps();
})();
