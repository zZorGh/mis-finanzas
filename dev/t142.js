// t142: (1) sin internet abre siempre la app, aunque lo último visitado fuera otra página; con red lenta usa la copia;
// (2) primer uso sin saldos: no dice «No te alcanza», pide los saldos y después todo vuelve a la normalidad; (3) las métricas no cuentan robots.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8');const K='mis-finanzas-prototipo-v1',ROOT=path.join(__dirname,'..');
let ok=0,bad=0;const T=(n,c)=>{c?ok++:(bad++,console.log('FALLA',n));};
const types={'.html':'text/html;charset=utf-8','.js':'application/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
let demora=0,error=0,vacio=0,sw='';
/* El service worker anterior, tal como estaba publicado hasta el 28 nov. 2026 (lo esencial: cualquier página iba a ./index.html) */
const SW17=`const CACHE='mis-finanzas-v17';self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate')return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp));return r;}).catch(()=>caches.match('./index.html')));});`;
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]).replace(/^\/app/,'');if(u.endsWith('/'))u+='index.html';
 const f=path.join(ROOT,u),va=()=>{if(vacio){r.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain','Content-Length':'0','Cache-Control':'no-store'});r.end();return;}
  if(error){r.writeHead(503,{'Content-Type':'text/html'});r.end('<title>Caído</title>');return;}
  if(sw&&u==='/sw.js'){r.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});r.end(SW17);return;}
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404,{'Content-Type':'text/html'});r.end('<title>No existe</title>');return;}
  r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(fs.readFileSync(f));};
 demora&&/\.html$/.test(u)?setTimeout(va,demora):va();});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/app/';
 const b=await chromium.launch();
 // 1. Sin internet
 const visita=async()=>{const c=await b.newContext();await c.route(/jsdelivr|cdnjs|fonts|supabase/,r=>r.abort());const p=await c.newPage();await p.goto(base);
  await p.evaluate(()=>new Promise(ok=>{navigator.serviceWorker.ready.then(r=>{const l=()=>r.active&&r.active.state==='activated'?ok():setTimeout(l,50);l();});}));
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:15000});return{c,p};};
 const esApp=async p=>{const t=await p.title();return await p.locator('#app').count()===1&&!/Legal|No existe|Caído|Finanzas personales/.test(t);};
 for(const extra of [null,'inicio/','legal.html','no-existe']){
  const {c,p}=await visita();if(extra){await p.goto(base+extra);await p.waitForTimeout(400);}
  await c.setOffline(true);await p.goto('about:blank');await p.goto(base).catch(()=>{});
  T('sin internet abre la app tras '+(extra||'una sola visita'),await esApp(p));
  if(extra==='legal.html'){await p.goto(base+'legal.html').catch(()=>{});T('la página legal visitada también se abre sin internet',/Legal/.test(await p.title()));
   await p.goto(base+'inicio/').catch(()=>{});T('una página nunca visitada abre la app',await esApp(p));}
  if(extra==='no-existe'){const h=await p.evaluate(async()=>{const o=[];for(const k of await caches.keys())for(const r of await (await caches.open(k)).keys())o.push(r.url);return o;});T('una dirección que no existe no se guarda',!h.some(u=>/no-existe/.test(u)));}
  await c.close();}
 {const {c,p}=await visita();demora=25000;const t0=Date.now();await p.goto(base);const t=Date.now()-t0;T('con red lenta abre la copia a los 4 s ('+t+' ms)',t>3500&&t<18000&&await esApp(p));demora=0;
  error=1;await p.goto(base);T('si el servidor falla, abre la copia',await esApp(p));error=0;
  await p.goto(base);T('con red normal sigue llegando lo último',await esApp(p));await c.close();}
 // Archivos vacíos con «200 OK»: no tapan la copia ni se quedan guardados
 {const {c,p}=await visita();await p.goto(base+'inicio/');const titulo=await p.title();await p.goto(base);
  vacio=1;await p.goto(base);T('si llega vacía, abre la copia de la app',await esApp(p));
  await p.goto(base+'inicio/');T('y la de la portada visitada',titulo!==''&&await p.title()===titulo);
  await p.goto(base);const largo=()=>p.evaluate(async()=>(await (await fetch('reportes.js?v=prueba')).text()).length);
  T('un recurso vacío pasa tal cual (control)',await largo()===0);vacio=0;T('pero no se queda guardado',await largo()>1000);await c.close();}
 // Actualización: quien tiene el service worker anterior (v17), con otra página guardada en lugar de la app
 {sw='v17';const {c,p}=await visita();await p.goto(base);await p.goto(base+'legal.html');await p.waitForTimeout(500);
  T('la versión anterior sí guardaba otra página (control)',await p.evaluate(async()=>{const x=await (await caches.open('mis-finanzas-v17')).match('/app/index.html');return /Legal/.test(await x.text());}));
  sw='';await p.goto(base);await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
  /* Se espera dentro de la página: waitForFunction no espera a una condición «async» y seguía con el service worker a medio cambiar. */
  await p.evaluate(async actual=>{for(let i=0;i<400;i++){const k=await caches.keys(),r=await navigator.serviceWorker.getRegistration();
    if(k.includes(actual)&&!k.includes('mis-finanzas-v17')&&!r.installing&&!r.waiting&&r.active&&r.active.state==='activated')return;await new Promise(ok=>setTimeout(ok,50));}
   throw new Error('el service worker nuevo no terminó de activarse');},/CACHE = '([^']+)'/.exec(fs.readFileSync(ROOT+'/sw.js','utf8'))[1]);
  await c.setOffline(true);await p.goto('about:blank');await p.goto(base).catch(()=>{});T('tras actualizarse, sin internet abre la app',await esApp(p));await c.close();}
 srv.close();
 // 2. Primer uso
 const nueva=async(cfg,hash,lang)=>{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127.0.0.1:8765'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await p.addInitScript(([k,cf,l])=>{if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);if(cf)localStorage.setItem(k,JSON.stringify({v:1,S:{},cfg:cf}));}},[K,cfg||null,lang||'']);
  await p.goto('http://127.0.0.1:8765/wrap-repo.html?tabs=on'+(hash||'#resumen'));await p.waitForSelector('#app');await p.waitForTimeout(700);return p;};
 const W=p=>p.waitForTimeout(300),nov=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).S['2026'][10],K);
 const gasto=async(p,m,c)=>{await p.click('#fab');await p.waitForSelector('#sheet');await p.fill('#sa',String(m));await p.fill('#sd',c);await p.click('#ssrc [data-src="liq:0"]');await W(p);};
 let p=await nueva();
 {const r=await p.evaluate(()=>[...document.querySelectorAll('.welcome button')].map(x=>{const q=x.getBoundingClientRect();return[x.dataset.act,q.top,q.bottom,x.classList.contains('p')];}));
  T('la bienvenida propone primero configurar y los botones no se tocan',r.length===3&&r[1][0]==='new'&&r[0][0]==='alta'&&r[0][3]&&!r[1][3]&&r[1][1]-r[0][2]>=6);}
 await gasto(p,18,'T142 taxi');
 T('no dice «No te alcanza»; explica que faltan los saldos',await p.locator('#sshort.ini').count()===1&&/Aún no pusiste tus saldos/.test(await p.innerText('#sshort'))&&!/No te alcanza/.test(await p.innerText('#sheet')));
 T('el botón es «Guardar» normal',(await p.innerText('#sheet [data-s="save"]')).trim()==='Guardar'&&!await p.evaluate(()=>document.querySelector('#sheet [data-s="save"]').classList.contains('warn'))&&await p.locator('#sheet [data-s="more"]').isVisible());
 await p.click('#sheet [data-s="save"]');await W(p);
 T('el aviso al guardar no habla de negativo',!/negativo/.test(await p.innerText('body').then(x=>(x.match(/Guardado en[^\n]*/)||[''])[0])));
 T('el Resumen pide los saldos',await p.locator('[data-sal] [data-act="saldos"]').isVisible()&&await p.locator('[data-sal] [data-act="alta"]').isVisible());
 await p.evaluate(()=>{location.hash='#noviembre';});await W(p);await p.click('#mtabs button:nth-child(1)');await W(p);
 T('el mes también, a la vista sin bajar, y no repite «está en negativo»',await p.evaluate(()=>{window.scrollTo(0,0);const r=document.querySelector('[data-sal] button').getBoundingClientRect();return r.height>=40&&r.bottom<innerHeight-90;})&&!/está en negativo/.test(await p.innerText('#app')));
 await p.click('#mtabs button:nth-child(2)');await W(p);T('en otra pestaña no estorba, pero el punto avisa',!await p.locator('[data-sal]').isVisible()&&await p.locator('#mtabs .mdot').first().isVisible());
 await p.evaluate(()=>{location.hash='#octubre';});await W(p);T('en otro mes no sale',await p.locator('[data-sal]').count()===0);
 // omitir la configuración otra vez no cambia nada
 await p.evaluate(()=>{location.hash='#ajustes';});await W(p);
 T('Ajustes tiene «Poner mis saldos de hoy» y «Configurar paso a paso»',await p.locator('#app [data-act="saldos"]').count()===1&&await p.locator('#app [data-act="alta"]').count()===1);
 await p.click('#app [data-act="alta"]');await p.waitForSelector('#ob-skip');await p.click('#ob-skip');await W(p);
 {const m=await nov(p);T('omitir deja el saldo y sigue pidiéndolo',m.liq[0].m===-18&&!(m.lb&&m.lb.x));}
 await p.evaluate(()=>{location.hash='#ajustes';});await W(p);await p.click('#app [data-act="saldos"]');await p.waitForSelector('[data-cq="0"]');
 T('la ventana pregunta cuánto tienes hoy',/¿Cuánto tienes hoy\?/.test(await p.innerText('#sheet')));
 await p.fill('[data-cq="0"]','200');await p.click('[data-s="apply"]');await W(p);
 {const m=await nov(p);T('queda el saldo escrito, con el gasto conservado',m.liq[0].m===200&&m.lb&&m.lb.x===1&&m.hor.some(r=>r.c==='T142 taxi'&&r._d===18));}
 await p.evaluate(()=>{location.hash='#resumen';});await W(p);T('ya no se pide',await p.locator('[data-sal]').count()===0);
 await gasto(p,900,'T142 caro');T('con saldos puestos, el aviso de siempre vuelve',/No te alcanza el saldo/.test(await p.innerText('#sshort'))&&(await p.innerText('#sheet [data-s="save"]')).trim()==='Guardar igual');
 T('sin errores',p.errs.length===0);await p.context().close();
 // «No permitir negativo» sigue mandando
 p=await nueva({onb:1,bloquearNeg:true});await gasto(p,18,'T142 x');T('con «no permitir negativo» se sigue bloqueando',await p.locator('#sheet [data-s="save"]').isDisabled()&&/No te alcanza/.test(await p.innerText('#sshort')));await p.context().close();
 // un ingreso depositado ya cuenta como saldo puesto
 p=await nueva();await p.click('#fab');await p.waitForSelector('#sheet');await p.click('#stype [data-g="ing"]');await p.fill('#sa','100');await p.fill('#sd','T142 sueldo');await p.click('#ssrc [data-src="liq:0"]');await p.click('#sheet [data-s="save"]');await W(p);
 await gasto(p,300,'T142 y');T('tras un ingreso, el aviso es el normal',/No te alcanza/.test(await p.innerText('#sshort')));await p.context().close();
 // varios gastos en una frase
 p=await nueva();await p.click('#fab');await p.waitForSelector('#sheet');await p.click('[data-mode="auto"]');await p.fill('#smsg','almuerzo 25 yape y taxi 12 yape');await W(p);
 T('varios gastos: tampoco dice «No te alcanza»',/Guardar 2 gastos/.test(await p.innerText('#sheet .sact'))&&!/No te alcanza/.test(await p.innerText('#sheet')));await p.context().close();
 // inglés
 p=await nueva(null,'','en');await gasto(p,18,'T142');{const a=await p.innerText('#sshort');await p.click('#sheet [data-s="save"]');await W(p);const c=await p.innerText('[data-sal]');T('en inglés todo está traducido',/entered your balances/.test(a)&&/How much do you have today/.test(c)&&/Enter my balances/.test(c)&&/Set up step by step/.test(c)&&!/saldo|cuenta/i.test(a+c));}await p.context().close();
 // 3. Métricas: en la dirección oficial, un navegador automatizado no envía nada
 {const html=fs.readFileSync(ROOT+'/index.html','utf8'),prueba=async(ua,wd)=>{const c=await b.newContext({userAgent:ua,bypassCSP:true,serviceWorkers:'block'});const p=await c.newPage();const posts=[];
   await p.route('**/*',r=>{const u=r.request().url();if(u.includes('/rest/v1/eventos')){posts.push(...JSON.parse(r.request().postData()||'[]'));return r.fulfill({status:201,body:''});}if(u==='https://zzorgh.github.io/mis-finanzas/')return r.fulfill({contentType:'text/html;charset=utf-8',body:html});
    if(u.includes('supabase.js'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:''});return r.abort();});
   await p.addInitScript(w=>{Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>w,configurable:true});},wd);
   await p.goto('https://zzorgh.github.io/mis-finanzas/');await p.waitForTimeout(500);await p.evaluate(()=>{const s=document.createElement('script');s.textContent="throw new Error('boom T142')";document.head.append(s);});await p.waitForTimeout(300);await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});await p.waitForTimeout(700);await c.close();return posts;};
  const CH='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
  const [per,rob,hl]=await Promise.all([prueba(CH,false),prueba(CH,true),prueba(CH.replace('Chrome/','HeadlessChrome/'),false)]);
  T('una persona sí se mide',per.some(x=>/boom T142/.test(x.dato)));T('un navegador automatizado no',rob.length===0);T('uno sin ventana tampoco',hl.length===0);
  T('«día activo» exige sesión cuando hay cuentas',/function trDay\(\)\{\s*try\{if\(!statsOn\(\)\|\|\(IS_SB&&!sbUser\)\)return;/.test(html));}
 console.log('Total '+(ok+bad)+' ok '+ok+' fallas '+bad);await b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
