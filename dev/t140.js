// t140: dos dispositivos contra la misma «nube» (vive en Node). Quien no tiene nada pendiente trae lo nuevo solo; la
// escritura es condicional (nadie pisa a nadie) y un guardado propio sin respuesta no cuenta como conflicto. Datos inventados.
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
 const disp=async(nom,{fecha='2026-11-22T12:00:00',local=null,fx=false}={})=>{
  const c=await b.newContext({viewport:{width:1366,height:800}});await c.clock.install({time:new Date(fecha+'-05:00')});
  const f={off:false,perdida:false,pausa:null,sinLectura:false,lenta:null,tarde:false,colgado:null};
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127.0.0.1:8765'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});
   if(fx&&u.includes('open.er-api'))return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:J({result:'success',rates:{PEN:3.71,EUR:0.9}})});return r.abort();});
  const escribe=async(s)=>{nube.row=Object.assign({},nube.row,JSON.parse(s));nube.log.push(nom);if(f.perdida){f.perdida=false;return true;}return false;};
  await c.exposeFunction('__cg',async cols=>(f.lenta&&/registro/.test(cols)&&await f.lenta,J(f.off||f.sinLectura?sinRed:{data:nube.row,error:null})));
  await c.exposeFunction('__cs',async s=>{if(f.off)return J(sinRed);return J((await escribe(s))?sinRed:{error:null});});
  await c.exposeFunction('__cu',async(s,v)=>{if(f.off)return J(sinRed);
   if(f.tarde){f.tarde=false;f.colgado=s;return new Promise(()=>{});}if(f.colgado){const x=f.colgado;f.colgado=null;await escribe(x);}if(f.pausa)await f.pausa;if(!nube.row||(nube.row.stamp||'')!==v)return J({data:[],error:null});return J((await escribe(s))?sinRed:{data:[{stamp:nube.row.stamp}],error:null});});
  await c.addInitScript(stub);
  /* Estas pruebas miran el choque con la ventana «Resolver»: sin la base de la unión (ADR-048) no hay unión automática (la unión se prueba en t170) */
  await c.addInitScript(()=>{const s0=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/-base$/.test(k))return;return s0.call(this,k,v);};});
  await c.addInitScript(([d,k])=>{if(sessionStorage.getItem('__s'))return;sessionStorage.setItem('__s','1');if(d)localStorage.setItem(k,d);localStorage.setItem(k+'-instalar','1');},[local,K]);
  const p=await c.newPage();p.f=f;p.errs=[];abiertas.push(p);p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',x=>x.accept());
  await p.goto('http://127.0.0.1:8765/wrap-repo.html#noviembre');await p.waitForSelector('#app .card');await av(p,2000,4000);return p;};
 const nuevo=async(cfgx,fecha)=>{nube.row=null;nube.log=[];const p=await disp('PC',{fecha,local:J({v:1,S:demo.S,cfg:Object.assign({},demo.cfg,{onb:1,ahoV:3,rec:[],tcAuto:false},cfgx||{})})});await av(p,4000);return p;};
 const otro=(o)=>disp('Celular',Object.assign({fecha:'2026-11-22T12:00:07'},o||{}));
 const chip=async p=>(await p.locator('#syn').innerText()).trim();
 const datos=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),K);
 const gastos=async(p,mi)=>(await datos(p)).S['2026'][mi===undefined?10:mi].hor.map(r=>r.c).filter(c=>/^X-/.test(c)).sort().join(',');
 const yape=async p=>(await datos(p)).S['2026'][10].liq[0].m;
 const abreReg=async(p,monto,c)=>{await p.click('.caplink');await p.waitForSelector('#sheet');await av(p,400);await p.fill('#sa',String(monto));await p.fill('#sd',c);await p.click('#ssrc [data-src="liq:0"]');};
 const guarda=async p=>{await p.click('#sheet .sact button.p');await av(p,1500,4000);};
 const gasto=async(p,monto,c)=>{await abreReg(p,monto,c);await guarda(p);};
 const vuelve=async p=>{await av(p,4000);await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await av(p,2000);};
 const guardado=c=>/Guardado/.test(c);
 /* Con la máquina cargada, un reintento puede tardar: se espera a que termine (un «Conflicto» no se espera, falla igual) */
 const asienta=async p=>{for(let i=0;i<20&&/Reintentar|Guardando|Cargando/.test(await chip(p));i++)await av(p,8000);};
 const limpia=async()=>{for(const p of abiertas.splice(0)){if(p.errs.length)console.log(p.errs);T('sin errores',!p.errs.length);await p.context().close();}};
 let A,B,v;

 // 1. El otro equipo quedó abierto sin nada pendiente: trae lo nuevo al volver, y su gasto no pisa nada
 A=await nuevo();B=await otro();await gasto(A,10,'X-pc');await vuelve(B);
 T('1 al volver trae lo de la PC',await gastos(B)==='X-pc'&&await yape(B)===420);
 await gasto(B,20,'X-cel');T('1 y su gasto se suma, sin conflicto',guardado(await chip(B))&&enNube()==='X-cel,X-pc');
 await gasto(A,5,'X-pc2');T('1 la PC también, al registrar',guardado(await chip(A))&&enNube()==='X-cel,X-pc,X-pc2'&&await yape(A)===395);await limpia();

 // 2. Sin volver a primer plano: abrir el registro ya trae lo nuevo, y se adopta al guardar
 A=await nuevo();B=await otro();await gasto(A,10,'X-pc');await av(B,4000);await gasto(B,20,'X-cel');
 T('2 registrar en un equipo atrasado no choca',guardado(await chip(B))&&enNube()==='X-cel,X-pc'&&await yape(B)===400);await limpia();

 // 3. Registro abierto mientras el otro guarda y se vuelve a la app: se adopta al guardar
 A=await nuevo();B=await otro();await av(B,4000);await abreReg(B,20,'X-cel');await av(B,4000);await gasto(A,10,'X-pc');await vuelve(B);
 T('3 lo escrito en el registro se conserva',await B.inputValue('#sd')==='X-cel');await guarda(B);T('3 y se guarda junto a lo del otro',guardado(await chip(B))&&enNube()==='X-cel,X-pc'&&await yape(B)===400);await limpia();

 // 4. Respuesta perdida en un solo equipo: reconoce su propio guardado
 A=await nuevo();A.f.perdida=true;await gasto(A,10,'X-pc');await av(A,60000,4000);await asienta(A);T('4 no se vuelve conflicto',guardado(await chip(A))&&enNube()==='X-pc');
 await gasto(A,5,'X-pc2');await asienta(A);T('4 y sigue guardando',guardado(await chip(A))&&enNube()==='X-pc,X-pc2');await limpia();
 A=await nuevo();A.f.perdida=true;await abreReg(A,10,'X-pc');await A.click('#sheet .sact button.p');await av(A,3000);await A.reload();await A.waitForSelector('#app .card');await av(A,2000,4000,4000);await asienta(A);
 T('4 tampoco si se cerró antes del reintento',guardado(await chip(A))&&enNube()==='X-pc'&&await gastos(A)==='X-pc');await limpia();

 // 4b. El guardado se da por perdido y llega justo cuando se está reintentando: tampoco es un conflicto
 A=await nuevo();A.f.tarde=true;await gasto(A,10,'X-pc');for(let i=0;i<6;i++)await av(A,8000);await av(A,4000,4000);await asienta(A);
 T('4b sigue sin conflicto y la nube queda al día',guardado(await chip(A))&&enNube()==='X-pc');
 await gasto(A,5,'X-pc2');await asienta(A);T('4b y sigue guardando',guardado(await chip(A))&&enNube()==='X-pc,X-pc2');await limpia();
 // 4c. Datos por encima de lo que admite la base (1 MB): la app lo explica y no sube nada
 A=await nuevo();await gasto(A,10,'X-pc');{const antes=nube.row.stamp;
  await A.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k));d.S['2026'][10].nota='x'.repeat(950000);localStorage.setItem(k,JSON.stringify(d));const s=JSON.parse(localStorage.getItem(k+'-sync'));s.dirty=true;s.autoOnly=false;localStorage.setItem(k+'-sync',JSON.stringify(s));},K);
  await A.reload();await A.waitForSelector('#app .card');await av(A,2000,4000);await gasto(A,5,'X-grande');
  T('4c avisa que son demasiado grandes y no sube',nube.row.stamp===antes&&/demasiado grandes/.test(await A.evaluate(()=>document.getElementById('syn').title)));}await limpia();
 // 5. Los dos guardan a la vez: el segundo en escribir no pisa y lo dice
 A=await nuevo();B=await otro();let suelta;A.f.pausa=new Promise(r=>suelta=r);await gasto(A,10,'X-pc');await gasto(B,20,'X-cel');suelta();A.f.pausa=null;await av(A,2000,4000);
 T('5 la PC muestra «Conflicto», no «Guardado»',await chip(A)==='Conflicto');T('5 la nube conserva lo del celular y la PC lo suyo',enNube()==='X-cel'&&await gastos(A)==='X-pc');await limpia();

 // 6. Falla la consulta de la versión: no se escribe a ciegas
 A=await nuevo();B=await otro();await av(B,4000);await gasto(A,10,'X-pc');B.f.sinLectura=true;await gasto(B,20,'X-cel');T('6 no pisa lo del otro',enNube()==='X-pc'&&await gastos(B)==='X-cel');await limpia();

 // 7. Conflicto de verdad (anotado sin internet): se conserva y se avisa, también si la app guarda algo sola después
 A=await nuevo();B=await otro();B.f.off=true;await gasto(B,20,'X-cel');await gasto(A,10,'X-pc');B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);
 T('7 conflicto y lo anotado sigue aquí',await chip(B)==='Conflicto'&&await gastos(B)==='X-cel'&&enNube()==='X-pc');
 await vuelve(B);T('7 volver a la app no lo reemplaza',await gastos(B)==='X-cel');await limpia();
 A=await nuevo(null,'2026-11-30T23:50:00');B=await otro({fecha:'2026-11-30T23:50:07'});B.f.off=true;await gasto(B,20,'X-cel');await gasto(A,10,'X-pc');
 for(let i=0;i<14;i++)await av(B,60000);B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);
 T('7 al pasar de mes sin internet no se descarta lo anotado',await chip(B)==='Conflicto'&&await gastos(B)==='X-cel');await limpia();

 // 7b. La nube tarda en contestar y mientras tanto la persona anota (en el registro o escribiendo un saldo): lo suyo no se reemplaza
 for(const como of ['registro','saldo escrito']){
  A=await nuevo();B=await otro();await av(B,4000);await gasto(A,10,'X-pc');let llega;B.f.lenta=new Promise(r=>llega=r);await av(B,4000);await B.evaluate(()=>window.dispatchEvent(new Event('focus')));await av(B,500);
  if(como==='registro')await gasto(B,20,'X-cel');else{await B.click('#app [data-act="cuad"]');await av(B,500);await B.fill('#sheet [data-cq="1"]','999');await B.click('#sheet [data-s="apply"]');await av(B,5000);}
  llega();B.f.lenta=null;await av(B,2000,4000);
  const suyo=como==='registro'?await gastos(B)==='X-cel':(await datos(B)).S['2026'][10].liq[1].m===999;
  T('7b '+como+': lo anotado sigue, sale «Conflicto» y la nube no se toca',suyo&&await chip(B)==='Conflicto'&&enNube()==='X-pc');await limpia();}
 // 8. Solo abrir (otro día, tipo de cambio automático, o el día 1) no deja al otro en conflicto
 for(const [n,fecha,fx] of [['día siguiente','2026-11-23T09:00:00',true],['día 1','2026-12-01T09:00:00',false]]){
  A=await nuevo({tcAuto:fx});await gasto(A,10,'X-pc');B=await otro({fecha,fx});await av(B,4000,4000);await av(A,4000);await gasto(A,5,'X-pc2');
  T('8 '+n+': la PC registra sin conflicto',guardado(await chip(A))&&enNube()==='X-pc,X-pc2'&&await yape(A)===415);await limpia();}
 // 9. Los dos abiertos en el cambio de mes sin tocar nada: ninguno queda en conflicto
 for(const fx of [false,true]){
  nube.row=null;A=await disp('PC',{fecha:'2026-11-30T23:55:00',fx,local:J({v:1,S:demo.S,cfg:Object.assign({},demo.cfg,{onb:1,ahoV:3,rec:[],tcAuto:fx})})});await av(A,4000);B=await disp('Celular',{fecha:'2026-11-30T23:55:07',fx});await av(B,4000);
  for(let i=0;i<7;i++){await av(A,60000);await av(B,60000);}await av(A,5000,5000);await av(B,5000,5000);
  T('9 medianoche (cambio automático '+fx+'): sin conflicto',guardado(await chip(A))&&guardado(await chip(B)));await limpia();}
 console.log('Total '+(ok+bad)+' ok '+ok+' fallas '+bad);await b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
