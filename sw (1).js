// La mia vetta: apertura senza rete e notifiche.
const V = 'vetta-5';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('vetta-') && k !== V && k !== 'vetta-flag') await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const mio = u.origin === location.origin && u.href.startsWith(registration.scope) && !u.pathname.endsWith('.csv');
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mio && !font) return;
  e.respondWith((async () => {
    const c = await caches.open(V), k = mio ? u.origin + u.pathname : e.request, vecchio = await c.match(k);
    if (font && vecchio) return vecchio;
    try {
      const r = await fetch(e.request, mio ? {cache: 'no-cache'} : {});
      if (r.ok || r.type === 'opaque') c.put(k, r.clone());
      return r;
    } catch (x) { if (vecchio) return vecchio; throw x; }
  })());
});
self.addEventListener('push', e => {
  let d = {t: 'La mia vetta', b: 'Hai segnato le spese di oggi?', u: 'mese'};
  try { d = {...d, ...e.data.json()}; } catch {}
  e.waitUntil(registration.showNotification(d.t, {body: d.b, icon: 'icona.png', badge: 'icona.png', tag: d.u, data: d.u, lang: 'it'}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = e.notification.data || 'mese';
  e.waitUntil((async () => {
    const f = await caches.open('vetta-flag');
    await f.put('flag', new Response(u));
    for (const c of await clients.matchAll({type: 'window', includeUncontrolled: true})) if (c.url.startsWith(registration.scope)) { c.postMessage({u}); return c.focus(); }
    return clients.openWindow('./#' + u);
  })());
});
