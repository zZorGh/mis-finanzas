// Vista previa para el dueño: la app del repo con datos de ejemplo (dev/demo.json), sin cuenta ni nube,
// que se recarga sola cada vez que se vuelve a armar index.html. Solo escucha en esta computadora.
// Uso: node dev/vista-previa.js  →  http://127.0.0.1:8777/#noviembre   (?reiniciar vuelve a los datos de ejemplo)
const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), PUERTO = 8777;
const SUELTOS = { '/reportes.js': 'application/javascript', '/manifest.webmanifest': 'application/manifest+json' };

function sembrar() {
  const demo = JSON.parse(fs.readFileSync(path.join(__dirname, 'demo.json'), 'utf8'));
  // Días de corte y pago inventados, para que se vean las fichas de las tarjetas
  const cfg = Object.assign({}, demo.cfg, { onb: 1, corteDia: { bbva: 20, bcp: 20, oh: 28 }, pagoDia: { bbva: 15, bcp: 12, oh: 25 } });
  const datos = JSON.stringify({ v: 1, S: demo.S, cfg }).replace(/</g, '\\u003c');
  return `<script>(function(){
  var D=Date,salto=new D('2026-11-22T12:00:00-05:00')-new D();
  /* el ejemplo vive el 22 de noviembre de 2026 */
  window.Date=class extends D{constructor(){if(arguments.length)super(...arguments);else super(D.now()+salto);}static now(){return D.now()+salto;}};
  var k='mis-finanzas-prototipo-v1';
  if(/[?&]reiniciar/.test(location.search)){localStorage.clear();history.replaceState(null,'',location.pathname+location.hash);}
  if(!localStorage.getItem(k)){localStorage.setItem(k,JSON.stringify(${datos}));localStorage.setItem(k+'-instalar','1');}
  var v;setInterval(function(){fetch('/__v').then(function(r){return r.text();}).then(function(t){if(v&&v!==t)location.reload();v=t;}).catch(function(){});},1500);
})();</script>`;
}

http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  const fin = (tipo, cuerpo) => { r.writeHead(200, { 'content-type': tipo, 'cache-control': 'no-store' }); r.end(cuerpo); };
  try {
    if (u === '/__v') return fin('text/plain', String(fs.statSync(path.join(raiz, 'index.html')).mtimeMs));
    if (u === '/') {
      // Sin la CSP (para el guion de ejemplo) y sin la librería de la nube: así no pide iniciar sesión
      const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8')
        .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '')
        .replace(/<script src="[^"]*supabase-js[^"]*"[^>]*><\/script>/, '');
      return fin('text/html;charset=utf-8', html.replace(/<meta charset[^>]*>/i, m => m + sembrar()));
    }
    if (SUELTOS[u]) return fin(SUELTOS[u], fs.readFileSync(path.join(raiz, u)));
  } catch (e) { console.error(e.message); }
  r.writeHead(404); r.end();
}).listen(PUERTO, '127.0.0.1', () => console.log('Vista previa en http://127.0.0.1:' + PUERTO + '/#noviembre'));
