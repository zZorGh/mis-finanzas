// En las pruebas la pestaña del mes arranca en «Todo» (la pantalla larga de siempre), salvo que la URL lleve ?tabs=on (así se prueba el comportamiento real).
// Genera wrap-repo.html: el index.html del repo dentro de un esqueleto mínimo, para que las pruebas lo abran por http.
const fs=require('fs'),path=require('path');
const pre='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;font:14px system-ui}</style><script>try{var kt="mis-finanzas-prototipo-v1-tab";if(!/[?&]tabs=on/.test(location.search)&&!localStorage.getItem(kt))localStorage.setItem(kt,"todo");}catch(e){}</script></head><body>';
// La CSP en <meta> solo vale dentro de <head>: se saca de index.html y se pone en la cabecera del esqueleto, con la huella del script
// del esqueleto. Así todas las pruebas corren con la CSP real (sin 'unsafe-inline' en scripts, dic. 2026). PRUEBAS_SIN_CSP=1 la quita.
const csp=require('./csp.js');let idx=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const meta=(idx.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)||[''])[0];idx=idx.replace(meta,'');
// http://sb.test: la nube simulada de t87 y t130 (solo en el esqueleto de pruebas)
const cab=process.env.PRUEBAS_SIN_CSP?'':csp.conHuellas(meta,csp.huellas(pre+idx),csp.huellasEstilo(pre+idx)).replace('connect-src ','connect-src http://sb.test ');
fs.writeFileSync(path.join(__dirname,'wrap-repo.html'),pre.replace('<head>','<head>'+cab)+idx+'</body></html>');
fs.copyFileSync(path.join(__dirname,'..','reportes.js'),path.join(__dirname,'reportes.js'));
console.log('wrap-repo.html generado ('+idx.length+' bytes de index.html)');
