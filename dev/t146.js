// t146: Resumen de quien recién empieza (primeros pasos en vez de gráficos vacíos). Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8');
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
(async()=>{const b=await chromium.launch();
 const abre=async x=>{x=x||{};const w=x.w||390,mob=w<700,c=await b.newContext({viewport:{width:w,height:x.h||844},hasTouch:mob,isMobile:mob});
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);if(d)localStorage.setItem(k,d);},[x.d?JSON.stringify(x.d):'',K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on#resumen');await p.waitForSelector('#app .card');await p.waitForTimeout(500);return p;};
 const W=p=>p.waitForTimeout(350),g=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),K),txt=p=>p.evaluate(()=>document.getElementById('app').innerText);
 for(const w of [360,390,768,1366]){const p=await abre({w});
  const r=await p.evaluate(()=>({h1:document.querySelectorAll('#app h1').length,v:document.querySelectorAll('#app canvas,#app .empty,#app .mcard').length,alto:document.documentElement.scrollHeight,de:document.documentElement.scrollWidth-innerWidth,bs:[...document.querySelectorAll('.ini button')].map(x=>x.offsetHeight),pri:[...document.querySelectorAll('.ini .b.p')].map(x=>x.dataset.act),y:document.querySelector('.ini .b.p').getBoundingClientRect().bottom,ed:!!document.getElementById('ed')}));
  T(w+' sin gráficos ni meses vacíos y un solo título',r.v===0&&r.h1===1,r);
  T(w+' corto y sin desborde',r.alto<(w<500?2000:1500)&&r.de<=0,r);
  T(w+' un solo botón principal (configurar), a la vista y de 44 px',r.pri.join()==='alta'&&r.y<700&&r.bs.every(x=>x>=44),r);
  T(w+' no ofrece «Personalizar»',!r.ed);T(w+' sin errores',!p.errs.length,p.errs);await p.context().close();}
 // Recorrido completo
 let p=await abre();T('0 de 3',/0 de 3 listos/.test(await txt(p))&&/Bienvenido/.test(await txt(p)));
 await p.click('[data-act="altafijo"]');await p.waitForSelector('#onbox');
 T('el gasto fijo abre directo su paso',/gasto fijo cada mes/.test(await p.innerText('#onbox'))&&!/Paso \d/.test(await p.innerText('#onbox')));
 await p.click('#ob-go');T('vacío no guarda y lo explica',/concepto/i.test(await p.innerText('#ob-err')));
 await p.click('#ob-skip');await W(p);T('cancelar no cambia nada',!((await g(p)).cfg||{rec:[]}).rec?.length&&await p.locator('#onbox').count()===0);
 await p.click('[data-act="altafijo"]');await p.fill('#ob-fc','Alquiler');await p.fill('#ob-fm','350');await p.click('#ob-more');await p.fill('#ob-fc','Internet');await p.fill('#ob-fm','90');await p.click('#ob-go');await W(p);
 {const o=await g(p);T('guarda los gastos fijos y nada más',o.cfg.rec.length===2&&!(o.cfg.bancos&&o.cfg.bancos.bbva==='Tarjeta 1')&&!(o.S['2026'][10].lb||{}).x,o.cfg);}
 T('1 de 3 y el paso marcado',/1 de 3 listos/.test(await txt(p))&&await p.locator('.ini-p li.ok').count()===1);
 await p.click('[data-act="alta"]');await p.waitForSelector('#onbox');await p.click('#ob-go');await p.fill('#ob-s0','500');await p.click('#ob-go');await p.click('#ob-skip');await W(p);
 {const t=await txt(p);T('con saldos: 2 de 3 y lo disponible',/2 de 3 listos/.test(t)&&/Tienes disponible\s+S\/ 500\.00/.test(t)&&/Vas bien/.test(t),t.slice(0,300));}
 T('ahora lo principal es registrar',await p.locator('.ini .b.p').getAttribute('data-act')==='new');
 T('los gastos fijos siguen',(await g(p)).cfg.rec.length===2);
 await p.locator('.ini .b.p').click();await p.waitForSelector('#sheet');await p.fill('#sa','18');await p.fill('#sd','Taxi');await p.click('#ssrc [data-src="liq:0"]');await W(p);await p.click('#sheet [data-s=save]');await W(p);
 T('con el primer movimiento llega el Resumen completo',await p.locator('.ini').count()===0&&await p.locator('#app canvas').count()>5&&await p.locator('#ed').count()===1);
 await p.locator('#toast [data-undo]').click();await W(p);T('al deshacerlo vuelven los primeros pasos',await p.locator('.ini').count()===1);
 await p.selectOption('#yr','2025');await W(p);T('también con otro año elegido',await p.locator('.ini').count()===1);
 await p.click('[data-ini="imp"]');await W(p);T('importar lleva a su botón en Ajustes',/#ajustes/.test(p.url())&&await p.evaluate(()=>document.activeElement.id==='imp-open'));
 T('sin errores',!p.errs.length,p.errs);await p.context().close();
 // Solo una compra con tarjeta: el paso queda hecho y lo explica
 p=await abre();await p.locator('.ini [data-act="new"]').click();await p.waitForSelector('#sheet');await p.click('#stype [data-g=tarjeta]');await W(p);await p.locator('#sheet [data-t=compra]:visible').click();await W(p);await p.click('#sbank [data-b=bbva]');await p.fill('#sa','40');await p.fill('#sd','Zapatillas');await p.locator('#sheet [data-s=save]:visible').click();await W(p);
 {const t=await txt(p);T('una compra con tarjeta cuenta como primer movimiento',/1 de 3 listos/.test(t)&&/Tu compra con tarjeta está en su mes/.test(t),t.slice(0,300));}await p.context().close();
 // Personalizar encendido y el Resumen se queda vacío: sin barra que atrape
 p=await abre();await p.evaluate(()=>{location.hash='#noviembre';});await W(p);await p.click('#ed');await W(p);await p.evaluate(()=>{location.hash='#resumen';});await W(p);T('la barra de personalizar no sale en los primeros pasos',await p.locator('#app .ini').count()===1&&(await p.evaluate(()=>document.querySelector('#app').firstElementChild.className))==='ini');await p.evaluate(()=>{location.hash='#noviembre';});await W(p);T('y en el mes se puede cerrar',await p.locator('#ed[aria-pressed=true]').count()===1);await p.context().close();
 // Con sesión en un equipo nuevo: mientras llegan los datos no dice «0 de 3»
 {const lee=(f,n)=>fs.readFileSync(__dirname+'/'+f,'utf8').match(new RegExp('const '+n+'=`([\\s\\S]*?)`;\\n'))[1],base=lee('t135.js','stub'),stub=base.slice(0,base.indexOf('const tabla'))+lee('t140.js','tabla')+'\n '+base.slice(base.indexOf('window.supabase'));
  let row=null,espera=null;const J=JSON.stringify;
  const con=async d=>{const c=await b.newContext({viewport:{width:390,height:844}});await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
   await c.exposeFunction('__cg',async()=>{if(espera)await espera;return J({data:row,error:null});});await c.exposeFunction('__cs',async s=>{row=Object.assign({},row,JSON.parse(s));return J({error:null});});await c.exposeFunction('__cu',async s=>{row=Object.assign({},row,JSON.parse(s));return J({data:[{stamp:row.stamp}],error:null});});
   await c.addInitScript(stub);await c.addInitScript(([d,k])=>{if(localStorage.getItem(k+'-instalar'))return;if(d)localStorage.setItem(k,d);localStorage.setItem(k+'-instalar','1');},[d,K]);const s=await c.newPage();s.errs=[];s.on('pageerror',e=>s.errs.push(e.message));await s.goto(U+'#resumen');await s.waitForSelector('#app .card',{state:'attached'});return s;};
  const demo=JSON.parse(fs.readFileSync(__dirname+'/demo.json','utf8'));let s=await con(J({v:1,S:demo.S,cfg:Object.assign({},demo.cfg,{onb:1,ahoV:3})}));
  await s.waitForFunction(()=>/Guardado/.test((document.getElementById('syn')||{}).textContent||''),null,{timeout:20000});T('la cuenta recibió los datos',!!row);await s.context().close();
  let suelta;espera=new Promise(r=>{suelta=r;});s=await con('');await s.waitForTimeout(1200);
  T('mientras carga: lo dice y no muestra los pasos',await s.locator('.ini-c').isVisible()&&!(await s.locator('.ini-p').isVisible()));
  suelta();await s.waitForSelector('#board',{timeout:20000});T('al llegar los datos, el Resumen completo',await s.locator('.ini').count()===0&&!s.errs.length,s.errs);await s.context().close();}
 // Con datos solo en otro año no es alguien nuevo
 {const m=()=>({liq:[{c:'Yape',m:5}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}),S={'2025':Array.from({length:12},m),'2026':Array.from({length:12},m)};S['2025'][3].ing.push({c:'Sueldo',m:100,f:'1-abr'});
  p=await abre({d:{v:1,S,cfg:{onb:1,ahoV:3}}});T('con datos en 2025 se ve el Resumen de siempre',await p.locator('.ini').count()===0&&await p.locator('#board').count()===1);await p.context().close();}
 p=await abre();await p.evaluate(()=>document.querySelector('#lang,[data-lang-toggle]').click());await p.waitForTimeout(700);T('el botón de idioma también cambia el título',/Welcome/.test(await p.innerText('.ini h1'))&&/MiSoles/.test(await p.getAttribute('.ini h1','aria-label')));await p.click('.ini [data-act=alta]');await p.click('#ob-go');await p.fill('#ob-s0','500');await p.click('#ob-go');await p.click('#ob-skip');await W(p);{const t=await txt(p);T('inglés con saldos',/1 of 3 done/.test(t)&&!/Vas bien|Listo|Registra|Tienes/.test(t),t);}await p.context().close();
 p=await abre({lang:'en'});{const t=await txt(p);T('inglés',/Welcome to Mi\s*S\s*2\s*oles/.test(t)&&/0 of 3 done/.test(t)&&!/Agrega|Registra|listos|Lo que|Importar|Necesidades|Configurar|Cuánto/.test(t),t);}await p.context().close();
 await b.close();console.log(`t146: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
