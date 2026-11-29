// t145: correcciones de la revisión de diseño (pago sin «Concepto», mayor gasto sin ahorro, Capturar, alta, flecha de la tarjeta, cascada del año, textos). Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8'),demo=JSON.parse(fs.readFileSync(__dirname+'/demo.json','utf8'));
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const datos=o=>{o=o||{};const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:500},{c:'Plin',m:50}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 const m=S['2026'][10];
 S['2026'][9].hor.push({c:'Taxi',m:20,f:'4-oct',k:'Deseo'});
 m.ing.push({c:'Sueldo',m:o.ing||1000,f:'1-nov'});m.fij.push({c:'Alquiler',m:600,f:'2-nov',k:'Necesidad'},{c:'Pago BBVA',m:40,f:'9-nov',k:'Pago tarjeta',card:'bbva',src:'liq:1',_d:40});
 m.hor.push({c:'Taxi',m:30,f:'10-nov',k:'Deseo',src:'liq:0',_d:30});
 m.aho.push({c:'Fondo',m:o.aho||700,f:'11-nov'});m.inv.push({c:'Bonos',m:80,f:'12-nov'});
 m.hor.push({c:'Curso web con un nombre larguísimo que no cabe en una sola línea del celular',m:10,cur:'$',f:'14-nov',k:'Deseo',src:'liq:0',_d:35});
 if(o.ret)m.aho.push({c:'Fondo',m:-50,f:'15-nov'});
 m.bbva.push({c:'Compra',m:90,f:'3-nov'});m.copen={bbva:100};return S;};
(async()=>{const b=await chromium.launch();
 const abre=async x=>{x=x||{};const mob=(x.w||1366)<700,c=await b.newContext({viewport:{width:x.w||1366,height:x.h||768},hasTouch:mob,isMobile:mob});
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await c.addInitScript(([d,k,l])=>{if(localStorage.getItem(k))return;localStorage.setItem(k,d);localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);},[JSON.stringify({v:1,S:x.S||datos(),cfg:Object.assign({},demo.cfg,{onb:1,ahoV:3,rec:[],tcAuto:false,monedas:['$','€'],catGrupo:{}})}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+(x.tabs?'?tabs=on':'')+(x.hash||'#noviembre'));await p.waitForSelector('#app');await p.waitForTimeout(500);return p;};
 const W=p=>p.waitForTimeout(350),mes=p=>p.evaluate(k=>{const m=JSON.parse(localStorage.getItem(k)).S['2026'][10];return m;},K);
 const lim=p=>mes(p).then(m=>[m.hor,m.liq].map(a=>a.map(r=>[r.c,r.m,r.f||'',r.src||'',r._d||0,r.cur||''])));/* sin los ids, que se ponen al guardar */
 // 1. Pago de tarjeta
 for(const w of [390,1366]){const p=await abre({w});
  await p.evaluate(()=>document.querySelector('[data-act="pagar"]').click());await W(p);
  T(w+' el pago no pide concepto',!(await p.locator('#sd').isVisible()));
  await p.locator('#sheet [data-s=close]').first().click();await W(p);
  await p.evaluate(()=>{[...document.querySelectorAll('[data-edit^="fij"],[data-edit="fij"]')].find(x=>x.dataset.i==='1').click();});await W(p);
  T(w+' tampoco al editarlo',!(await p.locator('#sd').isVisible()));
  await p.locator('#sheet [data-s=save]:visible').first().click();await W(p);
  T(w+' y conserva su nombre',(await mes(p)).fij.some(r=>r.c==='Pago BBVA'&&r.card==='bbva'&&r.m===40));
  await p.evaluate(()=>location.hash='#noviembre');await p.evaluate(()=>(document.querySelector('[data-act="new"]')||document.querySelector('#fab')).click());await W(p);
  T(w+' un gasto sí pide concepto',await p.locator('#sd').isVisible());
  for(const g of ['tarjeta','gasto']){await p.locator('#stype [data-g="'+g+'"]').first().click();await W(p);
   if(g==='tarjeta'){await p.locator('#sheet [data-t=compra]:visible').first().click();await W(p);T(w+' compra con tarjeta: pide concepto',await p.locator('#sd').isVisible());const pg=p.locator('#sheet [data-t=pago]:visible');await pg.first().click();await W(p);T(w+' al cambiar a pago se oculta',!(await p.locator('#sd').isVisible()));}
   else T(w+' al volver a gasto reaparece',await p.locator('#sd').isVisible());}
  const l=await p.evaluate(()=>[...document.querySelectorAll('#sheet .sact .b')].filter(x=>x.offsetWidth).map(x=>{const r=document.createRange();r.selectNodeContents(x);return [x.innerText,r.getClientRects().length,x.scrollWidth-x.clientWidth];}));
  T(w+' los botones de abajo caben en una línea',l.length===2&&l.every(x=>x[1]===1&&x[2]<=0),l);
  T(w+' ni se salen de la ventana',await p.evaluate(()=>[...document.querySelectorAll('#sheet .sact')].every(x=>x.scrollWidth<=x.clientWidth)));
  // Guardar pagos nuevos: en la pantalla rápida y por pasos
  const pagos=async()=>(await mes(p)).fij.filter(r=>r.card==='bbva'&&r.c==='Pago BBVA').length;
  await p.locator('#stype [data-g="tarjeta"]').first().click();await W(p);await p.locator('#sheet [data-t=pago]:visible').first().click();await W(p);await p.locator('#sbank [data-b=bbva]').click();await W(p);await p.fill('#sa','12');await p.locator('#ssrc [data-src="liq:0"]').click();await W(p);await p.locator('#sheet [data-s=save]:visible').first().click();await W(p);
  T(w+' pago nuevo en la pantalla rápida',await pagos()===2,(await mes(p)).fij);
  await p.evaluate(()=>(document.querySelector('[data-act="new"]')||document.querySelector('#fab')).click());await W(p);await p.locator('[data-mode=manual]:visible').first().click();await W(p);
  for(const s of ['#stype [data-g=tarjeta]','#ssub [data-t=pago]','#sbank [data-b=bbva]','#ssrc [data-src="liq:0"]']){await p.locator(s).click();await W(p);}
  T(w+' por pasos, el último paso pide monto y no concepto',await p.locator('#sa').isVisible()&&!(await p.locator('#sd').isVisible())&&!(await p.locator('#sdlbl').isVisible()));
  await p.fill('#sa','13');await p.locator('#sheet [data-s=save]:visible').first().click();await W(p);T(w+' pago nuevo por pasos',await pagos()===3,(await mes(p)).fij);
  T(w+' sin errores',!p.errs.length,p.errs);await p.context().close();}
 // 2 y 7 y 8. Resumen del año
 let p=await abre({hash:'#resumen'});let t=await p.evaluate(()=>document.getElementById('app').innerText);
 T('el mayor gasto es el alquiler, no el ahorro',/Tu mayor gasto\s+Alquiler/.test(t),t.match(/Tu mayor gasto.{0,60}/));
 T('el grupo de ahorro se sigue viendo',/Ahorro e inversión/.test(t));
 T('mes en minúscula dentro de la frase',/frente a octubre\./.test(t)&&/mejor mes de ahorro fue noviembre/.test(t),t.match(/frente a.{0,20}/));
 T('dice cuánto faltó (salió 1,504 y entró 1,000)',/Faltó S\/ 504\.00: salió más/.test(t),t.match(/Faltó.{0,60}/));
 await p.evaluate(()=>document.getElementById('r6').scrollIntoView());await W(p);
 const g=()=>p.evaluate(()=>{const c=Chart.getChart('r6');return{l:c.data.labels,d:c.data.datasets[0].data,min:c.scales.y.min,tk:c.scales.y.ticks.map(x=>x.label),a:document.getElementById('r6').getAttribute('aria-label')};});
 let r=await g();T('la cascada separa lo que faltó y no baja de cero',r.l[1]==='Faltó'&&!r.l.includes('Queda')&&r.min===0&&r.d.every(x=>x[0]>=-0.01),r);
 T('termina en cero',Math.abs(r.d[r.d.length-1][0])<0.02,r.d);T('la descripción lleva los montos',/Ingreso 1,000\.00; Faltó 504\.00/.test(r.a),r.a);
 await p.context().close();
 p=await abre({hash:'#resumen',S:datos({ing:90000})});await p.evaluate(()=>document.getElementById('r6').scrollIntoView());await W(p);r=await g();
 T('si alcanza, muestra lo que queda',r.l[r.l.length-1]==='Queda'&&!r.l.includes('Faltó'),r.l);T('el eje usa k',r.tk.every(x=>x===0||x==='0'||/k$/.test(x)),r.tk);
 t=await p.evaluate(()=>document.getElementById('app').innerText);T('sin falta no dice «Faltó»',!/Faltó S/.test(t));await p.context().close();
 p=await abre({hash:'#resumen',S:datos({aho:-300})});await p.evaluate(()=>document.getElementById('r6').scrollIntoView());await W(p);r=await g();
 T('lo sacado del ahorro sale aparte',r.l[1]==='Del ahorro'&&r.d.every(x=>x[0]>=-0.01),r);await p.context().close();
 // 3. Capturar
 for(const w of [360,1366]){p=await abre({hash:'#capturar',w});
  let f=await p.evaluate(()=>[...document.querySelectorAll('.cap-r')].map(x=>({t:x.innerText.replace(/\s+/g,' '),b:Math.round(x.querySelector('b').getBoundingClientRect().right)})));
  T(w+' los últimos, con fecha y tipo',f.length===5&&/14 nov · Cotidiano/.test(f[0].t)&&/Pago de tarjeta/.test(f[4].t),f);
  T(w+' moneda y signo',/−\$ 10\.00/.test(f[0].t)&&/−S\/ 80\.00/.test(f[1].t)&&/−S\/ 700\.00/.test(f[2].t),f);
  T(w+' montos en la misma columna',new Set(f.map(x=>x.b)).size===1,f);
  T(w+' un solo título y sin desborde',await p.evaluate(()=>document.querySelectorAll('h1').length===1&&document.documentElement.scrollWidth<=innerWidth));
  const antes=JSON.stringify(await lim(p));
  await p.locator('[data-capdel]').first().click();await W(p);T(w+' borrar quita la fila',(await mes(p)).hor.length===1);
  await p.locator('#toast [data-undo]').click();await W(p);T(w+' y se puede deshacer, también el saldo',JSON.stringify(await lim(p))===antes,[antes,await lim(p)]);
  await p.locator('[data-capedit]').first().click();await W(p);T(w+' editar abre el suyo',/^Curso/.test(await p.inputValue('#sd')));
  T(w+' sin errores (2)',!p.errs.length,p.errs);await p.context().close();}
 p=await abre({hash:'#capturar',S:datos({ret:1})});T('un retiro suma a lo disponible',/Retiro de ahorro.*\+S\/ 50\.00/.test((await p.locator('.cap-r').first().innerText()).replace(/\s+/g,' ')));await p.context().close();
 // 4. Alta
 p=await abre({hash:'#resumen',S:{}});const al=p.locator('[data-act="alta"]');if(await al.count()){await al.first().click();await W(p);}t=await p.evaluate(()=>document.body.innerText);
 T('el alta manda a Ajustes',/cuando quieras en Ajustes/.test(t)&&!/en Personalizar/.test(t));await p.context().close();
 // 6. Flecha
 p=await abre({w:390,tabs:1});await p.evaluate(()=>document.querySelector('#mtabs [data-mtab=tar]').click());await W(p);
 r=await p.evaluate(()=>{const d=document.querySelector('.cardcfg'),s=d.querySelector('summary'),g=()=>getComputedStyle(s,'::before');d.open=false;const a=[g().content,g().transform];d.open=true;return[a,g().transform,s.offsetHeight];});
 T('la tarjeta muestra su flecha y gira al abrir',/▸/.test(r[0][0])&&r[2]>=44,r);await p.context().close();
 // Inglés
 p=await abre({hash:'#resumen',lang:'en'});await p.waitForTimeout(500);t=await p.evaluate(()=>document.getElementById('app').innerText);
 T('inglés',/Short by S\/ 504/.test(t)&&/compared to October/.test(t)&&/savings month was November/.test(t)&&!/Faltó|Dónde más/.test(t),[t.match(/Short by.{0,60}/),t.match(/compared to.{0,20}/)]);
 await p.evaluate(()=>document.getElementById('r6').scrollIntoView());await W(p);r=await g();T('etiquetas en inglés',r.l.includes('Short')&&!r.l.includes('Faltó'),r.l);await p.context().close();
 p=await abre({hash:'#capturar',lang:'en'});await W(p);t=await p.evaluate(()=>document.querySelector('.cap-recent').innerText);T('Capturar en inglés',/Card payment/.test(t)&&!/Pago de tarjeta|Cotidiano|Inversión/.test(t),t);await p.context().close();
 await b.close();console.log(`t145: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
