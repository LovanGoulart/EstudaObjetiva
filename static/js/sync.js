'use strict';
/* Identidade anônima por navegador, sincronização sem login. */
window.progressStore=(()=>{
 const KEY='novo-cabrais-objetiva-quiz-v2', TOKEN='novo-cabrais-device-v1', STAMP='novo-cabrais-saved-at-v1';
 let token='',storageOK=true,stamp=0,state=null,lastJSON='',sent=0,timer=null,busy=false,syncStatus='local',onStatus=()=>{};
 function storageRead(k){try{return localStorage.getItem(k)}catch(_){storageOK=false;return null}}
 function storageWrite(k,v){try{localStorage.setItem(k,v);return true}catch(_){storageOK=false;return false}}
 function initToken(){let t=storageRead(TOKEN);if(!t||!(/^[a-f0-9]{64}$/.test(t))){if(!globalThis.crypto?.getRandomValues)return '';t=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');storageWrite(TOKEN,t)}return t}
 function notify(){onStatus({storageOK,syncStatus})}
 async function init(cb){onStatus=cb||(()=>{});token=initToken();try{state=JSON.parse(storageRead(KEY)||'null')}catch(_){state=null}stamp=Number(storageRead(STAMP))||0;lastJSON=state?JSON.stringify(state):'';if(token&&navigator.onLine){try{const res=await fetch('/api/progresso',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(3500)});if(!res.ok)throw Error();const r=await res.json();if(r.state&&(!state||r.updatedAt>stamp)){state=r.state;stamp=r.updatedAt;lastJSON=JSON.stringify(state);storageWrite(KEY,lastJSON);storageWrite(STAMP,String(stamp));sent=stamp}else if(r.state&&r.updatedAt===stamp){sent=stamp}syncStatus='online'}catch(_){syncStatus='local'}}notify();return state||{}}
 function queue(s){const json=JSON.stringify(s);if(json!==lastJSON){state=s;lastJSON=json;stamp=Math.max(Date.now(),stamp+1);storageWrite(KEY,json);storageWrite(STAMP,String(stamp))}if(stamp>sent&&token&&navigator.onLine){clearTimeout(timer);timer=setTimeout(flush,400)}notify()}
 async function flush(keepalive=false){if(busy||!token||!state||!navigator.onLine||stamp<=sent)return;busy=true;const t=stamp,s=state;try{const body=JSON.stringify({state:s,updatedAt:t});const r=await fetch('/api/progresso',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body,cache:'no-store',keepalive:keepalive&&body.length<60000});if(r.status===409){syncStatus='conflict';sent=t}else if(r.ok){sent=t;syncStatus='synced'}else{syncStatus='local'}}catch(_){syncStatus='local'}finally{busy=false;notify();if(stamp>t&&navigator.onLine){clearTimeout(timer);timer=setTimeout(flush,400)}}}
 addEventListener('online',()=>{flush();notify()});addEventListener('offline',()=>{syncStatus='local';notify()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush(true)});addEventListener('pagehide',()=>flush(true));
 return {init,queue,flush};
})();
