// t141 (sin unión automática: ver t170): conflicto real entre dos equipos: aviso visible, comparación, elegir un lado y copia de lo descartado. Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8');
const demo=JSON.parse(fs.readFileSync(__dirname+'/demo.json','utf8'));const K='mis-finanzas-prototipo-v1';
let ok=0,bad=0;const T=(n,c)=>{c?ok++:(bad++,console.log('FALLA',n));};
// La sesión falsa de t135, con la tabla «estado» hablando con Node
const base=fs.readFileSync(__dirname+'/t135.js','utf8').match(/const stub=`([\s\S]*?)`;\n/)[1];
const tabla=`const tabla=t=>{const es=t==='estado';let cols='';const q={select(c){cols=c||'';return q;},eq(){return q;},order(){return q;},limit(){return q;},abortSignal(){return q;},
 maybeSingle(){return es?window.__cg(cols).then(JSON.parse):Promise.resolve({data:null,error:null});},
 upsert(o){const r=es?window.__cs(JSON.stringify(o)).then(JSON.parse):Promise.resolve({error:null});r.abortSignal=()=>r;r.select=()=>r;return r;},
 update(o){let v='';const u={eq(k,x){if(k==='stamp')v=x;return u;},is(){return u;},select(){return u;},abortSignal(){return u;},then(f,g){return window.__cu(JSON.stringify(o),v||'').then(JSON.parse).then(f,g);}};return u;},
 insert(){const r=Promise.resolve({error:null});r.abortSignal=()=>r;return r;},delete(){return q;},then(f){return Promise.resolve({data:[],error:null}).then(f);}};return q;};`;
const stub=base.slice(0,base.indexOf('const tabla'))+tabla+'\n '+base.slice(base.indexOf('window.supabase'));
const nube={row:null,log:[]};
const J=o=>JSON.stringify(o),sinRed={data:null,error:{message:'Failed to fetch'}};
const enNube=()=>nube.row?nube.row.registro.map(f=>f.find(v=>typeof v==='string'&&/^X-/.test(v))).filter(Boolean).sort().join(','):'';
(async()=>{
 const b=await chromium.launch();const abiertas=[];
 const av=async(p,...ms)=>{for(const x of ms){await p.clock.runFor(x);await p.waitForTimeout(350);}};
 const disp=async(nom,{fecha='2026-11-22T12:00:00',local=null,fx=false,ancho=1366,lang=''}={})=>{
  const c=await b.newContext({viewport:{width:ancho,height:800},isMobile:ancho<500,hasTouch:ancho<500});await c.clock.install({time:new Date(fecha+'-05:00')});
  const f={off:false,perdida:false,pausa:null,sinLectura:false,lenta:null};
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127.0.0.1:8765'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});
   if(fx&&u.includes('open.er-api'))return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:J({result:'success',rates:{PEN:3.71,EUR:0.9}})});return r.abort();});
  const escribe=async(s)=>{nube.row=Object.assign({},nube.row,JSON.parse(s));nube.log.push(nom);if(f.perdida){f.perdida=false;return true;}return false;};
  await c.exposeFunction('__cg',async cols=>(f.lenta&&/registro/.test(cols)&&await f.lenta,J(f.off||f.sinLectura?sinRed:{data:nube.row,error:null})));
  await c.exposeFunction('__cs',async s=>{if(f.off)return J(sinRed);return J((await escribe(s))?sinRed:{error:null});});
  await c.exposeFunction('__cu',async(s,v)=>{if(f.off)return J(sinRed);if(f.pausa)await f.pausa;if(!nube.row||(nube.row.stamp||'')!==v)return J({data:[],error:null});return J((await escribe(s))?sinRed:{data:[{stamp:nube.row.stamp}],error:null});});
  await c.addInitScript(stub);
  /* Estas pruebas miran la ventana «Resolver»: sin la base de la unión (ADR-048) no hay unión automática y el choque sale como siempre */
  await c.addInitScript(()=>{const s0=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/-base$/.test(k))return;return s0.call(this,k,v);};});
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('__s'))return;sessionStorage.setItem('__s','1');if(d)localStorage.setItem(k,d);if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k+'-instalar','1');},[local,K,lang]);
  const p=await c.newPage();p.f=f;p.errs=[];abiertas.push(p);p.on('pageerror',e=>p.errs.push(e.message));p.dlg=[];p.on('dialog',x=>{p.dlg.push(x.message());x.accept();});
  await p.goto('http://127.0.0.1:8765/wrap-repo.html#noviembre');await p.waitForSelector('#app .card');await av(p,2000,4000);return p;};
 const nuevo=async(cfgx,fecha)=>{nube.row=null;nube.log=[];const p=await disp('PC',{fecha,local:J({v:1,S:demo.S,cfg:Object.assign({},demo.cfg,{onb:1,ahoV:3,rec:[],tcAuto:false},cfgx||{})})});await av(p,4000);return p;};
 const otro=(o)=>disp('Celular',Object.assign({fecha:'2026-11-22T12:00:07'},o||{}));
 const chip=async p=>(await p.locator('#syn').innerText()).trim();
 const datos=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),K);
 const gastos=async(p,mi)=>(await datos(p)).S['2026'][mi===undefined?10:mi].hor.map(r=>r.c).filter(c=>/^X-/.test(c)).sort().join(',');
 const yape=async p=>(await datos(p)).S['2026'][10].liq[0].m;
 const abreReg=async(p,monto,c)=>{if(p.viewportSize().width<500)await p.click('#fab');else await p.click('.caplink');await p.waitForSelector('#sheet');if(await p.locator('#sheet[data-mode="ask"]:not([data-quick])').count())await p.click('#sheet [data-s="manual"]');await av(p,400);await p.fill('#sa',String(monto));await p.fill('#sd',c);await p.click('#ssrc [data-src="liq:0"]');};
 const guarda=async p=>{await p.click('#sheet .sact button.p');await av(p,1500,4000);};
 const gasto=async(p,monto,c)=>{await abreReg(p,monto,c);await guarda(p);};
 const vuelve=async p=>{await av(p,4000);await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await av(p,2000);};
 const guardado=c=>/Guardado/.test(c);
 const asienta=async p=>{for(let i=0;i<20&&/Reintentar|Guardando|Cargando/.test(await chip(p));i++)await av(p,8000);};
 const limpia=async()=>{for(const p of abiertas.splice(0)){if(p.errs.length)console.log(p.errs);T('sin errores',!p.errs.length);await p.context().close();}};
 let A,B,v;


 // Conflicto de verdad: el celular anotó sin internet y la PC guardó mientras tanto
 const choque=async(o)=>{const A=await nuevo();const B=await otro(o);B.f.off=true;await gasto(B,20,'X-cel');await gasto(A,10,'X-pc');B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);await av(B,8000);await asienta(B);return [A,B];};
 const abrir=async p=>{await p.click('#confbar button');await p.waitForSelector('#sheet.conf');await av(p,500);};
 const texto=async p=>(await p.locator('#sheet').innerText()).replace(/\s+/g,' ');
 const elige=async(p,l)=>{await p.click('#sheet [data-cf="'+l+'"]');await av(p,1500,4000,4000);await asienta(p);};
 const copias=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-descartado')||'[]'),K);
 const deCopia=x=>x.S['2026'][10].hor.map(r=>r.c).filter(c=>/^X-/.test(c)).join(',');
 const ajustes=async p=>{await p.evaluate(()=>{location.hash='#ajustes';});await av(p,800);};

 // 1. En el celular: aviso visible, la comparación muestra cada lado y «Decidir después» no toca nada
 [A,B]=await choque({ancho:390});
 const caja=await B.locator('#confbar').boundingBox(),nav=await B.locator('#bnav').boundingBox();
 T('1 aviso visible sobre la barra de abajo',!!caja&&caja.y+caja.height<=nav.y+1&&caja.x>=0&&caja.x+caja.width<=390);
 T('1 sin desborde',await B.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0);
 await abrir(B);let t=await texto(B);
 T('1 lista lo de cada lado',/Solo en este equipo \(1\).*X-cel.*S\/ 20\.00.*Solo en tu cuenta \(1\).*X-pc.*S\/ 10\.00/.test(t));
 T('1 y los saldos de hoy',/Saldos de hoy \(1\) Yape: en este equipo S\/ 410\.00 · en tu cuenta S\/ 420\.00/.test(t));
 T('1 el foco no cae en una opción que descarta',await B.evaluate(()=>!document.activeElement.dataset.cf));
 await B.keyboard.press('Escape');await av(B,500);T('1 Escape no cambia nada',!await B.locator('#sheet').count()&&await chip(B)!=='Guardado'&&await gastos(B)==='X-cel'&&enNube()==='X-pc'&&!(await copias(B)).length&&await B.locator('#confbar').count()===1);
 // Los botones de Ajustes pasan por la misma pantalla
 await ajustes(B);await B.click('#gs-load');await av(B,800);T('1 «Recargar mis datos» abre la comparación',await B.locator('#sheet.conf').count()===1);await B.keyboard.press('Escape');await av(B,300);
 await B.click('#gs-push');await av(B,800);T('1 «Guardar todo ahora» también',await B.locator('#sheet.conf').count()===1&&enNube()==='X-pc');await B.keyboard.press('Escape');await av(B,300);await limpia();

 // 2. Quedarme con lo de la cuenta: lo de aquí queda como copia y se puede recuperar
 [A,B]=await choque();await abrir(B);await elige(B,'cuenta');
 T('2 queda lo de la cuenta',await gastos(B)==='X-pc'&&await yape(B)===420&&enNube()==='X-pc'&&guardado(await chip(B)));
 T('2 se va el aviso',await B.locator('#confbar').count()===0);
 v=await copias(B);T('2 la copia guarda lo de aquí',v.length===1&&v[0].lado==='equipo'&&deCopia(v[0])==='X-cel');
 await ajustes(B);T('2 la copia aparece en Ajustes',/Lo que había en este equipo/.test(await B.innerText('.dcop')));
 const w=B.waitForEvent('download');await B.click('[data-dcopia="des"]');T('2 se puede descargar',/descartada.*\.json$/.test((await w).suggestedFilename()));
 await B.click('[data-dcopia="rec"]');await av(B,1500,4000,4000);await asienta(B);
 T('2 recuperar la devuelve, con su saldo, y se sube',await gastos(B)==='X-cel'&&await yape(B)===410&&enNube()==='X-cel'&&guardado(await chip(B)));
 v=await copias(B);T('2 y lo que había quedó como copia',v.length===1&&v[0].lado==='antes'&&deCopia(v[0])==='X-pc');await limpia();

 // 3. Quedarme con lo de este equipo: lo de la cuenta queda como copia
 [A,B]=await choque();await abrir(B);await elige(B,'equipo');
 T('3 la cuenta queda con lo de aquí',enNube()==='X-cel'&&await gastos(B)==='X-cel'&&guardado(await chip(B))&&await B.locator('#confbar').count()===0);
 v=await copias(B);T('3 la copia guarda lo de la cuenta',v.length===1&&v[0].lado==='cuenta'&&deCopia(v[0])==='X-pc');await limpia();

 // 4. La cuenta cambia con la ventana abierta: no se pisa, se vuelve a mostrar
 for(const lado of ['equipo','cuenta']){
  [A,B]=await choque();await abrir(B);await vuelve(A);await gasto(A,5,'X-pc2');await elige(B,lado);
  T('4 '+lado+': no pisa lo nuevo de la cuenta',enNube()==='X-pc,X-pc2'&&await gastos(B)==='X-cel');
  T('4 '+lado+': vuelve a mostrar las diferencias',/cambió mientras mirabas/.test(await texto(B))&&/X-pc2/.test(await texto(B)));await limpia();}

 // 5. Sin internet al abrirla: no hay botones a ciegas
 [A,B]=await choque();B.f.off=true;await abrir(B);T('5 avisa y no ofrece elegir',/No pude leer tu cuenta/.test(await texto(B))&&await B.locator('#sheet [data-cf="equipo"], #sheet [data-cf="cuenta"]').count()===0);
 B.f.off=false;await B.click('#sheet [data-cf="otra"]');await av(B,1500);T('5 reintentar funciona',await B.locator('#sheet [data-cf="equipo"]').count()===1);await limpia();

 // 6. Sin espacio para la copia: no se descarta nada
 [A,B]=await choque();await B.evaluate(()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/-descartado/.test(k))throw new DOMException('lleno','QuotaExceededError');return s.call(this,k,v);};});
 await abrir(B);await elige(B,'cuenta');T('6 no descarta si no puede guardar la copia',await gastos(B)==='X-cel'&&enNube()==='X-pc'&&/no se descartó nada/.test(await texto(B)));await limpia();

 // 7. HTML en un concepto de la cuenta no se ejecuta
 [A,B]=await choque();{const f=nube.row.registro.find(f=>f.includes('X-pc'));f[f.indexOf('X-pc')]='X-<img src=x onerror=window.__x=1>';}await abrir(B);
 T('7 se muestra como texto',await B.evaluate(()=>!window.__x&&!document.querySelector('#sheet img'))&&/<img/.test(await texto(B)));await limpia();

 // 8. En inglés
 [A,B]=await choque({lang:'en'});T('8 aviso en inglés',/Changes in two places.*Resolve/s.test(await B.innerText('#confbar')));await abrir(B);t=await texto(B);
 T('8 ventana en inglés',/Only on this device \(1\)/.test(t)&&/Only in your account \(1\)/.test(t)&&/Keep what is on this device/.test(t)&&/Today’s balances \(1\)/.test(t)&&!/Quedarme|Solo en|equipo/.test(t));await limpia();
 // 9. Las fechas que bajan de la cuenta llegan limpias, y editar sin cambiar nada no mueve el movimiento de día
 A=await nuevo();B=await otro();await av(B,4000);{const d=await datos(B);const f=d.S['2026'][10].hor.map(r=>r.f).filter(Boolean);
  T('9 sin marcas en las fechas',f.length>0&&f.every(x=>/^\d{1,2}-[a-z]{3}$/i.test(x)));
  const antes=f.slice().sort().join();const i=d.S['2026'][10].hor.findIndex(r=>r.c);await B.evaluate(i=>document.querySelector('[data-edit="hor"][data-i="'+i+'"]').click(),i);await B.waitForSelector('#sheet');await av(B,500);await guarda(B);
  T('9 editar conserva el día',(await datos(B)).S['2026'][10].hor.map(r=>r.f).filter(Boolean).sort().join()===antes);}await limpia();
 // 10. Un equipo con datos anotados aquí (sin haberlos bajado nunca) no ve diferencias falsas con la cuenta
 A=await nuevo();B=await otro();await av(B,4000);A.f.off=true;await gasto(A,10,'X-pc');await vuelve(B);await gasto(B,20,'X-cel');A.f.off=false;await A.evaluate(()=>window.dispatchEvent(new Event('online')));await av(A,60000,4000);await av(A,8000);await asienta(A);
 await abrir(A);t=await texto(A);T('10 solo aparece lo que de verdad cambió',/Solo en este equipo \(1\)/.test(t)&&/Solo en tu cuenta \(1\)/.test(t)&&!/Distintos/.test(t)&&!/'\d/.test(t));await limpia();
 // 11. «Recargar mis datos» con algo sin subir (aún sin conflicto detectado) también deja copia
 A=await nuevo();B=await otro();await av(B,4000);B.f.off=true;await gasto(B,20,'X-cel');await ajustes(B);B.f.off=false;await B.click('#gs-load');await av(B,1500,4000,4000);await asienta(B);
 v=await copias(B);T('11 lo reemplazado queda como copia',v.length===1&&deCopia(v[0])==='X-cel'&&await gastos(B)==='');await limpia();
 // 12. En celular, con el aviso puesto, «Deshacer» se puede tocar
 [A,B]=await choque({ancho:390});await abreReg(B,3,'X-otro');await B.click('#sheet .sact button.p');await av(B,600);
 T('12 el aviso no tapa «Deshacer»',await B.evaluate(()=>{const u=document.querySelector('#toast [data-undo]');if(!u)return false;const r=u.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e===u||u.contains(e);}));await limpia();
 console.log('Total '+(ok+bad)+' ok '+ok+' fallas '+bad);await b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
