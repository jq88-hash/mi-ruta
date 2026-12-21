const prefix='mi-ruta-'+self.registration.scope+'-',cacheName=prefix+'v02-1';
const files=['./','./index.html','./app.js','./ledger.js','./ruta.css','./manifest.webmanifest',
 ...['apple','icon192','icon512','maskable','cash','scooter','food','other','repair','drink','gas'].map(n=>'./img/'+n+'.png')];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
 const path=url.href.slice(self.registration.scope.length).split('?')[0];
 if(!files.includes('./'+path))return;
 e.respondWith((async()=>{
   const cache=await caches.open(cacheName);
   const hit=await cache.match(new URL('./'+path,self.registration.scope));
   return hit||fetch(req);
 })());
});
