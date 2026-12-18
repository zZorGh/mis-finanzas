/* Service worker: la app siempre trae lo último de la red; el caché es solo para
   abrir sin conexión (muestra tus últimos datos locales). */
const CACHE = 'mis-finanzas-v41';
const PREF = 'misoles-pref';
const SHARE = 'misoles-share';
/* Librerías pesadas de reportes: no se precargan; se guardan la primera vez que se usan. */
const RUNTIME = [
  'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'
];
const ASSETS = [
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'
];
/* Solo la app se guarda como './index.html'. La landing, la página legal y las direcciones que no existen van por su cuenta:
   si se guardaran ahí, sin internet se abriría esa página en vez de la app. */
const RAIZ = new URL(self.registration.scope).pathname;
const esApp = url => url.origin === location.origin && (url.pathname === RAIZ || url.pathname === RAIZ + 'index.html');
/* GitHub Pages llegó a entregar archivos vacíos con «200 OK» (13-14 dic. 2026): nunca se guardan ni tapan la copia buena. */
const vacia = r => r.headers.get('content-length') === '0';
const sirve = r => !!(r && r.status === 200 && r.type === 'basic' && !r.redirected && !vacia(r));
const guarda = (clave, r) => { if (!sirve(r)) return Promise.resolve(); const cp = r.clone(); return caches.open(CACHE).then(c => c.put(clave, cp)).catch(() => {}); };
const LENTO = 4000;
/* Red primero. Si la red falla o no responde en LENTO ms, lo guardado (la copia nueva se guarda igual, para la próxima vez). */
async function pagina(e, clave) {
  const red = fetch(e.request).then(r => ({ r, g: guarda(clave, r) }));
  e.waitUntil(red.then(x => x.g).catch(() => {}));
  const hay = await caches.open(CACHE).then(c => c.match(clave)).catch(() => undefined);
  if (!hay) return (await red).r;
  let t;
  const espera = new Promise(ok => { t = setTimeout(() => ok(null), LENTO); });
  try {
    const x = await Promise.race([red, espera]);
    if (x && x.r.status < 500 && !vacia(x.r)) return x.r;
  } catch (_) {} finally { clearTimeout(t); }
  return hay;
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* La app queda guardada desde la primera visita */
    await fetch('./', { cache: 'no-cache' }).then(r => sirve(r) ? c.put('./index.html', r) : null).catch(() => {});
    await c.addAll(ASSETS).catch(() => {});
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== PREF && k !== SHARE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function recibirCompartido(req) {
  try {
    const f = await req.formData();
    const x = [...new Set(['title', 'text'].map(k => f.get(k)).filter(v => typeof v === 'string' && v.trim()).map(v => v.trim()))].join('\n').slice(0, 600);
    if (x) { const c = await caches.open(SHARE); await c.put('./__compartido', new Response(JSON.stringify({ x, t: Date.now() }), { headers: { 'Content-Type': 'application/json' } })); }
  } catch (_) {}
  return Response.redirect(new URL('./#compartido', self.location).href, 303);
}
self.addEventListener('fetch', e => {
  const req = e.request;
  let url; try { url = new URL(req.url); } catch (_) { return; }
  // Compartir a MiS²oles: el texto se queda en este dispositivo y nunca llega al servidor de la página.
  if (req.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/compartir')) { e.respondWith(recibirCompartido(req)); return; }
  if (req.method !== 'GET') return;
  // La API de Supabase (auth y datos) siempre a la red, nunca cacheada.
  if (url.hostname.endsWith('supabase.co') && url.pathname !== '/') return;

  if (esApp(url)) { e.respondWith(pagina(e, './index.html')); return; }
  if (req.mode === 'navigate') {
    // Otras páginas del sitio: cada una con su propia copia; si nunca se visitó, sin internet se abre la app.
    e.respondWith(pagina(e, url.origin + url.pathname).catch(() => caches.match('./index.html').then(r => r || Response.error())));
    return;
  }
  // Recursos estáticos (scripts, íconos): caché primero, rápido.
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(resp => {
      try { if (resp && resp.ok && !vacia(resp) && (url.origin === location.origin || ASSETS.indexOf(req.url) >= 0 || RUNTIME.indexOf(req.url) >= 0)) { const cp = resp.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } } catch (_) {}
      return resp;
    }).catch(() => undefined))
  );
});
/* Recordatorios: el aviso llega sin contenido; el texto se elige aquí, con el idioma y la frecuencia guardados en este dispositivo. */
const AVISOS = {
  es: { diario: '¿Ya anotaste tus gastos de hoy? Te toma menos de un minuto.', semanal: 'Revisa cómo te fue esta semana y anota lo que falte.' },
  en: { diario: 'Have you logged today’s spending? It takes less than a minute.', semanal: 'Check how your week went and log anything missing.' }
};
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let p = {};
    try { const c = await caches.open(PREF); const r = await c.match('./__pref'); if (r) p = await r.json(); } catch (_) {}
    const t = AVISOS[p.l === 'en' ? 'en' : 'es'];
    await self.registration.showNotification('MiS²oles', { body: t[p.f === 'semanal' ? 'semanal' : 'diario'], icon: 'icon-192.png', badge: 'icon-192.png', tag: 'recordatorio' });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./', self.location).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const w = l.find(c => c.url.startsWith(url));
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});
