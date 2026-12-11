'use strict';
/* Marca-texto por gesto: direita destaca, esquerda remove. */
window.highlightTool=(()=>{
  let active=false,questionId=null,store=null,onChange=()=>{},gesture=null,suppressOptionClickUntil=0;
  const DRAG_THRESHOLD=12;
  const $=id=>document.getElementById(id);
  const selector='[data-mark-part]';
  const roots=()=>[...document.querySelectorAll(selector)].filter(e=>e.dataset.markQuestion===questionId);
  const textLength=e=>e.textContent.length;
  function merge(ranges){
    const out=[];
    for(const [a,b] of ranges.slice().sort((x,y)=>x[0]-y[0]||x[1]-y[1])){
      const last=out[out.length-1];
      if(last&&a<=last[1])last[1]=Math.max(last[1],b);else out.push([a,b]);
    }
    return out;
  }
  function normalize(ranges,len){
    if(!Array.isArray(ranges))return [];
    return merge(ranges.filter(r=>Array.isArray(r)&&r.length===2&&Number.isInteger(r[0])&&Number.isInteger(r[1])&&r[0]>=0&&r[1]>r[0]&&r[1]<=len)).slice(0,80);
  }
  function setActive(value){
    active=!!value;gesture=null;document.body.classList.toggle('highlight-mode',active);
    for(const id of ['markToggle','readingMarkToggle']){const b=$(id);if(!b)continue;b.setAttribute('aria-pressed',String(active));b.textContent='Marca-texto';b.title=active?'Toque na alternativa para responder. Deslize sobre o texto: direita marca, esquerda apaga.':'Ativar marca-texto: arraste sobre o texto para a direita ou para a esquerda.';}
  }
  function hasMarks(){
    return !!(questionId&&store&&Object.values(store[questionId]||{}).some(ranges=>Array.isArray(ranges)&&ranges.length));
  }
  function updateClearButtons(){
    const disabled=!hasMarks();
    for(const id of ['clearMarks','readingClearMarks']){const b=$(id);if(b)b.disabled=disabled;}
  }
  function clearCurrent(){
    if(!hasMarks())return;
    gesture=null;
    delete store[questionId];
    roots().forEach(paint);
    updateClearButtons();
    onChange();
  }
  function setContext(id,marks,save){questionId=id;store=marks;onChange=save||(()=>{});gesture=null;updateClearButtons();}
  function unwrap(root){for(const m of root.querySelectorAll('mark[data-study-mark]'))m.replaceWith(...m.childNodes);root.normalize();}
  function paint(root){
    unwrap(root);if(!questionId||!store)return;
    const ranges=normalize(store[questionId]?.[root.dataset.markPart],textLength(root));if(!ranges.length)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let node,offset=0;
    while(node=walker.nextNode()){nodes.push([node,offset,offset+node.length]);offset+=node.length;}
    for(const [n,start,end] of nodes){for(const [a,b] of ranges.slice().reverse()){
      const lo=Math.max(start,a),hi=Math.min(end,b);if(hi<=lo)continue;
      if(hi<start+n.length)n.splitText(hi-start);
      const target=lo===start?n:n.splitText(lo-start);
      const m=document.createElement('mark');m.dataset.studyMark='';target.replaceWith(m);m.append(target);
    }}
  }
  function bind(root,part){root.dataset.markPart=part;root.dataset.markQuestion=questionId||'';paint(root);}
  function offsetAt(root,x,y){
    let node,offset;
    if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);node=p?.offsetNode;offset=p?.offset;}
    if(!node&&document.caretRangeFromPoint){const p=document.caretRangeFromPoint(x,y);node=p?.startContainer;offset=p?.startOffset;}
    if(!node||!root.contains(node)){
      // Permite iniciar/terminar na borda do texto, sem marcar outro bloco.
      const r=root.getBoundingClientRect();const cx=Math.max(r.left+1,Math.min(r.right-1,x));const cy=Math.max(r.top+1,Math.min(r.bottom-1,y));
      if(cx!==x||cy!==y){if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(cx,cy);node=p?.offsetNode;offset=p?.offset;}if(!node&&document.caretRangeFromPoint){const p=document.caretRangeFromPoint(cx,cy);node=p?.startContainer;offset=p?.startOffset;}}
    }
    if(!node||!root.contains(node))return null;
    try{const range=document.createRange();range.selectNodeContents(root);range.setEnd(node,offset);return range.toString().length;}catch(_){return null;}
  }
  function edit(root,start,end,add){
    if(!questionId||!store||start===end)return;
    const len=textLength(root),a=Math.max(0,Math.min(start,end)),b=Math.min(len,Math.max(start,end));if(b<=a)return;
    const part=root.dataset.markPart,entry=store[questionId]||Object.create(null),old=normalize(entry[part],len);
    let ranges=add?merge([...old,[a,b]]):old.flatMap(([s,e])=>e<=a||s>=b?[[s,e]]:[...(s<a?[[s,a]]:[]),...(e>b?[[b,e]]:[])]);
    if(ranges.length>80)return;
    if(ranges.length)entry[part]=ranges;else delete entry[part];
    if(Object.keys(entry).length)store[questionId]=entry;else delete store[questionId];
    roots().filter(e=>e.dataset.markPart===part).forEach(paint);updateClearButtons();onChange();
  }
  // Um toque/clique responde; somente um gesto de arraste cancela o clique.
  function down(e){
    if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
    // Um novo toque nunca deve ser bloqueado por um gesto anterior.
    suppressOptionClickUntil=0;
    if(!active)return;
    const option=e.target.closest?.('.option');
    let root=e.target.closest?.(selector);
    if(root&&(root.dataset.markQuestion!==questionId||!root.getClientRects().length))root=null;
    const offset=root?offsetAt(root,e.clientX,e.clientY):null;
    if(offset===null)root=null;
    if(!root&&!option)return;
    gesture={id:e.pointerId,root,offset,option,x:e.clientX,y:e.clientY,moved:false};
    // Nao capturar o ponteiro nem cancelar pointerdown de um toque simples.
  }
  function move(e){
    const g=gesture;if(!g||g.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>=DRAG_THRESHOLD&&!g.moved){
      g.moved=true;
      // Captura apenas depois de confirmar o arraste, preservando cliques normais.
      try{(g.root||g.option).setPointerCapture(e.pointerId)}catch(_){}
    }
  }
  function up(e){
    const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.moved&&Math.hypot(dx,dy)<DRAG_THRESHOLD)return;
    // O navegador pode gerar um click apos pointerup, mesmo durante um arraste.
    // Bloqueie esse click, mas nao o proximo toque intencional.
    suppressOptionClickUntil=Date.now()+1000;
    if(Math.abs(dx)<DRAG_THRESHOLD||!active||!g.root||g.root.dataset.markQuestion!==questionId)return;
    let end=offsetAt(g.root,e.clientX,e.clientY);if(end===null)return;
    let start=g.offset;const text=g.root.textContent;
    if(start===end){while(start>0&&!/\s/.test(text[start-1]))start--;while(end<text.length&&!/\s/.test(text[end]))end++;}
    edit(g.root,start,end,dx>0);
  }
  document.addEventListener('pointerdown',down,true);
  document.addEventListener('pointermove',move,true);
  document.addEventListener('pointerup',up,true);
  document.addEventListener('pointercancel',e=>{if(gesture?.id===e.pointerId){gesture=null;suppressOptionClickUntil=Date.now()+1000;}},true);
  document.addEventListener('click',e=>{
    if(e.detail!==0&&Date.now()<suppressOptionClickUntil&&e.target.closest?.('.option')){
      suppressOptionClickUntil=0;e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  for(const id of ['markToggle','readingMarkToggle'])$(id).addEventListener('click',()=>setActive(!active));
  for(const id of ['clearMarks','readingClearMarks'])$(id)?.addEventListener('click',clearCurrent);
  updateClearButtons();
  return {get active(){return active},setActive,setContext,bind,normalize,clearCurrent};
})();
