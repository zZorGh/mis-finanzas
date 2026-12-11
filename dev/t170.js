// t170: unión por id (ADR-048): dos equipos que cambian cosas distintas se unen solos; si tocan lo mismo, sigue «Resolver». Datos inventados.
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
 let SB=false;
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
  if(SB)await c.addInitScript(()=>{const s0=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/-base$/.test(k))return;return s0.call(this,k,v);};});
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

 const abrir=async p=>{await p.click('#confbar button');await p.waitForSelector('#sheet.conf');await av(p,500);};
 const copias=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-descartado')||'[]'),K);
 const horNube=()=>(nube.row?nube.row.registro:[]).filter(f=>f[0]===2026&&f[1]===11&&f[3]==='Gastos cotidianos'&&f[4]).map(f=>f[4]+'='+f[5]).sort().join(',');
 const horLocal=async p=>(await datos(p)).S['2026'][10].hor.filter(r=>r.c).map(r=>r.c+'='+r.m).sort().join(',');
 const filas=async p=>(await datos(p)).S['2026'][10].hor.map((r,i)=>[i,r.c,r.m]).filter(x=>x[1]&&!/^X-/.test(x[1]));
 const edita=async(p,i,monto)=>{await p.evaluate(i=>document.querySelector('[data-edit="hor"][data-i="'+i+'"]').click(),i);await p.waitForSelector('#sheet');await av(p,500);await p.fill('#sa',String(monto));await guarda(p);};
 const borra=async(p,i)=>{await p.evaluate(i=>document.querySelector('[data-edit="hor"][data-i="'+i+'"]').click(),i);await p.waitForSelector('#sheet');await av(p,500);await p.click('#sheet [data-s="del-mov"]');await av(p,1500,4000);};
 const fuera=async(p,fn)=>{p.f.off=true;await fn();p.f.off=false;await p.evaluate(()=>window.dispatchEvent(new Event('online')));await av(p,60000,4000);await av(p,8000);await asienta(p);await espera(p);};
 const choque=async(o)=>{const A=await nuevo();const B=await otro(o);B.f.off=true;await gasto(B,20,'X-cel');await gasto(A,10,'X-pc');B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);await av(B,8000);await asienta(B);await espera(B);await espera(B);return [A,B];};
 const espera=async p=>{for(let i=0;i<4&&await p.locator('#confbar').count();i++){await av(p,21000,3000);}await asienta(p);};
 const sinConf=async p=>await p.locator('#confbar').count()===0;

 // 1. Cada uno anotó un gasto distinto: se unen solos, el saldo descuenta los dos y la cuenta queda igual en los dos equipos
 [A,B]=await choque();
 T('1 sin aviso de conflicto',await sinConf(B));
 T('1 los dos gastos en el equipo que unió',await gastos(B)==='X-cel,X-pc');
 T('1 y en la cuenta',enNube()==='X-cel,X-pc');
 T('1 el saldo descuenta los dos (430 - 20 - 10)',await yape(B)===400);
 T('1 guardado',guardado(await chip(B)));
 v=await copias(B);T('1 quedó copia de lo de antes de unir',v.length===1&&v[0].lado==='unir'&&/X-cel/.test(JSON.stringify(v[0].S['2026'][10].hor))&&!/X-pc/.test(JSON.stringify(v[0].S['2026'][10].hor)));
 await vuelve(A);await av(A,4000);T('1 el otro equipo recibe lo mismo (convergen)',await gastos(A)==='X-cel,X-pc'&&await yape(A)===400);
 await limpia();

 // 2. Cada uno editó una fila distinta (y uno sumó un gasto): todo se junta
 A=await nuevo();B=await otro();await av(B,4000);
 {const f=await filas(A);T('2 hay filas para editar',f.length>=2);const i=f[0][0],j=f[1][0];
  B.f.off=true;await edita(B,i,91);await gasto(B,7,'X-cel');await edita(A,j,92);B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);await av(B,8000);await asienta(B);await espera(B);
  const m=await horLocal(B);
  T('2 sin conflicto',await sinConf(B));
  T('2 las dos ediciones y el gasto',m.includes(f[0][1]+'=91')&&m.includes(f[1][1]+'=92')&&m.includes('X-cel=7'));
  T('2 la cuenta lo tiene igual',horNube()===m);}
 await limpia();

 // 3. Los dos editaron la MISMA fila distinto: sigue «Resolver»
 A=await nuevo();B=await otro();await av(B,4000);
 {const f=await filas(A);const i=f[0][0];await fuera(B,async()=>{await edita(B,i,91);});
}
 A=await nuevo();B=await otro();await av(B,4000);
 {const f=await filas(A);const i=f[0][0];B.f.off=true;await edita(B,i,91);await edita(A,i,92);B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);await av(B,8000);await asienta(B);await espera(B);
  T('3 la misma fila editada distinto: sigue el conflicto',await B.locator('#confbar').count()===1);
  T('3 la cuenta no se tocó',horNube().includes(f[0][1]+'=92'));
  T('3 sin copias de unión',!(await copias(B)).some(x=>x.lado==='unir'));}
 await limpia();

 // 4. Uno borró una fila y el otro la editó: sigue «Resolver»
 A=await nuevo();B=await otro();await av(B,4000);
 {const f=await filas(A);const i=f[0][0];B.f.off=true;await edita(B,i,91);await borra(A,i);B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);await av(B,8000);await asienta(B);await espera(B);
  T('4 borrada aquí/editada allá: conflicto',await B.locator('#confbar').count()===1);}
 await limpia();

 // 5. Uno borró una fila y el otro anotó un gasto: se une (la fila borrada no vuelve)
 A=await nuevo();B=await otro();await av(B,4000);
 {const f=await filas(A);const i=f[0][0];B.f.off=true;await gasto(B,7,'X-cel');await borra(A,i);B.f.off=false;await B.evaluate(()=>window.dispatchEvent(new Event('online')));await av(B,60000,4000);await av(B,8000);await asienta(B);await espera(B);
  const m=await horLocal(B);
  T('5 sin conflicto',await sinConf(B));
  T('5 el gasto está y la fila borrada no volvió',m.includes('X-cel=7')&&!m.includes(f[0][1]+'='));
  T('5 la cuenta igual',horNube()===m);}
 await limpia();

 // 6. Sin base (equipo que nunca bajó la cuenta con esta versión): como antes, sale «Resolver»
 SB=true;[A,B]=await choque();SB=false;
 T('6 sin base no se une solo',await B.locator('#confbar').count()===1&&enNube()==='X-pc');
 await abrir(B);T('6 la ventana de siempre',/Solo en este equipo \(1\)/.test((await B.locator('#sheet').innerText()).replace(/\s+/g,' ')));
 await limpia();

 console.log('Total '+(ok+bad)+' ok '+ok+' fallas '+bad);await b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
