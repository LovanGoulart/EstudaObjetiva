'use strict';
const CACHE='novo-cabrais-python-v14-dia-noite';
const FILES=["/", "/manifest.webmanifest", "/static/css/style.v14.css", "/static/js/app.v13.js", "/static/js/theme.v14.js", "/static/js/highlight.v10.js", "/static/js/pwa.v5.js", "/static/js/sync.v9.js", "/api/questoes", "/static/icons/icon-512.png", "/static/icons/icon-maskable.png", "/static/icons/icon-192.png", "/static/figuras/1-24.webp", "/static/figuras/8-24.webp", "/static/figuras/1-39.webp", "/static/figuras/4-23.webp", "/static/figuras/8-15.webp", "/static/figuras/6-35.webp", "/static/figuras/3-37.webp", "/static/figuras/7-20.webp", "/static/figuras/8-22.webp", "/static/figuras/7-33.webp", "/static/figuras/4-18.webp", "/static/figuras/3-14.webp", "/static/figuras/2-40.webp"];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES.map(path => new Request(path,{cache:"reload"})));await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys()){if(k.startsWith('novo-cabrais-python-')&&k!==CACHE)await caches.delete(k)}await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||(url.pathname.startsWith('/api/')&&url.pathname!=='/api/questoes'))return;
 if(req.mode==='navigate'||url.pathname==='/api/questoes'){
  event.respondWith((async()=>{const cache=await caches.open(CACHE),key=req.mode==='navigate'?'/':'/api/questoes';try{const r=await fetch(req);if(r.ok)await cache.put(key,r.clone());return r}catch(e){return (await cache.match(key))||Response.error()}})());return;
 }
 if(FILES.includes(url.pathname))event.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(url.pathname);if(hit)return hit;const r=await fetch(req);if(r.ok)await cache.put(url.pathname,r.clone());return r})());
});
