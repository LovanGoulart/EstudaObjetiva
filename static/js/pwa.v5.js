'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const INSTALLED = 'novo-cabrais-app-installed-v1';
  const DISMISSED = 'novo-cabrais-app-prompt-dismissed-v1';
  const standaloneMode = matchMedia('(display-mode: standalone)');
  const isStandalone = () => standaloneMode.matches || navigator.standalone === true || matchMedia('(display-mode: window-controls-overlay)').matches;
  const read = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const write = (k,v) => { try { localStorage.setItem(k,v); } catch (_) {} };
  const remove = k => { try { localStorage.removeItem(k); } catch (_) {} };
  let deferredPrompt = null, installed = read(INSTALLED) === 'yes', dismissed = false;
  function dismiss() { dismissed=true; $('appPrompt').hidden=true; write(DISMISSED,String(Date.now())); }
  function display() {
    if (isStandalone()) {
      write(INSTALLED,'yes'); $('appPrompt').hidden=true; $('install').hidden=true; return;
    }
    $('install').hidden=false;
    $('install').textContent=installed?'Abrir app':'Instalar app';
    $('promptTitle').textContent=installed?'Abrir pelo aplicativo?':'Instalar aplicativo?';
    $('promptText').textContent=installed?'O app já foi identificado neste dispositivo. Estude por ele, sem a barra do navegador.':'Tenha as questões na tela inicial e estude também offline.';
    $('promptAction').textContent=installed?'Abrir app':'Instalar app';
    const recent=Date.now()-Number(read(DISMISSED)||0)<86400000;
    $('appPrompt').hidden=dismissed||recent;
  }
  function instructions(openApp=false) {
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    $('installTitle').textContent=openApp?'Abrir o aplicativo':'Instalar no dispositivo';
    $('installText').textContent=openApp?
      (ios?'Abra o ícone Foco Concursos na tela de início do iPhone ou iPad.': 'Use o ícone Foco Concursos no menu Iniciar, na área de trabalho ou na tela inicial. Se o navegador oferecer “Abrir no aplicativo”, escolha essa opção. O navegador controla a abertura automática.'):
      (!window.isSecureContext?'A instalação exige uma página HTTPS ou localhost.':ios?'Abra no Safari, toque em Compartilhar, escolha Adicionar à Tela de Início e confirme.':'No Chrome ou Edge, abra o menu do navegador e escolha Instalar aplicativo ou Adicionar à tela inicial.');
    $('markInstalled').hidden=openApp||!window.isSecureContext;
    $('tryOpen').hidden=!openApp;
    if (!$('installDialog').open) $('installDialog').showModal();
  }
  async function action() {
    $('appPrompt').hidden=true; dismissed=true;
    if(installed){instructions(true);return;}
    if(deferredPrompt){
      const event=deferredPrompt; deferredPrompt=null;
      try{await event.prompt(); const choice=await event.userChoice;if(choice?.outcome==='accepted'){installed=true;write(INSTALLED,'yes');display();if(!isStandalone())instructions(true);}else dismiss();}
      catch(_){instructions(false);}return;
    }
    instructions(false);
  }
  $('install').onclick=action;$('promptAction').onclick=action;
  $('dismissPrompt').onclick=dismiss;$('laterPrompt').onclick=dismiss;
  $('closeInstall').onclick=()=>$('installDialog').close();
  $('markInstalled').onclick=()=>{installed=true;write(INSTALLED,'yes');$('installDialog').close();display();instructions(true);};
  // A captura de links depende do sistema operacional e do navegador.
  $('tryOpen').onclick=()=>{window.open('/?abrir=app','_blank','noopener');};
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;installed=false;remove(INSTALLED);display();});
  window.addEventListener('appinstalled',()=>{installed=true;deferredPrompt=null;write(INSTALLED,'yes');remove(DISMISSED);dismissed=false;display();});
  standaloneMode.addEventListener?.('change',display);
  async function checkInstalled(){
    if(isStandalone()){display();return;}
    if(navigator.getInstalledRelatedApps){try{const apps=await navigator.getInstalledRelatedApps();if(apps.some(a=>a.platform==='webapp')){installed=true;write(INSTALLED,'yes');} }catch(_){} }
    display();
  }
  setTimeout(checkInstalled,1200);
  if(location.search.includes('abrir=app')&&!isStandalone()){dismissed=true;instructions(true);}
  if('serviceWorker' in navigator && window.isSecureContext){
    navigator.serviceWorker.register('/sw.js', {updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{$('offlineStatus').textContent='Aplicativo preparado para uso offline neste dispositivo.';}).catch(()=>{$('offlineStatus').textContent='Não foi possível preparar o modo offline. Tente recarregar conectado à internet.';});
  }else $('offlineStatus').textContent='A instalação e o modo offline exigem HTTPS ou localhost.';
})();
