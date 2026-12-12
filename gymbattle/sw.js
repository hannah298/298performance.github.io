const C='gymbattle-v40';const F=['./','index.html','style.css','app.js','db.js','config.js','exercises.js','manifest.json','icon.svg','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
// Push-Nachrichten (von Firebase Cloud Messaging) anzeigen – auch wenn die App geschlossen ist
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(_){}const n=d.notification||d.data||{};
  e.waitUntil(self.registration.showNotification(n.title||'GymBattle',{body:n.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:(d.data&&d.data.tag)||undefined}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
