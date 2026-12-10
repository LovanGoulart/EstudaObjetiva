/* Foco Concurso — aplicação acessível em JavaScript nativo. */
'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const safeUrl = value => /^https?:\/\//i.test(String(value || '')) ? esc(value) : '#';
  const locale = 'pt-BR';
  const studyTimeZone = 'America/Sao_Paulo';
  const numberFormatter = new Intl.NumberFormat(locale);
  const percentFormatter = new Intl.NumberFormat(locale, {maximumFractionDigits:1});
  const dateFormatter = new Intl.DateTimeFormat(locale, {timeZone:studyTimeZone,day:'2-digit',month:'2-digit',year:'numeric'});
  const timeFormatter = new Intl.DateTimeFormat(locale, {timeZone:studyTimeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const number = value => numberFormatter.format(Number(value) || 0);
  const percent = value => `${percentFormatter.format(Number(value) || 0)}%`;
  function brazilianDate(value=new Date(), compact=false) {
    // Uma data de estudo é um dia do calendário, não um instante em UTC.
    const calendarDate = typeof value==='string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if(calendarDate)return `${calendarDate[3]}/${calendarDate[2]}${compact?'':`/${calendarDate[1]}`}`;
    const date = value instanceof Date ? value : new Date(value);
    if(Number.isNaN(date.getTime()))return 'Data não informada';
    const formatted=dateFormatter.format(date);
    return compact?formatted.slice(0,5):formatted;
  }
  function brazilianDateTime(value) {
    const date=value instanceof Date?value:new Date(value);
    return Number.isNaN(date.getTime())?'Data não informada':`${brazilianDate(date)} às ${timeFormatter.format(date)}`;
  }
  const bounded = value => Math.min(100, Math.max(0, Number(value) || 0));
  const emptyStats = () => ({attempts:0, correct:0, wrong:0, accuracy:0, unique_answered:0, first_correct:0, points:0, streak:0, today_count:0, daily_goal:20, due_count:0, subject_stats:[], topic_stats:[], daily:[], recent:[], recommendations:[]});
  const uuid = () => window.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;
  const icons = {
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    book:'<path d="M12 5v16M3 4c3-1 6-1 9 1 3-2 6-2 9-1v15c-3-1-6-1-9 2-3-3-6-3-9-2Z"/>',
    repeat:'<path d="M20 7H6l3-3M4 17h14l-3 3M20 7v5M4 17v-5"/>',
    chart:'<path d="M4 3v17h17M8 15v-4M13 15V6M18 15V9"/>',
    trophy:'<path d="M8 3h8v6a4 4 0 0 1-8 0ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 13v7M8 21h8"/>',
    glossary:'<path d="M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 17h14M8 7h7M8 11h5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    source:'<path d="M6 3h8l4 4v14H6ZM14 3v5h4M9 12h6M9 16h6"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    left:'<path d="M20 12H4m6-6-6 6 6 6"/>',
    star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    spark:'<path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3Z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16"/>',
    language:'<path d="M4 5h12M10 3v2M6 5c1 6 5 10 10 12M14 5c-1 6-5 10-10 12m10 3 4-10 4 10m-6-4h4"/>',
    math:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h1m6 0h1m-8 4h1m6 0h1m-8 4h1m6 0h1"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    flame:'<path d="M13 2c2 7-4 7-3 11 2 0 3-2 4-4 7 6 5 12-2 13-8-1-11-8-5-14 0 4 2 5 3 5-2-4 1-7 3-11Z"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1-2 4 2 2v3l4 3 3-1 3 1 4-3v-3l2-2-2-4-3-1-1-3Z"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    logout:'<path d="M9 3H4v18h5m5-15 6 6-6 6M8 12h12"/>',
  };
  const icon = (name, extra='') => `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.book}</svg>`;
  const routes = [
    ['inicio','Visão geral','home'], ['questoes','Questões','book'], ['revisao','Revisão','repeat'], ['simulados','Simulados','clock'],
    ['desempenho','Desempenho','chart'], ['ranking','Ranking','trophy'], ['glossario','Glossário','glossary'], ['concurso','Meu concurso','target'], ['fontes','Fontes e critérios','source'],
  ];
  const state = {
    user:null, csrf:'', catalog:{total:0,active:0,review:0,cancelled:0,subjects:[],exams:[],topics:[]}, stats:emptyStats(), glossaryCount:0,
    route:'inicio', renderId:0, filters:{subject:'',exam:'',topic:'',q:'',mode:'all',status:'active'}, questionQueryDraft:'', question:null, questionTotal:0, offset:0,
    choice:null, feedback:null, questionStarted:0, attemptId:'', loadingAnswer:false, dynamicRemoved:false, questionReq:0,
    glossaryQuery:'',glossaryCategory:'',glossaryCategories:[],glossaryReq:0,glossaryItems:[],glossaryTotal:0,glossaryVisible:60,
    simulation:null, simAnswers:{}, simIndex:0, simResult:null, simSessions:[], simSaving:false, simSaveQueue:Promise.resolve(), simFinishing:false, simAutoFinishAttempted:false,
    authMode:'login', toastTimer:null, booted:false,
  };
  const api = async (path, options={}) => {
    const config = {credentials:'same-origin', cache:'no-store', ...options, headers:{Accept:'application/json', ...(options.headers || {})}};
    if (options.body && typeof options.body !== 'string') {
      config.body = JSON.stringify(options.body);
      config.headers['Content-Type'] = 'application/json';
    }
    if (config.method && !['GET','HEAD'].includes(config.method.toUpperCase())) config.headers['X-CSRF-Token'] = state.csrf;
    let response;
    try { response = await fetch(path, config); }
    catch (_) { const error=new Error('Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.'); error.code='network'; throw error; }
    let data;
    try { data = await response.json(); } catch (_) { throw new Error('O servidor não retornou uma resposta válida. Tente novamente.'); }
    if (data.csrf_token) state.csrf = data.csrf_token;
    if (!response.ok) {
      const error=new Error(data.error || 'Não foi possível concluir esta ação.'); error.status=response.status; error.code=data.code; throw error;
    }
    return data;
  };
  function toast(message, isError=false) {
    clearTimeout(state.toastTimer);
    const el=$('#toast'); el.textContent=message; el.classList.toggle('error', isError); el.hidden=false;
    state.toastTimer=setTimeout(() => {el.hidden=true;}, isError ? 7000 : 4200);
  }
  function loading(text='Carregando…') {return `<div class="loading-inline" role="status"><span class="spinner" aria-hidden="true"></span>${esc(text)}</div>`;}
  function empty(title, message, button='', symbol='book') {return `<div class="empty-state"><div class="empty-icon">${icon(symbol)}</div><h2>${esc(title)}</h2><p>${esc(message)}</p>${button}</div>`;}
  function title(titleText, subtitle='', actions='') {return `<div class="page-heading"><div><div class="eyebrow">TÉCNICO EM INFORMÁTICA · BANCA OBJETIVA</div><h1>${esc(titleText)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`;}
  const protectedButton = label => `<button class="btn btn-primary" data-action="auth" data-auth="register" type="button">${esc(label || 'Criar minha conta')}${icon('arrow')}</button>`;
  function requireUser() {if(state.user) return true;showAuth('login');return false;}
  function storageGet(key) {try{return localStorage.getItem(key);}catch(_){return null;}}
  function storageSet(key,value) {try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch(_){/* O aplicativo também funciona sem armazenamento local. */}}
  const simStorageKey = () => `foco:simulado:${state.user?.id || 'visitante'}`;
  function closeSidebar() {$('#sidebar').classList.remove('open');$('#sidebarBackdrop').hidden=true;$('#mobileMenuToggle')?.setAttribute('aria-expanded','false');}
  function toggleSidebar() {const open=!$('#sidebar').classList.contains('open');$('#sidebar').classList.toggle('open',open);$('#sidebarBackdrop').hidden=!open;$('#mobileMenuToggle')?.setAttribute('aria-expanded',String(open));}
  function navigate(route) {
    closeSidebar();
    if (location.hash === `#${route}`) renderRoute(); else location.hash=route;
  }
  function updateShell() {
    $('#desktopNav').innerHTML=routes.map(([key,label,symbol], i)=>`${i===4?'<div class="nav-divider"></div>':''}<button type="button" class="nav-item ${state.route===key?'active':''}" data-route="${key}" ${state.route===key?'aria-current="page"':''}>${icon(symbol)}<span>${label}</span>${key==='questoes'?`<span class="nav-count">${number(state.catalog.total)}</span>`:''}${key==='revisao'&&state.stats.due_count?`<span class="nav-count">${number(state.stats.due_count)}</span>`:''}</button>`).join('');
    const mobile = routes.filter(([key])=>['inicio','questoes','revisao','glossario'].includes(key));
    $('#mobileNav').innerHTML=mobile.map(([key,label,symbol])=>`<button type="button" data-route="${key}" class="${state.route===key?'active':''}" ${state.route===key?'aria-current="page"':''}>${icon(symbol)}<span>${key==='inicio'?'Início':label}</span></button>`).join('')+`<button id="mobileMenuToggle" type="button" data-action="menu" aria-label="Mais opções" aria-controls="sidebar" aria-expanded="${$('#sidebar').classList.contains('open')}">${icon('menu')}<span>Mais</span></button>`;
    $('#breadcrumb').textContent=routes.find(([key])=>key===state.route)?.[1] || 'Preferências';
    const account=$('#accountButton');
    if (state.user) {
      const initials=state.user.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
      account.innerHTML=`<span class="avatar">${esc(initials)}</span><span class="account-name">${esc(state.user.name.split(' ')[0])}</span>`;
      account.setAttribute('aria-label',`Preferências de ${state.user.name}`);
      account.title=`Preferências de ${state.user.name}`;
    } else {account.textContent='Entrar';account.setAttribute('aria-label','Entrar na minha conta');account.title='Entrar na minha conta';}
    document.title=`${routes.find(([key])=>key===state.route)?.[1] || 'Preferências'} · Foco Concurso`;
    updateSimClock();
  }
  async function bootstrap() {
    const data = await api('/api/bootstrap');
    state.user=data.user || null; state.csrf=data.csrf_token || state.csrf; state.catalog={...state.catalog,...data.catalog};
    state.stats={...emptyStats(),...(data.stats || {})}; state.glossaryCount=data.glossary_count || 0;state.booted=true;
  }
  async function refreshStats() {if(!state.user)return;try{state.stats={...emptyStats(),...await api('/api/stats')};updateShell();}catch(error){toast(error.message,true);}}
  async function renderRoute() {
    if(!state.booted)return;
    const key=location.hash.replace(/^#/, '').split('?')[0] || 'inicio';
    state.route=[...routes.map(x=>x[0]),'perfil'].includes(key)?key:'inicio';
    const rid=++state.renderId;updateShell();closeSidebar();
    try {
      if(state.route==='inicio') renderHome();
      else if(state.route==='questoes' || state.route==='revisao') await renderQuestions(rid);
      else if(state.route==='glossario') await renderGlossary(rid);
      else if(state.route==='desempenho') await renderPerformance(rid);
      else if(state.route==='ranking') await renderRanking(rid);
      else if(state.route==='concurso') await renderContest(rid);
      else if(state.route==='fontes') await renderSources(rid);
      else if(state.route==='perfil') renderProfile();
      else if(state.route==='simulados') await renderSimulations(rid);
    } catch(error) {
      if(rid!==state.renderId)return;
      $('#main').innerHTML=title('Vamos tentar novamente','O conteúdo ficou indisponível por um momento.')+`<div class="card">${empty('Não foi possível carregar',error.message,'<button class="btn btn-primary" data-action="retry" type="button">Tentar novamente</button>','info')}</div>`;
    }
  }
  function statCard(label,value,foot,symbol='chart',positive=false) {return `<div class="stat-card"><div class="stat-top"><span>${esc(label)}</span><span class="stat-icon">${icon(symbol)}</span></div><strong class="stat-value mono">${esc(value)}</strong><span class="stat-foot ${positive?'positive':''}">${esc(foot)}</span></div>`;}
  function renderHome() {
    const s=state.stats,c=state.catalog, goal=state.user?.daily_goal || s.daily_goal || 20;
    const greeting=state.user?`Seu próximo passo, ${state.user.name.split(' ')[0]}.`:'Seu próximo passo começa aqui.';
    const today=brazilianDate();
    const goalProgress=bounded((s.today_count/goal)*100);
    const visuals=state.user?`<svg class="goal-ring" viewBox="0 0 120 120" aria-label="${percent(goalProgress)} da meta diária"><circle class="track" cx="60" cy="60" r="51"/><circle class="fill" cx="60" cy="60" r="51" stroke-dasharray="320.44" stroke-dashoffset="${320.44*(1-goalProgress/100)}"/></svg><div class="ring-caption"><strong>${number(s.today_count)}<span style="font-size:14px;font-weight:450">/${number(goal)}</span></strong><small>questões de hoje</small></div>`:`<svg class="hero-book" viewBox="0 0 100 110" fill="none" aria-hidden="true"><rect x="19" y="13" width="64" height="84" rx="7" stroke="currentColor" stroke-width="2"/><path d="M32 13v84M43 35h25M43 46h25M43 57h17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="74" cy="86" r="17" fill="#173f79" stroke="currentColor" stroke-width="2"/><path d="m67 86 5 5 9-10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    const subjects=(c.subjects || []).map((subject,index)=>`<button type="button" class="subject-card" data-action="study-subject" data-subject="${esc(subject.name)}"><span class="subject-icon">${icon(subjectIcon(subject.name,index))}</span><span class="subject-arrow">${icon('arrow')}</span><span><strong>${esc(subject.name)}</strong><small>${number(subject.count)} questões para praticar</small></span></button>`).join('');
    const progress=(s.subject_stats || []).filter(x=>x.total>0);
    $('#main').innerHTML=title(greeting,'Transforme cada questão em uma oportunidade de aprender.',`<span class="date-chip">${esc(today)}</span>`)+`
      <section class="hero" aria-labelledby="heroTitle"><div><div class="eyebrow">PREPARAÇÃO COM DIREÇÃO</div><h2 id="heroTitle">${state.user?'Um pouco mais perto<br>da sua melhor versão.':'Mais clareza no estudo.<br>Mais confiança na prova.'}</h2><p>${state.user?'Resolva, entenda a explicação e volte aos pontos que precisam de atenção. Sua evolução acontece uma questão de cada vez.':`${number(c.total)} questões organizadas por matéria, com explicações e um espaço para acompanhar sua evolução.`}</p><div class="hero-actions"><button type="button" class="btn btn-mint" data-action="start-study">${state.user?'Continuar estudando':'Explorar questões'}${icon('arrow')}</button><button type="button" class="hero-link" ${state.user?'data-route="simulados"':'data-action="auth" data-auth="register"'}>${state.user?'Fazer um simulado':'Criar minha conta gratuita'}</button></div></div><div class="hero-visual">${visuals}</div></section>
      <section class="exam-home-link"><div>${icon('target')}<span><strong>Roteiro de Novo Cabrais</strong><span>Pesos das matérias, programa de estudos e datas previstas no edital.</span></span></div><button class="btn btn-secondary" type="button" data-route="concurso">Meu concurso ${icon('arrow')}</button></section>
      <section class="stats-grid" aria-label="Seu estudo em números">${statCard('Questões respondidas',number(s.unique_answered),'Questões diferentes no seu histórico','book')}${statCard('Aproveitamento',percent(s.accuracy),`${number(s.correct)} acertos em ${number(s.attempts)} tentativas`,'target',s.attempts>0)}${statCard('Dias de constância',number(s.streak),s.streak?'Sua sequência de dias estudados':'Sua sequência começa com uma questão','flame')}${statCard('Para revisar',number(s.due_count),'Questões com revisão programada','repeat')}</section>
      <div class="two-col"><section><div class="section-heading"><div><h2>O que vamos estudar?</h2><p>Escolha uma matéria para começar.</p></div><button class="text-link" data-action="start-study" type="button">Ver todas →</button></div><div class="subject-grid">${subjects || empty('Acervo em preparação','As questões aparecerão aqui quando forem importadas.')}</div>
      <div class="card" style="margin-top:22px"><div class="section-heading"><div><h2>Seu ritmo de estudo</h2><p>Atividade nos últimos dias.</p></div><button type="button" class="text-link" data-route="desempenho">Ver desempenho →</button></div>${dailyChart(s.daily)}</div></section>
      <aside><section class="card"><div class="section-heading"><div><h2>Um estudo que faz sentido</h2><p>Três passos para aprender melhor.</p></div></div><div class="study-steps"><div class="study-step"><span class="step-icon">1</span><div><h3>Pratique com atenção</h3><p>Leia o enunciado, observe as exceções e escolha sua resposta.</p><button type="button" data-action="start-study">Resolver questões →</button></div></div><div class="study-step"><span class="step-icon">2</span><div><h3>Entenda o raciocínio</h3><p>Veja a justificativa da resposta e consulte os conceitos que ainda geram dúvida.</p><button type="button" data-route="glossario">Consultar glossário →</button></div></div><div class="study-step"><span class="step-icon">3</span><div><h3>Volte aos seus erros</h3><p>Reforce o que precisa de prática com seu caderno de revisão.</p><button type="button" data-route="revisao">Abrir revisão →</button></div></div></div></section>
      <section class="card"><div class="section-heading"><div><h2>${progress.length?'Evolução por matéria':'Tudo pronto para começar'}</h2><p>${progress.length?'Acertos em todas as tentativas.':'Seu progresso aparece a cada resposta.'}</p></div></div>${progress.length?progress.slice(0,4).map(subjectProgress).join(''):`<p class="muted small" style="line-height:1.8">${state.user?'Responda à primeira questão para descobrir seus pontos fortes e o que merece mais atenção.':'Crie uma conta para salvar respostas, favoritos e seu histórico de estudo.'}</p>${state.user?'<button class="btn btn-secondary btn-small" data-action="start-study" type="button">Minha primeira questão</button>':protectedButton('Salvar meu progresso')}`}</section></aside></div>`;
  }
  async function renderContest(rid) {
    $('#main').innerHTML=title('Meu concurso','Um roteiro de estudo baseado nos documentos de Novo Cabrais.')+loading('Preparando o roteiro do edital…');
    const data=await api('/static/data/novo-cabrais.json?v=1.4.2');
    if(rid!==state.renderId)return;
    const exam=data.exam, subjects=data.syllabus.subjects;
    const questionCount=exam.subjects.reduce((total,item)=>total+item.questions,0);
    const points=exam.subjects.reduce((total,item)=>total+item.max_points,0);
    const eventDate=event=>event.date?brazilianDate(event.date):event.start_date?`${brazilianDate(event.start_date)} a ${brazilianDate(event.end_date)}`:'A definir';
    const pages=values=>values.length===1?`página ${number(values[0])}`:`páginas ${values.map(number).join(', ')}`;
    const practiceSubjects={'lingua-portuguesa':'Português','matematica':'Matemática','conhecimentos-gerais':'Conhecimentos gerais','conhecimentos-especificos':'Conhecimentos específicos'};
    const officialLink=data.sources.find(item=>item.id==='objetiva').url;
    const syllabus=subjects.slice().sort((a,b)=>b.max_points-a.max_points).map(subject=>{
      const bankSubject=practiceSubjects[subject.id];
      return `<details class="exam-syllabus"><summary><strong>${esc(subject.title)}</strong><span>${number(subject.max_points)} pontos</span></summary><div class="exam-syllabus-body"><ul>${subject.topics.map(topic=>`<li><h3>${esc(topic.title)}</h3><p>${esc(topic.summary)}</p></li>`).join('')}</ul><p class="exam-source-note">Fonte: Edital 01/2026, Anexo III, ${esc(pages([...new Set(subject.topics.flatMap(topic=>topic.source.physical_pdf_pages))]))}.</p>${bankSubject?`<button class="btn btn-secondary" type="button" data-action="study-subject" data-subject="${esc(bankSubject)}">Praticar ${esc(bankSubject)} ${icon('arrow')}</button>`:`<a class="btn btn-secondary" href="${safeUrl(data.syllabus.municipal_legislation_link_suggested_by_edital)}" target="_blank" rel="noopener noreferrer">Consultar legislação municipal ${icon('arrow')}</a><p class="exam-source-note">O acervo ainda não tem uma categoria própria de Legislação de Novo Cabrais. Consulte também os artigos da Constituição indicados acima.</p>`}</div></details>`;
    }).join('');
    $('#main').innerHTML=title('Meu concurso','Novo Cabrais/RS · Técnico em Informática · Concurso 01/2026',`<a class="btn btn-secondary" href="${safeUrl(officialLink)}" target="_blank" rel="noopener noreferrer">Publicações oficiais ${icon('source')}</a>`)+`
      <section class="exam-overview" aria-labelledby="examDateTitle"><div><span class="eyebrow">PLANEJE SEUS ESTUDOS</span><h2 id="examDateTitle">Prova prevista: ${esc(brazilianDate(data.exam_date))}</h2><p>A convocação com data, local e horário está prevista para ${esc(brazilianDate(data.summons_date))}. Confira o ato oficial antes da prova.</p></div><span class="exam-status">Cronograma do edital</span></section>
      <section class="stats-grid exam-stats" aria-label="Estrutura da prova">${statCard('Questões',number(questionCount),'Distribuídas em cinco matérias','book')}${statCard('Pontuação máxima',number(points),'Nota calculada pelos pesos','target')}${statCard('Duração máxima',`${number(exam.duration_minutes/60)} horas`,'Inclui o cartão-resposta','clock')}${statCard('Mínimo na etapa',`${number(exam.minimum_points)} pontos`,'Sem zerar nenhuma matéria','check')}</section>
      <div class="exam-columns"><section class="card exam-card"><div class="section-heading"><div><h2>Onde estão os pontos?</h2><p>Específicos vale 40% da nota. Cada acerto nessa matéria vale o dobro de um acerto nas demais.</p></div></div><table class="exam-weights"><caption>Distribuição da prova objetiva — Tabela B do edital</caption><thead><tr><th scope="col">Matéria</th><th scope="col">Questões</th><th scope="col">Por acerto</th><th scope="col">Máximo</th></tr></thead><tbody>${exam.subjects.map(subject=>`<tr><th scope="row">${esc(subject.title)}</th><td data-label="Questões">${number(subject.questions)}</td><td data-label="Por acerto">${number(subject.points_per_correct)} pontos</td><td data-label="Máximo"><strong>${number(subject.max_points)} pontos</strong></td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total</th><td data-label="Questões">${number(questionCount)}</td><td data-label="Por acerto">Pesos diferentes</td><td data-label="Máximo"><strong>${number(points)} pontos</strong></td></tr></tfoot></table><div class="exam-rule"><h3>Não deixe nenhuma matéria de lado</h3><p>É preciso atingir pelo menos <strong>60 pontos</strong> e ter <strong>ao menos um acerto em cada matéria</strong>. O mínimo é de pontos ponderados; não basta contar o percentual de questões corretas.</p></div><p class="exam-source-note">Fonte: Edital 01/2026, página 14, Tabela B e itens 6.2.2 e 6.2.9. Atingir o mínimo da etapa não garante nomeação.</p></section>
      <aside class="card exam-card"><h2>Como usar este roteiro</h2><ol class="exam-steps"><li><strong>Priorize Específicos.</strong> Reserve tempo para redes, sistemas, programação, segurança e os demais tópicos exigidos.</li><li><strong>Estude as cinco matérias.</strong> Inclua a legislação municipal e os artigos da Constituição no seu planejamento.</li><li><strong>Pratique e revise.</strong> Resolva questões, entenda os erros e consulte o glossário quando um termo não estiver claro.</li></ol><button class="btn btn-primary" type="button" data-route="revisao">Abrir minha revisão ${icon('repeat')}</button><p class="exam-source-note">Orientação de estudo do aplicativo, baseada nos pesos da prova. O banco reúne questões de outros concursos; os simulados gerais não reproduzem integralmente esta prova nem sua pontuação ponderada.</p></aside></div>
      <section class="exam-program" aria-labelledby="examProgramTitle"><div class="section-heading"><div><h2 id="examProgramTitle">O que estudar em cada matéria</h2><p>Abra uma matéria para consultar o resumo do programa e acessar o treino disponível.</p></div></div>${syllabus}<p class="exam-source-note">Resumo do Anexo III, páginas 29–31 e 39–40. Para os detalhes completos, consulte o edital. Os programas de informática são considerados em Português-BR e configuração padrão, salvo indicação diferente na questão. As normas legais seguem o recorte temporal definido no edital.</p></section>
      <div class="exam-columns"><section class="card exam-card"><h2>Datas previstas</h2><p class="exam-source-note">Cronograma orientador do Edital 01/2026, Anexo IV, página 40. Pode ser alterado por publicação oficial. Horário de Brasília.</p><ol class="exam-calendar">${data.schedule.events.filter(event=>event.status==='previsto').map(event=>`<li><span class="exam-event-date">${esc(eventDate(event))}${event.from_time?' · a partir das 14h':''}</span><div><strong>${esc(event.label)}</strong><span>Previsto no edital</span></div></li>`).join('')}</ol><a class="text-link" href="${safeUrl(officialLink)}" target="_blank" rel="noopener noreferrer">Conferir novas publicações →</a></section>
      <aside class="card exam-card"><span class="eyebrow">INSCRIÇÕES · ${esc(brazilianDate(data.candidates.document_date))}</span><h2>${number(data.candidates.homologated_count)} inscrições preliminarmente homologadas</h2><p>Contagem para Técnico em Informática no Anexo I do Edital 02/2026. A lista é preliminar e pode mudar após recursos.</p><p>O Anexo II apresenta outras <strong>${number(data.candidates.not_processed_count)} inscrições não processadas</strong>, separadas dessa contagem. O documento não informa o motivo individual de cada uma.</p><p class="exam-source-note">As solicitações de vagas reservadas deferidas já fazem parte dos 20 registros. Esta relação não contém notas, presença na prova ou classificação.</p><p class="exam-source-note">Fonte: Edital 02/2026, página 1 e Anexos I–III, páginas físicas 2–13. A oferta inicial do cargo é de 1 vaga + cadastro reserva (Edital 01/2026, página 3).</p></aside></div>
      <section class="card exam-card"><h2>Fontes deste roteiro</h2><p>Informações extraídas dos dois arquivos enviados: Edital de Abertura 01/2026 e Edital de Homologação Preliminar 02/2026. Consulte as publicações oficiais para acompanhar retificações.</p><div class="exam-source-links">${data.sources.map(source=>`<a class="btn btn-secondary" href="${safeUrl(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)} ${icon('source')}</a>`).join('')}</div></section>`;
  }
  function subjectIcon(name,index=0){if(/espec|inform/i.test(name))return 'code';if(/portug/i.test(name))return 'language';if(/matem/i.test(name))return 'math';if(/gerais/i.test(name))return 'globe';return ['globe','language','math','globe'][index%4];}
  function subjectProgress(item){return `<div class="subject-progress"><div class="progress-label"><strong>${esc(item.subject || item.topic)}</strong><span class="mono">${percent(item.accuracy)}</span></div><div class="progress-line" role="meter" aria-label="Aproveitamento em ${esc(item.subject || item.topic)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${bounded(item.accuracy)}" aria-valuetext="${percent(item.accuracy)}"><span style="width:${bounded(item.accuracy)}%"></span></div><small>${number(item.correct)} acertos · ${number(item.total)} tentativas</small></div>`;}
  function dailyChart(daily) {
    if(!daily?.some(x=>x.total>0))return `<div class="empty-state" style="padding:20px 10px"><p style="margin:0">Ainda não há atividade registrada. Ao responder, você verá seu ritmo de estudo aqui.</p></div>`;
    const days=daily.slice(-14),max=Math.max(...days.map(x=>Number(x.total)||0),1);
    return `<div class="chart-bars" role="img" aria-label="Atividade diária. ${esc(days.map(x=>`${brazilianDate(x.date)}: ${number(x.total)} tentativas e ${number(x.correct)} acertos`).join('; '))}">${days.map(d=>`<div class="chart-column" title="${esc(brazilianDate(d.date))}: ${number(d.total)} tentativas, ${number(d.correct)} acertos"><b>${number(d.total)}</b><div class="bar" style="height:${Math.max(2,(d.total/max)*105)}px"><span style="height:${d.total?bounded(d.correct/d.total*100):0}%"></span></div><small><time datetime="${esc(d.date)}">${esc(brazilianDate(d.date,true))}</time></small></div>`).join('')}</div><div class="chart-legend"><span><i class="legend-dot"></i>Acertos</span><span><i class="legend-dot pale"></i>Total de tentativas</span></div>`;
  }

  function showAuth(mode='login') {
    state.authMode=mode;const register=mode==='register';
    const dialog=$('#authDialog');
    dialog.innerHTML=`<button type="button" class="dialog-close" data-action="close-auth" aria-label="Fechar">×</button><div class="eyebrow">SEU ESTUDO, SEU PROGRESSO</div><h2 id="authTitle">${register?'Comece sua jornada.':'Bom ter você de volta.'}</h2><p class="dialog-description">${register?'Crie sua conta para registrar respostas, revisar erros e acompanhar sua evolução.':'Entre para continuar de onde parou e retomar seu plano de estudos.'}</p><form id="authForm" class="auth-form">${register?'<div class="field"><label for="authName">Seu nome</label><input id="authName" name="name" autocomplete="name" required maxlength="60" placeholder="Como podemos chamar você?"></div>':''}<div class="field"><label for="authUsername">Nome de usuário</label><input id="authUsername" name="username" autocomplete="username" required minlength="3" maxlength="32" autocapitalize="none" spellcheck="false" placeholder="Ex.: lovan.goulart" aria-describedby="usernameHelp"><small id="usernameHelp" class="field-help">Use letras sem acento, números, ponto, traço ou sublinhado.</small></div><div class="field"><label for="authPassword">Senha</label><div class="password-wrap"><input id="authPassword" name="password" type="password" autocomplete="${register?'new-password':'current-password'}" required ${register?'minlength="8"':''} maxlength="128" placeholder="${register?'Pelo menos 8 caracteres':'Sua senha'}"><button class="password-toggle" data-action="toggle-password" type="button" aria-label="Mostrar senha">Mostrar</button></div></div>${register?'<label class="checkbox-label"><input name="ranking_opt_in" type="checkbox"><span>Quero participar do ranking. Meu nome e meu desempenho ficarão visíveis aos participantes.</span></label>':''}<p id="authError" class="form-error" role="alert" hidden></p><button class="btn btn-primary" type="submit">${register?'Criar minha conta':'Entrar e continuar'}${icon('arrow')}</button></form><p class="auth-switch">${register?'Já tem uma conta?':'Ainda não tem conta?'} <button type="button" data-action="auth-switch">${register?'Entrar':'Criar conta'}</button></p>`;
    $('#authForm').addEventListener('submit',submitAuth);
    if(!dialog.open)dialog.showModal();
    $(register?'#authName':'#authUsername')?.focus();
  }
  async function submitAuth(event) {
    event.preventDefault();const form=event.target,button=$('button[type="submit"]',form),errorBox=$('#authError');
    const data=Object.fromEntries(new FormData(form));data.ranking_opt_in=!!data.ranking_opt_in;
    button.disabled=true;errorBox.hidden=true;
    try {
      const res=await api(`/api/auth/${state.authMode}`,{method:'POST',body:data});
      state.user=res.user;state.csrf=res.csrf_token || state.csrf;state.simulation=null;state.simResult=null;state.simAnswers={};
      await bootstrap();$('#authDialog').close();toast(`Tudo pronto, ${state.user.name.split(' ')[0]}. Bons estudos!`);await renderRoute();
    } catch(error){errorBox.textContent=error.message;errorBox.hidden=false;}
    finally{button.disabled=false;}
  }
  function selectOptions(items, value, placeholder, key='name') {return `<option value="">${esc(placeholder)}</option>${items.map(item=>{const name=typeof item==='string'?item:item[key];return `<option value="${esc(name)}" ${value===name?'selected':''}>${esc(name)}</option>`;}).join('')}`;}
  function questionFilters() {
    const f=state.filters,topics=(state.catalog.topics||[]).filter(t=>!f.subject||t.subject===f.subject);
    return `<form id="filterForm" class="filters"><div class="filter-grid"><div class="field"><label for="filterSubject">Matéria</label><select id="filterSubject" name="subject">${selectOptions(state.catalog.subjects||[],f.subject,'Todas as matérias')}</select></div><div class="field"><label for="filterExam">Concurso</label><select id="filterExam" name="exam">${selectOptions(state.catalog.exams||[],f.exam,'Todos os concursos')}</select></div><div class="field"><label for="filterTopic">Assunto</label><select id="filterTopic" name="topic">${selectOptions(topics,f.topic,'Todos os assuntos')}</select></div></div><div class="filter-row"><div class="field search-field"><label for="filterSearch">Buscar no enunciado ou nas alternativas</label><input id="filterSearch" name="q" value="${esc(f.q)}" placeholder="Ex.: DNS, crase, porcentagem" type="search"></div><button class="btn btn-primary" type="submit">${icon('search')}Filtrar</button><button class="btn btn-secondary" type="button" data-action="clear-filters">Limpar</button></div><div style="margin-top:13px"><label class="checkbox-label small"><input type="checkbox" name="include_review" ${f.status==='all'?'checked':''}><span>Mostrar também questões anuladas ou em revisão editorial (sem pontuação)</span></label></div></form>`;
  }
  async function renderQuestions(rid) {
    const review=state.route==='revisao';
    if(review&&!state.user){$('#main').innerHTML=title('Revisar também é avançar.','Seu caderno reúne erros, favoritos e revisões programadas.')+`<div class="card">${empty('Um espaço para fortalecer o que aprendeu','Entre na sua conta para revisar suas respostas, recuperar dúvidas e estudar com mais direção.',protectedButton(),'repeat')}</div>`;return;}
    if(review&&!['wrong','favorites','due'].includes(state.filters.mode)){state.filters.mode='wrong';state.offset=0;}
    if(!review&&['wrong','favorites','due'].includes(state.filters.mode)){/* Os filtros de revisão também podem ser acessados por atalhos. */}
    const modes=review?[['wrong','Caderno de erros'],['due','Revisão programada'],['favorites','Favoritas']]:[['all','Todas'],['unanswered','Não respondidas'],['wrong','Meus erros'],['favorites','Favoritas']];
    $('#main').innerHTML=title(review?'Revisar também é avançar.':'Uma questão. Um novo aprendizado.',review?'Retome os pontos difíceis e transforme suas dúvidas em conhecimento.':'Leia com atenção, escolha uma alternativa e confira o raciocínio da resposta.')+
      `<div class="subnav" aria-label="Tipo de questões">${modes.map(([mode,label])=>`<button class="tab-button ${state.filters.mode===mode?'active':''}" type="button" data-action="question-mode" data-mode="${mode}" aria-pressed="${state.filters.mode===mode}">${label}${mode==='due'&&state.stats.due_count?` · ${number(state.stats.due_count)}`:''}</button>`).join('')}</div>`+questionFilters()+
      (review&&state.filters.mode==='due'?'<div class="notice">'+icon('info')+'<p>A revisão programada reapresenta questões no momento definido pelo seu histórico. Acertos aumentam o intervalo; erros pedem uma nova revisão mais cedo.</p></div>':'')+
      `<div id="questionViewport">${loading('Buscando questões…')}</div>`;
    const form=$('#filterForm'),search=$('#filterSearch');
    search.value=state.questionQueryDraft;
    search.addEventListener('input',()=>{state.questionQueryDraft=search.value;});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      state.filters.q=search.value.trim();
      state.questionQueryDraft=state.filters.q;
      search.value=state.questionQueryDraft;
      applyQuestionFilters();
    });
    $('#filterSubject').addEventListener('change',event=>{
      const subject=event.target.value;
      state.filters.subject=subject;state.filters.topic='';
      $('#filterTopic').innerHTML=selectOptions((state.catalog.topics||[]).filter(t=>!subject||t.subject===subject),'','Todos os assuntos');
      applyQuestionFilters();
    });
    for(const selector of ['#filterExam','#filterTopic'])$(selector).addEventListener('change',event=>{
      state.filters[event.target.name]=event.target.value;
      applyQuestionFilters();
    });
    $('[name="include_review"]',form).addEventListener('change',event=>{
      state.filters.status=event.target.checked?'all':'active';
      applyQuestionFilters();
    });
    await loadQuestion(rid);
  }
  function applyQuestionFilters() {state.offset=0;loadQuestion(state.renderId);}
  async function loadQuestion(rid=state.renderId) {
    const viewport=$('#questionViewport');if(!viewport)return;
    const questionRequest=++state.questionReq;
    if(!state.user&&state.filters.mode!=='all'){
      viewport.innerHTML=`<div class="card">${empty('Seu histórico fica na sua conta','Entre ou cadastre-se para acessar questões não respondidas, erros e favoritas.',protectedButton(),'book')}</div>`;return;
    }
    viewport.innerHTML=loading('Preparando a próxima questão…');
    const params=new URLSearchParams({...state.filters,limit:'1',offset:String(state.offset)});
    try {
      const data=await api(`/api/questions?${params}`);if(rid!==state.renderId||questionRequest!==state.questionReq||!$('#questionViewport'))return;
      state.questionTotal=data.total || 0;
      if(!data.items?.length&&state.offset>0&&data.total>0){state.offset=Math.max(0,data.total-1);return loadQuestion(rid);}
      state.question=data.items?.[0] || null;state.feedback=null;state.choice=null;state.dynamicRemoved=false;state.questionStarted=Date.now();state.attemptId=uuid();
      if(!state.question){
        const mode=state.filters.mode;
        const messages={wrong:['Nada para corrigir por aqui.','As questões cuja última resposta estiver errada aparecerão neste caderno. Continue praticando.'],favorites:['Guarde as questões que merecem outra visita.','Use a estrela ao lado de uma questão para adicioná-la às favoritas.'],due:['Suas revisões estão em dia.','Quando chegar o momento de revisar uma questão, ela aparecerá aqui.'],unanswered:['Nenhuma questão inédita com esses filtros.','Você pode mudar os filtros ou voltar a questões já estudadas.']};
        const [head,body]=messages[mode] || ['Nenhuma questão com esses filtros.','Experimente outra matéria, remova um filtro ou pesquise por um termo diferente.'];
        viewport.innerHTML=`<div class="card">${empty(head,body,'<button type="button" class="btn btn-secondary" data-action="clear-filters">Explorar todas as questões</button>',mode==='due'?'check':'book')}</div>`;return;
      }
      paintQuestion();
    } catch(error){if(rid===state.renderId&&questionRequest===state.questionReq)viewport.innerHTML=`<div class="notice error" role="alert">${icon('info')}<p>${esc(error.message)}</p><button type="button" class="btn btn-secondary btn-small" data-action="reload-question">Tentar novamente</button></div>`;}
  }
  function questionMeta(q) {
    const labels=[];
    if(q.answer_status==='preliminar')labels.push('<span class="badge badge-amber">Gabarito preliminar</span>');
    if(q.status==='review')labels.push('<span class="badge badge-amber">Em revisão · sem pontuação</span>');
    if(q.status==='cancelled'||q.answer_status==='anulada')labels.push('<span class="badge badge-red">Questão anulada</span>');
    return `<div class="question-tags"><span class="badge badge-mint">${esc(q.subject)}</span><span class="badge">${esc(q.topic || 'Conhecimentos gerais')}</span>${labels.join('')}</div><p class="question-heading">${esc(q.board || 'Objetiva')} · ${esc(q.exam)}${q.year?` · ${esc(q.year)}`:''} · Questão original ${esc(q.number)}</p>`;
  }
  function questionContext(q) {return q.context?`<details class="context-box" open><summary>Texto de apoio · leia antes de responder</summary><div class="context-content">${esc(q.context)}</div></details>`:'';}
  function alternatives(q,selection,feedback,simulation=false) {
    return `<fieldset class="alternatives"><legend>Escolha uma alternativa</legend>${Object.entries(q.options || {}).map(([letter,text])=>{
      const correct=feedback&&letter===feedback.answer,incorrect=feedback&&!feedback.correct&&letter===feedback.choice;
      const cls=[selection===letter?'selected':'',feedback?'locked':'',correct?'correct':'',incorrect?'incorrect':''].filter(Boolean).join(' ');
      return `<label class="alternative ${cls}"><input type="radio" name="${simulation?'simChoice':'answerChoice'}" value="${esc(letter)}" ${selection===letter?'checked':''} ${feedback?'disabled':''}><span class="letter">${esc(letter)}</span><span class="option-text">${esc(text)}</span>${correct?'<span class="answer-marker" aria-label="Alternativa correta">✓</span>':''}${incorrect?'<span class="answer-marker" aria-label="Sua resposta incorreta">×</span>':''}</label>`;
    }).join('')}</fieldset>`;
  }
  function questionSource(q) {
    return `<details class="question-source"><summary>Origem e informações desta questão</summary><p>${esc(q.source_file || 'Caderno de estudo enviado')}${q.source_page?` · página ${esc(q.source_page)}`:''}${q.original_page?` · página original ${esc(q.original_page)}`:''}</p>${q.source_note?`<p>${esc(q.source_note)}</p>`:''}${q.review_note?`<p>${esc(q.review_note)}</p>`:''}<p>Gabarito: ${esc(q.answer_status || 'não informado')}. Explicações elaboradas para estudo, independentes da banca.</p>${renderReferences(q.references)}</details>`;
  }
  function renderReferences(refs) {if(!Array.isArray(refs)||!refs.length)return '';return `<details class="reference-list"><summary>Referências para aprofundar</summary>${refs.map(r=>`<a href="${safeUrl(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title || r.url)} ↗</a>`).join('')}</details>`;}
  function renderFeedback(f,q) {
    const editorial=q.status!=='active' || f.consultation;
    const selected=f.option_explanations?.[f.choice];
    return `<section class="feedback ${!f.correct&&!editorial?'error':''}" aria-label="Correção e explicação"><div class="feedback-header">${icon(editorial?'info':f.correct?'check':'info')}<div><strong>${editorial?'Comentário para estudo':f.correct?'Você acertou!':'Vamos entender esta questão.'}</strong><p>${f.answer?`Gabarito: alternativa ${esc(f.answer)}${f.choice?` · Sua resposta: ${esc(f.choice)}`:''}`:'Questão sem alternativa válida para pontuação.'}</p></div></div><div class="feedback-body"><h4>POR QUE ESSA É A RESPOSTA?</h4><p>${esc(f.explanation || 'A explicação desta questão está em revisão editorial.')}</p>${selected&&!f.correct?`<div class="explanation-selected"><strong>Sua alternativa ${esc(f.choice)}</strong><span class="prewrap">${esc(selected)}</span></div>`:''}${f.option_explanations&&Object.keys(f.option_explanations).length?`<details class="option-explanations"><summary>Entenda as outras alternativas</summary>${Object.entries(f.option_explanations).map(([letter,explanation])=>`<div class="explanation-item"><b>${esc(letter)}.</b>${esc(explanation)}</div>`).join('')}</details>`:''}${f.tip?`<div class="tip-box"><strong>Leve para a prova</strong>${esc(f.tip)}</div>`:''}${f.review_note?`<p class="small muted" style="margin-top:16px">Nota editorial: ${esc(f.review_note)}</p>`:''}${!editorial?`<p class="small muted" style="margin:16px 0 0">${f.ranking_counted?'Primeira resposta a esta questão registrada no ranking.':'Esta tentativa ajuda na sua revisão. O ranking considera apenas a primeira resposta de cada questão.'}</p>`:''}${renderReferences(f.references || q.references)}</div></section>`;
  }
  function paintQuestion() {
    const q=state.question,f=state.feedback,viewport=$('#questionViewport');if(!q||!viewport)return;
    const active=q.status==='active' || !q.status;
    viewport.innerHTML=`<div class="question-layout"><article class="question-card" data-question-id="${esc(q.id)}" data-highlight-user="${esc(state.user?.id ?? 'visitante')}"><div class="question-toolbar"><span class="question-position">QUESTÃO ${number(state.offset+1)} DE ${number(state.questionTotal)}</span><div class="question-actions"><button class="icon-button favorite-button ${q.favorite?'active':''}" type="button" data-action="favorite" aria-label="${q.favorite?'Remover dos favoritos':'Adicionar aos favoritos'}" aria-pressed="${!!q.favorite}">${icon('star')}</button></div></div>${questionMeta(q)}${!active?`<div class="notice warning">${icon('info')}<p>${esc(q.review_note || 'Esta questão está disponível apenas para leitura e discussão. Ela não entra no desempenho nem no ranking.')}</p></div>`:''}${questionContext(q)}<div class="question-statement">${esc(q.statement)}</div>${alternatives(q,state.choice,f)}<div class="question-controls"><div class="question-controls-left">${active?`<button id="answerButton" class="btn btn-primary" type="button" data-action="answer" ${(!state.choice||f||state.loadingAnswer)?'disabled':''}>${state.loadingAnswer?'Corrigindo…':f?'Resposta registrada':'Responder'}${icon(f?'check':'arrow')}</button>${!f?'<span class="hint">Selecione e confirme sua resposta.</span>':''}`:`<button class="btn btn-secondary" type="button" data-action="show-explanation" ${f?'disabled':''}>Ver análise editorial</button>`}</div><div class="question-controls-right"><button type="button" class="btn btn-secondary btn-small" data-action="previous-question" ${state.offset===0||state.loadingAnswer?'disabled':''}>${icon('left')}Anterior</button><button type="button" class="btn btn-secondary btn-small" data-action="next-question" ${(state.offset>=state.questionTotal-1&&!state.dynamicRemoved)||state.loadingAnswer?'disabled':''}>Próxima${icon('arrow')}</button></div></div><div id="answerFeedback" tabindex="-1" aria-live="polite">${f?renderFeedback(f,q):''}</div>${!f&&q.attempt_count>0?'<button class="btn btn-ghost btn-small" data-action="show-explanation" type="button" style="margin-top:13px">Consultar explicação de uma questão já respondida</button>':''}${questionSource(q)}</article><aside class="question-sidebar"><section class="card"><h3>Estude o conceito</h3><p>Encontrou um termo que ainda gera dúvida? Consulte uma explicação simples.</p><div class="term-tags">${(q.glossary||[]).map(term=>`<button class="term-tag" data-action="term" data-term="${esc(term)}" type="button">${esc(term)}</button>`).join('') || '<button type="button" class="term-tag" data-route="glossario">Abrir glossário</button>'}</div></section><section class="card"><h3>Antes de marcar</h3><p>Observe palavras como <strong>INCORRETA</strong>, <strong>EXCETO</strong> e <strong>NÃO</strong>. Elas mudam o que a questão está pedindo.</p><div class="divider" style="margin:13px 0"></div><p style="margin-bottom:0">${state.user?`${number(state.stats.today_count)} questões diferentes hoje.<br>Meta diária: ${number(state.user.daily_goal || 20)} questões.`:'Crie uma conta para guardar sua evolução e voltar aos seus erros.'}</p></section></aside></div>`;
    $$('input[name="answerChoice"]',viewport).forEach(input=>input.addEventListener('change',()=>{
      state.choice=input.value;$$('.alternative',viewport).forEach(label=>label.classList.toggle('selected',$('input',label).checked));
      const button=$('#answerButton');if(button)button.disabled=!state.choice||!!state.feedback||state.loadingAnswer;
    }));
  }
  async function answerQuestion() {
    if(!state.question||!state.choice||state.feedback||state.loadingAnswer)return;
    if(!requireUser())return;
    const questionId=state.question.id,choice=state.choice,routeId=state.renderId;
    state.loadingAnswer=true;const button=$('#answerButton');if(button){button.disabled=true;button.textContent='Corrigindo…';}$$('[data-action="previous-question"],[data-action="next-question"]').forEach(el=>{el.disabled=true;});
    try {
      const response=await api('/api/answers',{method:'POST',body:{question_id:questionId,choice,attempt_id:state.attemptId,elapsed_seconds:Math.max(0,Math.round((Date.now()-state.questionStarted)/1000))}});
      if(response.stats)state.stats={...emptyStats(),...response.stats};
      if(routeId===state.renderId&&state.question?.id===questionId){
        state.feedback={...response,choice:response.choice || choice};
        state.dynamicRemoved=state.filters.mode==='unanswered'||(['wrong','due'].includes(state.filters.mode)&&!!response.correct);
        state.question.attempt_count=(state.question.attempt_count||0)+1;
        state.loadingAnswer=false;paintQuestion();updateShell();
        $('#answerFeedback')?.focus({preventScroll:true});$('#answerFeedback')?.scrollIntoView({behavior:'smooth',block:'nearest'});
      }
    } catch(error){toast(error.message,true);if(error.status===401)showAuth('login');}
    finally {state.loadingAnswer=false;if(state.question?.id===questionId&&!state.feedback&&routeId===state.renderId)paintQuestion();}
  }
  async function showExplanation() {
    if(!state.question)return;
    try{const f=await api(`/api/questions/${encodeURIComponent(state.question.id)}/explanation`);state.feedback={...f,consultation:true};state.choice=null;paintQuestion();$('#answerFeedback')?.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(error){toast(error.message,true);}
  }
  async function favoriteQuestion() {
    if(!state.question||!requireUser())return;
    const id=state.question.id;try{const result=await api('/api/favorites',{method:'POST',body:{question_id:id}});if(state.question?.id===id){state.question.favorite=result.favorite;const b=$('.favorite-button');if(b){b.classList.toggle('active',result.favorite);b.setAttribute('aria-pressed',String(result.favorite));b.setAttribute('aria-label',result.favorite?'Remover dos favoritos':'Adicionar aos favoritos');}toast(result.favorite?'Questão adicionada às favoritas.':'Questão removida das favoritas.');}}catch(error){toast(error.message,true);}
  }
  function resetFilters(mode='all') {state.filters={subject:'',exam:'',topic:'',q:'',mode,status:'active'};state.questionQueryDraft='';state.offset=0;}
  async function openQuestion(id) {
    try{const q=await api(`/api/questions/${encodeURIComponent(id)}`);resetFilters();state.filters.exam=q.exam;state.filters.subject=q.subject;state.filters.q=q.statement.slice(0,70);state.questionQueryDraft=state.filters.q;navigate('questoes');}catch(error){toast(error.message,true);}
  }

  function glossaryCard(item) {
    return `<article class="glossary-card"><span class="badge">${esc(item.category || 'Conceito')}</span><h3>${esc(item.term)}</h3><p class="definition prewrap">${esc(item.definition)}</p>${item.example?`<div class="example-box"><b>Na prática</b><span class="prewrap">${esc(item.example)}</span></div>`:''}${item.tip?`<p class="glossary-tip"><strong>Na prova:</strong> ${esc(item.tip)}</p>`:''}${item.aliases?.length?`<p class="small muted" style="margin-top:12px;margin-bottom:0">Também chamado de: ${esc(item.aliases.join(', '))}.</p>`:''}${renderReferences(item.references)}</article>`;
  }
  async function renderGlossary(rid) {
    $('#main').innerHTML=title('Entenda o termo. Domine o conceito.','Definições diretas, exemplos práticos e dicas para reconhecer o assunto na prova.')+
      `<div class="glossary-tools"><div class="field"><label for="glossarySearch">O que você quer entender?</label><div class="search-input-wrap">${icon('search')}<input id="glossarySearch" type="search" value="${esc(state.glossaryQuery)}" placeholder="Ex.: polimorfismo, TCP, crase…" autocomplete="off"></div></div><div class="field"><label for="glossaryCategory">Área de conhecimento</label><select id="glossaryCategory">${selectOptions(state.glossaryCategories,state.glossaryCategory,'Todas as áreas')}</select></div></div><div id="glossaryResults">${loading('Abrindo o glossário…')}</div>`;
    let timer;$('#glossarySearch').addEventListener('input',event=>{state.glossaryQuery=event.target.value;clearTimeout(timer);timer=setTimeout(()=>loadGlossary(state.renderId),220);});
    $('#glossaryCategory').addEventListener('change',event=>{state.glossaryCategory=event.target.value;loadGlossary(state.renderId);});
    await loadGlossary(rid);
  }
  async function loadGlossary(rid) {
    const request=++state.glossaryReq;
    try{
      const data=await api(`/api/glossary?${new URLSearchParams({q:state.glossaryQuery,category:state.glossaryCategory})}`);
      if(rid!==state.renderId||request!==state.glossaryReq||!$('#glossaryResults'))return;
      state.glossaryCategories=data.categories || [];const select=$('#glossaryCategory');if(select)select.innerHTML=selectOptions(state.glossaryCategories,state.glossaryCategory,'Todas as áreas');
      state.glossaryItems=data.items||[];state.glossaryTotal=data.total||0;state.glossaryVisible=60;paintGlossaryResults();
    }catch(error){if(rid===state.renderId&&$('#glossaryResults'))$('#glossaryResults').innerHTML=`<div class="notice error">${icon('info')}<p>${esc(error.message)}</p></div>`;}
  }
  function paintGlossaryResults() {
    const target=$('#glossaryResults');if(!target)return;
    const items=state.glossaryItems,visible=Math.min(state.glossaryVisible,items.length);
    target.innerHTML=`<div class="glossary-meta"><span>${number(state.glossaryTotal)} ${state.glossaryTotal===1?'conceito encontrado':'conceitos encontrados'}</span><span>${visible<items.length?`Mostrando ${number(visible)} de ${number(items.length)}`:'Explicações para consulta durante o estudo'}</span></div>${items.length?`<div class="glossary-grid">${items.slice(0,visible).map(glossaryCard).join('')}</div>${visible<items.length?'<div style="text-align:center;margin-top:22px"><button class="btn btn-secondary" data-action="glossary-more" type="button">Carregar mais 60 conceitos</button></div>':''}`:`<div class="card">${empty('Esse termo ainda não apareceu.','Tente uma sigla, uma palavra mais curta ou outra área de conhecimento.','', 'search')}</div>`}`;
  }
  async function openTerm(term) {
    const dialog=$('#detailDialog');dialog.innerHTML=`<button type="button" class="dialog-close" data-action="close-detail" aria-label="Fechar">×</button><div class="eyebrow">GLOSSÁRIO DE ESTUDOS</div><h2 id="detailTitle">${esc(term)}</h2>${loading('Buscando a explicação…')}`;if(!dialog.open)dialog.showModal();
    try{
      const data=await api(`/api/glossary?${new URLSearchParams({q:term})}`);
      const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
      const item=data.items?.find(i=>normalize(i.term)===normalize(term)) || data.items?.find(i=>(i.aliases||[]).some(alias=>normalize(alias)===normalize(term))) || data.items?.[0];
      dialog.innerHTML=`<button type="button" class="dialog-close" data-action="close-detail" aria-label="Fechar">×</button><div class="eyebrow">GLOSSÁRIO DE ESTUDOS</div><h2 id="detailTitle">${esc(item?.term || term)}</h2>${item?glossaryCard(item):'<p class="dialog-description">Não encontramos uma definição exata. Pesquise uma expressão semelhante no glossário completo.</p>'}<div class="dialog-actions"><button class="btn btn-secondary" type="button" data-action="close-detail">Voltar à questão</button><button class="btn btn-primary" type="button" data-action="term-search" data-term="${esc(term)}">Abrir glossário</button></div>`;
    }catch(error){dialog.innerHTML=`<button class="dialog-close" data-action="close-detail" type="button" aria-label="Fechar">×</button><h2 id="detailTitle">${esc(term)}</h2><p>${esc(error.message)}</p>`;}
  }

  async function renderPerformance(rid) {
    if(!state.user){$('#main').innerHTML=title('Conheça sua evolução.','Seu desempenho mostra o que já está forte e o que precisa de mais atenção.')+`<div class="card">${empty('Os números contam a sua história','Crie sua conta para acompanhar acertos, erros, matérias e sua constância de estudo.',protectedButton(),'chart')}</div>`;return;}
    $('#main').innerHTML=loading('Analisando seu histórico…');const stats=await api('/api/stats');if(rid!==state.renderId)return;state.stats={...emptyStats(),...stats};const s=state.stats;
    const recs=s.recommendations || [];
    $('#main').innerHTML=title('Cada resposta mostra um caminho.','Acompanhe sua evolução e direcione o próximo bloco de estudos.',`<a class="btn btn-secondary btn-small" href="/api/export" download>${icon('download')}Exportar progresso</a>`)+
      `<section class="stats-grid">${statCard('Tentativas',number(s.attempts),`${number(s.unique_answered)} questões diferentes`,'book')}${statCard('Acertos',number(s.correct),`${percent(s.accuracy)} de aproveitamento`,'check',true)}${statCard('Erros',number(s.wrong),'Cada erro é um ponto para revisar','repeat')}${statCard('Pontuação',number(s.points),'Primeira resposta de cada questão','trophy')}</section>`+
      `<div class="two-col"><section class="card"><div class="section-heading"><div><h2>Aproveitamento por matéria</h2><p>Histórico completo, incluindo revisões.</p></div></div>${s.subject_stats?.length?s.subject_stats.map(subjectProgress).join(''):empty('Seu mapa de estudo começa aqui','Responda algumas questões para ver os resultados por matéria.','<button class="btn btn-primary" data-action="start-study" type="button">Começar a estudar</button>','chart')}</section><section class="card" style="margin-top:0"><div class="section-heading"><div><h2>Constância ao longo dos dias</h2><p>Uma rotina possível é uma rotina que continua.</p></div></div>${dailyChart(s.daily)}<div class="divider"></div><div class="progress-label"><span>Meta de hoje</span><strong>${number(s.today_count)} / ${number(state.user.daily_goal || s.daily_goal)}</strong></div><div class="progress-line"><span style="width:${bounded(s.today_count/(state.user.daily_goal||s.daily_goal||20)*100)}%"></span></div></section></div>`+
      `<div class="two-col" style="margin-top:22px"><section class="card"><div class="section-heading"><div><h2>Onde concentrar a atenção</h2><p>Assuntos indicados pelo seu histórico de respostas.</p></div></div>${recs.length?recs.map(r=>`<div class="list-row"><span class="step-icon">${icon('target')}</span><div class="list-row-text"><strong>${esc(r.topic)}</strong><small>${esc(r.subject)} · ${percent(r.accuracy)} de acerto · ${number(r.total)} tentativas</small></div><button class="btn btn-secondary btn-small" type="button" data-action="study-topic" data-subject="${esc(r.subject)}" data-topic="${esc(r.topic)}">Praticar</button></div>`).join(''):'<p class="muted small">As recomendações aparecerão quando houver respostas suficientes para analisar seus assuntos.</p>'}</section><section class="card" style="margin-top:0"><div class="section-heading"><div><h2>Últimas respostas</h2><p>Retome uma questão recente.</p></div></div><div class="recent-list">${s.recent?.length?s.recent.slice(0,8).map(item=>`<div class="recent-item"><span class="result-dot ${item.correct?'':'wrong'}" aria-label="${item.correct?'Acerto':'Erro'}">${item.correct?'✓':'×'}</span><button type="button" data-action="open-question" data-id="${esc(item.question_id)}">${esc(item.exam)} · questão ${esc(item.number)}<small>${esc(item.subject)}${item.created_at?` · ${esc(brazilianDateTime(item.created_at))}`:''}</small></button></div>`).join(''):'<p class="muted small">Suas primeiras respostas aparecerão aqui.</p>'}</div></section></div>`;
  }
  async function renderRanking(rid) {
    $('#main').innerHTML=loading('Abrindo o ranking…');const data=await api('/api/ranking');if(rid!==state.renderId)return;
    const notice=!state.user?`<div class="notice">${icon('info')}<div><p>O ranking reúne participantes que escolheram compartilhar o desempenho. Crie uma conta para registrar seu estudo e decidir se quer participar.</p></div>${protectedButton('Criar conta')}</div>`:!state.user.ranking_opt_in?`<div class="notice">${icon('info')}<div><p>Seu perfil está fora do ranking público. Suas respostas continuam sendo salvas normalmente. Você pode mudar essa preferência quando quiser.</p></div><button class="btn btn-secondary btn-small" type="button" data-route="perfil">Preferências</button></div>`:'';
    $('#main').innerHTML=title('Evolução que inspira.','Um incentivo à constância, com regras claras e participantes reais.')+notice+
      `<section class="card ranking-card">${data.items?.length?`<div class="table-wrap"><table class="ranking-table" aria-label="Classificação dos participantes"><thead><tr><th scope="col">Posição</th><th scope="col">Participante</th><th scope="col">Pontos</th><th scope="col">Acertos</th><th scope="col">Questões</th></tr></thead><tbody>${data.items.map(item=>`<tr class="${item.is_me?'is-me':''}"><td data-label="Posição"><span class="rank-number ${item.rank<=3?'top':''}">${number(item.rank)}</span></td><td data-label="Participante"><span class="ranking-person">${esc(item.name)} ${item.is_me?'<span class="me-label">Você</span>':''}</span></td><td data-label="Pontos"><strong class="mono">${number(item.points)}</strong></td><td class="mono" data-label="Acertos">${percent(item.accuracy)}</td><td class="mono" data-label="Questões">${number(item.answered)}</td></tr>`).join('')}</tbody></table></div>`:empty('O ranking está começando.','Ainda não há participantes com respostas registradas e participação pública ativada. Os resultados surgem conforme as pessoas estudam.','<button class="btn btn-primary" data-action="start-study" type="button">Ir para as questões</button>','trophy')}<p class="ranking-rule"><strong>Como funciona:</strong> ${esc(data.rule || 'Apenas a primeira resposta de cada questão entra na pontuação. Repetir uma questão continua ajudando no aprendizado, sem aumentar artificialmente o ranking.')}</p></section>`;
  }
  async function renderSources(rid) {
    $('#main').innerHTML=loading('Conferindo as fontes…');const data=await api('/api/sources');if(rid!==state.renderId)return;
    const exams=data.exams || [];
    $('#main').innerHTML=title('Clareza sobre o que você estuda.','Conheça a origem das questões e os critérios usados para corrigir e registrar seu aprendizado.')+
      `<div class="stats-grid">${statCard('Questões no acervo',number(state.catalog.total),'Questões transcritas para leitura','book')}${statCard('Concursos de origem',number(exams.length || state.catalog.exams?.length),'Identificados nos materiais enviados','source')}${statCard('Aptas ao treino',number(state.catalog.active),'Com resposta e conteúdo utilizáveis','check')}${statCard('Sem pontuação',number((state.catalog.review||0)+(state.catalog.cancelled||0)),'Revisão editorial ou anulação','info')}</div>`+
      `<div class="notice warning">${icon('info')}<p>Os comentários e as dicas são material de estudo independente. O gabarito de cada questão mantém sua identificação como definitivo ou preliminar. Questões com inconsistência relevante ficam fora do treino pontuado.</p></div>`+
      `<div class="sources-grid">${exams.map(exam=>`<article class="source-card"><span class="badge ${String(exam.answer_status).includes('preliminar')?'badge-amber':'badge-mint'}">${esc(exam.answer_status || 'Consulte o gabarito da questão')}</span><h3>${esc(exam.name || exam.exam || 'Concurso')}</h3><p>${esc(exam.note || '')}</p><dl><dt>Banca</dt><dd>Objetiva</dd><dt>Questões</dt><dd>${number(exam.count ?? exam.question_count ?? exam.total)}</dd>${exam.year?`<dt>Ano</dt><dd>${esc(exam.year)}</dd>`:''}</dl>${renderReferences(exam.references)}</article>`).join('')}</div>`+
      `<section class="card" style="margin-top:22px"><h2>Critérios e observações</h2><div style="margin-top:15px">${(data.notes||[]).map(note=>`<p class="small muted" style="line-height:1.9">${esc(typeof note==='string'?note:note.note || note.text || JSON.stringify(note))}</p>`).join('') || '<p class="small muted">A origem, a página e eventuais notas editoriais aparecem em cada questão. O ranking utiliza a primeira tentativa; o desempenho reúne todas as tentativas. Questões anuladas ou em revisão não somam pontos.</p>'}</div></section>`+
      (data.extra_resources?.length?`<section class="card"><h2>Mais materiais para sua preparação</h2><p class="small muted">Links encontrados para consulta e conferência dos documentos de origem.</p><div class="source-extra">${data.extra_resources.map(resource=>`<div><a href="${safeUrl(resource.url)}" rel="noopener noreferrer" target="_blank">${esc(resource.title)} ↗</a><p>${esc(resource.note || '')}</p></div>`).join('')}</div></section>`:'');
  }
  function renderProfile() {
    if(!state.user){$('#main').innerHTML=title('Seu estudo, do seu jeito.','Defina uma meta possível e acompanhe seu progresso em uma conta pessoal.')+`<div class="card">${empty('Entre para personalizar sua preparação','Seu perfil guarda sua meta, suas respostas e suas preferências de participação no ranking.',protectedButton(),'settings')}</div>`;return;}
    const u=state.user;
    $('#main').innerHTML=title('Seu estudo, do seu jeito.','Ajuste sua meta e escolha como quer participar.')+`<div class="profile-layout"><section class="card"><h2>Preferências da conta</h2><p class="profile-username">Nome de usuário: <strong>${esc(u.username)}</strong></p><form id="profileForm"><div class="form-grid"><div class="field"><label for="profileName">Nome exibido</label><input id="profileName" name="name" value="${esc(u.name)}" required maxlength="60"></div><div class="field"><label for="dailyGoal">Meta diária de questões</label><input id="dailyGoal" name="daily_goal" type="number" min="1" max="300" value="${Number(u.daily_goal)||20}" required><small class="field-help">Conta questões diferentes respondidas no dia.</small></div><label class="checkbox-label span-2"><input name="ranking_opt_in" type="checkbox" ${u.ranking_opt_in?'checked':''}><span>Participar do ranking público com meu nome e desempenho.<br><span class="field-help">Você pode desativar a participação sem perder seu histórico.</span></span></label></div><div class="profile-actions"><button type="submit" class="btn btn-primary">${icon('check')}Salvar preferências</button><span id="profileStatus" class="small muted" role="status"></span></div></form><div class="divider"></div><h3>Seu histórico de estudo</h3><p class="small muted">Baixe uma cópia do seu progresso em JSON. O arquivo contém suas respostas e preferências para consulta e backup.</p><div class="profile-actions"><a class="btn btn-secondary" href="/api/export" download>${icon('download')}Exportar meu progresso</a><button type="button" class="btn btn-secondary" data-action="logout">${icon('logout')}Sair da conta</button></div></section></div>`;
    $('#profileForm').addEventListener('submit',async event=>{
      event.preventDefault();const form=event.target,data=Object.fromEntries(new FormData(form)),button=$('button[type="submit"]',form);button.disabled=true;
      try{const result=await api('/api/profile',{method:'POST',body:{name:data.name,daily_goal:Number(data.daily_goal),ranking_opt_in:!!data.ranking_opt_in}});state.user=result.user;state.stats.daily_goal=state.user.daily_goal;updateShell();$('#profileStatus').textContent='Preferências salvas.';toast('Seu espaço de estudos foi atualizado.');}catch(error){toast(error.message,true);}finally{button.disabled=false;}
    });
  }

  async function renderSimulations(rid) {
    if(!state.user){$('#main').innerHTML=title('Treine também o ritmo da prova.','Questões reunidas, tempo definido e correção ao final.')+`<div class="card">${empty('Seu próximo treino está aqui','Entre para criar um simulado e receber um relatório das suas respostas ao finalizar.',protectedButton(),'clock')}</div>`;return;}
    if(state.simResult){paintSimulationResults();return;}
    if(!state.simulation){
      const stored=storageGet(simStorageKey());
      if(stored){
        $('#main').innerHTML=loading('Retomando seu simulado…');
        try{
          const data=await api(`/api/simulations/${encodeURIComponent(stored)}`);if(rid!==state.renderId)return;
          if(data.state==='finished'){storageSet(simStorageKey(),null);state.simResult=data;paintSimulationResults();return;}
          state.simulation=data;state.simAnswers={...(data.answers||{})};state.simIndex=0;state.simAutoFinishAttempted=false;
        }catch(error){storageSet(simStorageKey(),null);toast('Não foi possível retomar o simulado salvo. Você pode iniciar um novo treino.',true);}
      }
    }
    if(state.simulation){paintSimulation();return;}
    try {const history=await api('/api/simulations');if(rid!==state.renderId)return;state.simSessions=history.items||[];}catch(_){state.simSessions=[];}
    $('#main').innerHTML=title('Treine também o ritmo da prova.','Escolha seu treino e reserve um tempo para responder com atenção.')+
      `<div class="simulation-setup"><section class="card"><div class="section-heading"><div><h2>Monte seu simulado</h2><p>O resultado aparece depois da finalização.</p></div></div><form id="simulationForm"><div class="form-grid"><div class="field"><label for="simCount">Quantidade de questões</label><select id="simCount" name="count"><option value="10">10 questões · treino rápido</option><option value="20" selected>20 questões · bloco de estudo</option><option value="30">30 questões · treino completo</option><option value="40">40 questões · ritmo de prova</option></select></div><div class="field"><label for="simMinutes">Tempo disponível</label><select id="simMinutes" name="minutes"><option value="15">15 minutos</option><option value="30" selected>30 minutos</option><option value="45">45 minutos</option><option value="60">1 hora</option><option value="90">1 hora e 30 minutos</option><option value="120">2 horas</option></select></div><div class="field"><label for="simSubject">Matéria</label><select id="simSubject" name="subject">${selectOptions(state.catalog.subjects||[],'','Todas as matérias')}</select></div><div class="field"><label for="simExam">Concurso</label><select id="simExam" name="exam">${selectOptions(state.catalog.exams||[],'','Todos os concursos')}</select></div></div><p class="field-help" style="margin:17px 0">Somente questões aptas ao treino são selecionadas. Se os filtros tiverem menos questões que o solicitado, o simulado usará todas as disponíveis.</p><button type="submit" class="btn btn-primary">${icon('clock')}Iniciar simulado</button></form></section><aside class="card"><div class="eyebrow">UM TREINO COM PROPÓSITO</div><h2>Encontre o seu ritmo.</h2><ul class="setup-list"><li>Responda sem consultar o gabarito. A correção fica disponível ao final.</li><li>Você pode pular uma questão e voltar a ela pelo painel de navegação.</li><li>Cada escolha é salva. O tempo continua correndo se você sair desta tela.</li><li>Ao acabar o tempo, valem as escolhas que já estavam salvas no servidor.</li><li>As respostas ajudam no seu histórico. Questões repetidas não aumentam sua pontuação no ranking.</li></ul></aside></div>`;
    if(state.simSessions.length){
      const section=document.createElement('section');section.className='card';section.style.marginTop='22px';
      section.innerHTML='<h2>Seus últimos simulados</h2><p class="small muted">Retome um treino ou consulte uma correção anterior.</p>'+state.simSessions.map(sim=>{const date=brazilianDateTime(sim.started_at);return `<div class="list-row"><span class="step-icon">${icon(sim.state==='finished'?'check':'clock')}</span><div class="list-row-text"><strong>${number(sim.total)} questões · ${esc(date)}</strong><small>${sim.state==='finished'?'Concluído':'Em andamento · o tempo continua correndo'}</small></div><button class="btn btn-secondary btn-small" type="button" data-action="resume-simulation" data-id="${esc(sim.id)}">${sim.state==='finished'?'Ver resultado':'Retomar'}</button></div>`;}).join('');$('#main').appendChild(section);
    }
    $('#simulationForm').addEventListener('submit',startSimulation);
  }
  async function resumeSimulation(id) {
    if(!requireUser())return;
    try {
      const data=await api(`/api/simulations/${encodeURIComponent(id)}`);
      if(data.state==='finished'){state.simResult=data;state.simulation=null;paintSimulationResults();}
      else{state.simulation=data;state.simAnswers={...(data.answers||{})};state.simIndex=0;state.simResult=null;state.simAutoFinishAttempted=false;storageSet(simStorageKey(),String(data.id));paintSimulation();}
      updateShell();
    }catch(error){toast(error.message,true);}
  }
  async function startSimulation(event) {
    event.preventDefault();if(!requireUser())return;
    const form=event.target,fields=Object.fromEntries(new FormData(form)),button=$('button[type="submit"]',form);button.disabled=true;
    try{
      const data=await api('/api/simulations',{method:'POST',body:{count:Number(fields.count),minutes:Number(fields.minutes),subject:fields.subject,exam:fields.exam}});
      state.simulation=data;state.simAnswers={...(data.answers||{})};state.simIndex=0;state.simResult=null;state.simFinishing=false;state.simAutoFinishAttempted=false;storageSet(simStorageKey(),String(data.id));paintSimulation();updateShell();
    }catch(error){toast(error.message,true);}finally{button.disabled=false;}
  }
  function simRemaining() {
    if(!state.simulation)return 0;
    const expires=new Date(state.simulation.expires_at).getTime();
    if(Number.isNaN(expires))return Number(state.simulation.remaining_seconds)||0;
    return Math.max(0,Math.ceil((expires-Date.now())/1000));
  }
  function formatTime(seconds) {
    const total=Math.max(0,Math.floor(Number(seconds)||0));
    const hours=Math.floor(total/3600),minutes=Math.floor(total%3600/60),remainingSeconds=total%60;
    const clock=[minutes,remainingSeconds].map(value=>String(value).padStart(2,'0')).join(':');
    return hours?`${String(hours).padStart(2,'0')}:${clock}`:clock;
  }
  function updateSimClock() {
    const active=$('#activeSimulation');if(!active)return;
    if(!state.simulation || state.simResult){active.hidden=true;return;}
    const seconds=simRemaining();active.hidden=false;active.textContent=`Simulado · ${formatTime(seconds)}`;
    const timer=$('#simTimer');if(timer){timer.textContent=formatTime(seconds);timer.parentElement.classList.toggle('warning',seconds<300);}
    if(seconds<=0&&!state.simFinishing&&!state.simAutoFinishAttempted){state.simAutoFinishAttempted=true;finishSimulation(true);}
  }
  function paintSimulation() {
    const sim=state.simulation;if(!sim?.items?.length){state.simulation=null;renderSimulations(state.renderId);return;}
    state.simIndex=Math.min(state.simIndex,sim.items.length-1);const q=sim.items[state.simIndex],selected=state.simAnswers[q.id];
    const answered=Object.keys(state.simAnswers).filter(id=>sim.items.some(item=>item.id===id)).length;
    $('#main').innerHTML=title('Concentre-se em uma questão por vez.',`Simulado em andamento · ${number(answered)} de ${number(sim.items.length)} respondidas.`,`<div class="timer-pill" aria-label="Tempo restante">${icon('clock')}<span id="simTimer">${formatTime(simRemaining())}</span></div>`)+
      `<div class="question-layout"><article class="question-card" data-question-id="${esc(q.id)}" data-highlight-user="${esc(state.user?.id ?? 'visitante')}"><div class="question-toolbar"><span class="question-position">QUESTÃO ${number(state.simIndex+1)} DE ${number(sim.items.length)}</span><span class="badge badge-blue">Modo simulado</span></div>${questionMeta(q)}${questionContext(q)}<div class="question-statement">${esc(q.statement)}</div>${alternatives(q,selected,null,true)}<div class="question-controls"><div class="question-controls-left"><button type="button" class="btn btn-secondary btn-small" data-action="sim-clear" ${selected?'':'disabled'}>Limpar escolha</button><span class="hint">Sua escolha é salva automaticamente.</span></div><div class="question-controls-right"><button type="button" class="btn btn-secondary btn-small" data-action="sim-prev" ${state.simIndex===0?'disabled':''}>${icon('left')}Anterior</button><button type="button" class="btn btn-primary btn-small" data-action="sim-next" ${state.simIndex===sim.items.length-1?'disabled':''}>Próxima${icon('arrow')}</button></div></div></article><aside class="question-sidebar"><section class="card"><h3>Navegue pelas questões</h3><p>As questões respondidas ficam destacadas em azul.</p><div class="question-palette">${sim.items.map((item,index)=>`<button type="button" class="palette-btn ${index===state.simIndex?'active':''} ${state.simAnswers[item.id]?'answered':''}" data-action="sim-goto" data-index="${index}" aria-label="Questão ${index+1}${state.simAnswers[item.id]?', respondida':''}" ${index===state.simIndex?'aria-current="true"':''}>${index+1}</button>`).join('')}</div><p class="save-status" id="simSaveStatus" role="status">${state.simSaving?'Salvando escolhas…':'Escolhas salvas no servidor.'}</p><button type="button" class="btn btn-dark" data-action="sim-finish" style="width:100%" ${state.simFinishing?'disabled':''}>${state.simFinishing?'Finalizando…':'Finalizar simulado'}</button></section><section class="card"><h3>Antes de finalizar</h3><p>Confira se deixou alguma questão em branco. A correção e as explicações estarão disponíveis no resultado.</p></section></aside></div>`;
    $$('input[name="simChoice"]').forEach(input=>input.addEventListener('change',()=>{
      state.simAnswers[q.id]=input.value;
      $$('.alternative').forEach(label=>label.classList.toggle('selected',$('input',label).checked));
      const clear=$('[data-action="sim-clear"]');if(clear)clear.disabled=false;
      const palette=$(`[data-action="sim-goto"][data-index="${state.simIndex}"]`);if(palette)palette.classList.add('answered');
      saveSimulation();
    }));
    updateSimClock();
  }
  function saveSimulation() {
    if(!state.simulation||state.simFinishing)return Promise.resolve();
    const id=state.simulation.id,answers={...state.simAnswers};state.simSaving=true;
    const status=$('#simSaveStatus');if(status)status.textContent='Salvando escolhas…';
    state.simSaveQueue=state.simSaveQueue.catch(()=>{}).then(async()=>{
      if(state.simulation?.id!==id||state.simResult)return;
      try{
        await api(`/api/simulations/${encodeURIComponent(id)}`,{method:'PUT',body:{answers}});
        const el=$('#simSaveStatus');if(el)el.textContent='Escolhas salvas no servidor.';
      }catch(error){
        const el=$('#simSaveStatus');if(el)el.textContent=error.code==='simulation_expired'?'Tempo encerrado. Corrigindo as escolhas salvas.':'Falha ao salvar. Suas escolhas continuam nesta tela.';
        if(error.code==='simulation_expired'){if(!state.simFinishing)setTimeout(()=>finishSimulation(true),0);}
        else{toast(error.message,true);}
      }finally{state.simSaving=false;}
    });
    return state.simSaveQueue;
  }
  function confirmFinishSimulation() {
    if(!state.simulation||state.simFinishing)return;
    const count=state.simulation.items.length,answered=Object.keys(state.simAnswers).length;
    const dialog=$('#detailDialog');
    dialog.innerHTML=`<button class="dialog-close" data-action="close-detail" type="button" aria-label="Fechar">×</button><div class="eyebrow">REVISÃO FINAL</div><h2 id="detailTitle">Finalizar o simulado?</h2><p class="dialog-description">Você respondeu ${number(answered)} de ${number(count)} questões.${answered<count?` Ainda há ${number(count-answered)} em branco.`:''} Ao finalizar, suas respostas serão corrigidas e registradas no histórico.</p><div class="dialog-actions"><button class="btn btn-secondary" type="button" data-action="close-detail">Continuar respondendo</button><button class="btn btn-primary" type="button" data-action="sim-confirm-finish">Finalizar e corrigir</button></div>`;if(!dialog.open)dialog.showModal();
  }
  async function finishSimulation(expired=false) {
    if(!state.simulation||state.simFinishing)return;
    state.simFinishing=true;$('#detailDialog').close();const sim=state.simulation;
    const button=$('[data-action="sim-finish"]');if(button){button.disabled=true;button.textContent='Finalizando…';}
    try {
      // Aguarda o salvamento já enviado; o servidor decide quais respostas chegaram antes do prazo.
      try{await state.simSaveQueue;}catch(_){/* Finish também envia as escolhas ainda em memória, se houver tempo. */}
      const result=await api(`/api/simulations/${encodeURIComponent(sim.id)}/finish`,{method:'POST',body:{answers:{...state.simAnswers}}});
      state.simResult={...result,items:sim.items};state.simulation=null;storageSet(simStorageKey(),null);
      if(result.stats)state.stats={...emptyStats(),...result.stats};else await refreshStats();
      if(expired)toast('O tempo terminou. Confira a correção das respostas salvas.');else toast('Simulado concluído. Seu resultado está pronto.');
      if(state.route==='simulados')paintSimulationResults();else navigate('simulados');updateShell();
    }catch(error){toast(error.message,true);const status=$('#simSaveStatus');if(status)status.textContent='Não foi possível finalizar. Tente novamente.';if(button){button.disabled=false;button.textContent='Tentar finalizar novamente';}}
    finally{state.simFinishing=false;}
  }
  function paintSimulationResults() {
    const r=state.simResult;if(!r)return;
    const results=r.results||[],items=r.items||[],total=r.total||results.length;
    $('#main').innerHTML=title('Agora, transforme o resultado em estudo.','Confira as explicações e observe os pontos que merecem uma nova revisão.',`<button class="btn btn-primary" type="button" data-action="new-simulation">Novo simulado${icon('arrow')}</button>`)+
      `<section class="result-hero"><div class="eyebrow">SIMULADO CONCLUÍDO</div><h2>Mais um passo na sua preparação.</h2><div class="result-score">${percent(r.accuracy)}</div><p>${number(r.correct)} acertos em ${number(total)} questões${r.elapsed_seconds!=null?` · Tempo: ${formatTime(Math.round(r.elapsed_seconds))}`:''}</p><div class="result-grid"><div><strong style="color:var(--accent)">${number(r.correct)}</strong><small>ACERTOS</small></div><div><strong style="color:var(--red)">${number(r.wrong)}</strong><small>ERROS</small></div><div><strong>${number(r.unanswered)}</strong><small>EM BRANCO</small></div></div></section><div class="section-heading"><div><h2>Revisão comentada</h2><p>Abra uma questão para entender a resposta.</p></div><button class="text-link" type="button" data-route="revisao">Ir ao caderno de erros →</button></div>`+
      results.map((item,index)=>{const q=items.find(x=>x.id===item.question_id);return `<details class="result-review"><summary><span class="result-dot ${item.correct?'':'wrong'}">${item.correct?'✓':item.choice?'×':'—'}</span><span>${index+1}. ${esc(item.exam || q?.exam || '')} · questão ${esc(item.number || q?.number || index+1)}</span><span class="badge ${item.correct?'badge-mint':'badge-red'}">${item.choice?`Marcou ${esc(item.choice)}`:'Em branco'}</span></summary><div class="result-review-body">${q?`<p class="prewrap">${esc(q.statement)}</p>`:''}<p><strong>Gabarito: ${esc(item.answer || '—')}</strong></p><p class="prewrap">${esc(item.explanation || '')}</p>${item.choice&&item.option_explanations?.[item.choice]?`<div class="example-box"><b>Sua alternativa</b>${esc(item.option_explanations[item.choice])}</div>`:''}${item.tip?`<div class="tip-box"><strong>Leve para a prova</strong>${esc(item.tip)}</div>`:''}<button class="btn btn-ghost btn-small" type="button" data-action="open-question" data-id="${esc(item.question_id)}">Abrir a questão completa →</button></div></details>`;}).join('');
  }

  async function logout() {
    try{
      if(state.simulation)try{await saveSimulation();}catch(_){}
      await api('/api/auth/logout',{method:'POST',body:{}});state.user=null;state.stats=emptyStats();state.simulation=null;state.simResult=null;state.simAnswers={};resetFilters();await bootstrap();toast('Você saiu da conta. Seu histórico está salvo.');navigate('inicio');
    }catch(error){toast(error.message,true);}
  }
  async function handleAction(event) {
    const routeElement=event.target.closest('[data-route]');
    if(routeElement){event.preventDefault();navigate(routeElement.dataset.route);return;}
    const trigger=event.target.closest('[data-action]');if(!trigger||trigger.disabled)return;
    const action=trigger.dataset.action;
    if(action==='menu')toggleSidebar();
    else if(action==='auth')showAuth(trigger.dataset.auth || 'login');
    else if(action==='close-auth')$('#authDialog').close();
    else if(action==='close-detail')$('#detailDialog').close();
    else if(action==='auth-switch')showAuth(state.authMode==='login'?'register':'login');
    else if(action==='toggle-password'){
      const input=$('#authPassword'),show=input.type==='password';input.type=show?'text':'password';trigger.textContent=show?'Ocultar':'Mostrar';trigger.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');
    }
    else if(action==='retry')renderRoute();
    else if(action==='start-study'){resetFilters();navigate('questoes');}
    else if(action==='study-subject'){resetFilters();state.filters.subject=trigger.dataset.subject;navigate('questoes');}
    else if(action==='study-topic'){resetFilters();state.filters.subject=trigger.dataset.subject;state.filters.topic=trigger.dataset.topic;navigate('questoes');}
    else if(action==='question-mode'){state.filters.mode=trigger.dataset.mode;state.offset=0;renderRoute();}
    else if(action==='clear-filters'){resetFilters();navigate('questoes');}
    else if(action==='reload-question')loadQuestion();
    else if(action==='previous-question'){state.offset=Math.max(0,state.offset-1);loadQuestion();}
    else if(action==='next-question'){state.offset+=state.dynamicRemoved?0:1;loadQuestion();}
    else if(action==='answer')answerQuestion();
    else if(action==='show-explanation')showExplanation();
    else if(action==='favorite')favoriteQuestion();
    else if(action==='glossary-more'){state.glossaryVisible+=60;paintGlossaryResults();}
    else if(action==='term')openTerm(trigger.dataset.term);
    else if(action==='term-search'){$('#detailDialog').close();state.glossaryQuery=trigger.dataset.term;state.glossaryCategory='';navigate('glossario');}
    else if(action==='open-question')openQuestion(trigger.dataset.id);
    else if(action==='logout')logout();
    else if(action==='resume-simulation')resumeSimulation(trigger.dataset.id);
    else if(action==='sim-prev'){state.simIndex=Math.max(0,state.simIndex-1);paintSimulation();}
    else if(action==='sim-next'){state.simIndex=Math.min(state.simulation.items.length-1,state.simIndex+1);paintSimulation();}
    else if(action==='sim-goto'){state.simIndex=Number(trigger.dataset.index)||0;paintSimulation();}
    else if(action==='sim-clear'){const q=state.simulation?.items[state.simIndex];if(q){delete state.simAnswers[q.id];saveSimulation();paintSimulation();}}
    else if(action==='sim-finish')confirmFinishSimulation();
    else if(action==='sim-confirm-finish')finishSimulation(false);
    else if(action==='new-simulation'){state.simResult=null;state.simulation=null;state.simAnswers={};renderSimulations(state.renderId);}
  }
  document.addEventListener('click',handleAction);
  $('#sidebarBackdrop').addEventListener('click',closeSidebar);
  $('#accountButton').addEventListener('click',()=>state.user?navigate('perfil'):showAuth('login'));
  $('#activeSimulation').addEventListener('click',()=>navigate('simulados'));
  $('#globalSearch').addEventListener('click',()=>{navigate('glossario');setTimeout(()=>$('#glossarySearch')?.focus(),80);});
  window.addEventListener('hashchange',()=>{window.scrollTo({top:0});renderRoute();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeSidebar();});
  for(const selector of ['#authDialog','#detailDialog']){
    $(selector).addEventListener('click',event=>{if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.currentTarget.close();}});
  }
  setInterval(updateSimClock,1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateSimClock();});
  bootstrap().then(renderRoute).catch(error=>{
    $('#main').innerHTML=`<div class="card">${empty('Não foi possível abrir seu espaço',error.message,'<button class="btn btn-primary" id="bootRetry" type="button">Tentar novamente</button>','info')}</div>`;
    $('#bootRetry')?.addEventListener('click',()=>location.reload());
  });
})();
