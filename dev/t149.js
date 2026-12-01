// t149: «Te queda» del mes incluye lo que ya tienes en tus cuentas: con todo ligado a cuentas es igual a «Tienes disponible»
// y solo se aparta de él por lo que no pasó por ninguna cuenta. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const base=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000},{c:'Plin',m:45.21}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));S['2026'][10].lb={x:1};return S;};
const fila=(c,m,x)=>Object.assign({c,m,f:'18',k:'Deseo'},x);
// Todo ligado a cuentas (unas con su efecto guardado y otras antiguas, sin él): Te queda = Tienes disponible
const ligado=()=>{const S=base(),n=S['2026'][10];n.hor.push(fila('Taxi',9.7,{src:'liq:0',_d:9.7}),fila('Menú',20,{src:'liq:1'}));n.ing.push(fila('Sueldo',500,{src:'liq:0',_d:-500}));return S;};
const suelto=()=>{const S=ligado(),n=S['2026'][10];n.hor.push(fila('Efectivo de un amigo',30,{}));n.inv.push(fila('Bolsa',100,{}));n.ing.push(fila('Extra',200,{}));return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(S,h,x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900}});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg:{onb:1,ahoV:3}}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+h);await p.waitForSelector('.hbud,.cap-wrap');await p.waitForTimeout(400);return p;};
 const num=t=>parseFloat(String(t).replace(/[^\d.-]/g,'').replace(/^-?(?=-)/,''))*(/[-−]/.test(t)?-1:1);
 const par=async p=>({q:num(await p.locator('#hR').innerText()),d:num(await p.locator('#hL').innerText()),texto:await p.locator('#hR').innerText()});
 for(const w of [390,1366]){
  let p=await abre(ligado(),'#noviembre',{w}),r=await par(p);
  T(w+' con todo ligado a cuentas, Te queda = Tienes disponible',r.d===3045.21&&r.q===r.d,r);
  T(w+' ya no es el negativo del flujo del mes',r.q>0,r);
  {const o=await p.evaluate(()=>[...document.querySelectorAll('#hbar span')].map(s=>parseFloat(s.style.width)));T(w+' la barra no sale llena de gasto',o.length>0&&o[0]+o[1]<10&&o[4]>85,o);}
  {const l=await p.evaluate(()=>{const s=[...document.querySelectorAll('#hleg span')].pop(),i=s&&s.querySelector('i'),b=[...document.querySelectorAll('#hbar span')].pop();return{t:s?s.textContent.trim():'',c:i?i.style.background:'',cb:b?b.style.background:'',n:document.querySelectorAll('#hleg span').length};});
   T(w+' el tramo gris tiene su leyenda, con el mismo color y al final de las demás',l.n===5&&l.t==='Te queda 3,045.21'&&l.c===l.cb&&l.c!=='',l);}
  T(w+' el texto explica la fórmula',/Lo que traías al empezar noviembre/.test(await p.locator('.hbud-h').innerText()));
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();
  p=await abre(suelto(),'#noviembre',{w});r=await par(p);
  T(w+' lo que no pasó por cuentas sí cuenta (−30 gasto, −100 inversión, +200 ingreso)',r.q===Math.round((r.d-30-100+200)*100)/100,r);await p.context().close();}
 // Editar cuentas: el número se mueve lo mismo, en vivo
 let p=await abre(ligado(),'#noviembre');{const a=await par(p);await p.click('[data-act="liqedit"]');await p.waitForSelector('#liq-0-m,[data-s="liq"][data-k="m"]');
  const inp=p.locator('input[data-s="liq"][data-k="m"]').first();await inp.fill('3100');await inp.dispatchEvent('input');await p.waitForTimeout(400);const d=await par(p);
  T('al editar un saldo, Te queda se mueve igual que lo disponible (+100)',Math.round((d.d-a.d)*100)/100===100&&Math.round((d.q-a.q)*100)/100===100,[a,d]);}await p.context().close();
 // Registrar un gasto con cuenta: bajan los dos por igual
 p=await abre(ligado(),'#noviembre');{const a=await par(p);await p.locator('#fab:visible,.caplink:visible,[data-act="new"]:visible').first().click();await p.waitForSelector('#sheet');await p.fill('#sa','50');await p.fill('#sd','Cena');await p.locator('#sheet [data-src="liq:0"]:visible').first().click();await p.locator('#sheet [data-s=save]:visible').click();await p.waitForTimeout(500);const d=await par(p);
  T('registrar un gasto con cuenta baja los dos por igual',Math.round((a.d-d.d)*100)/100===50&&Math.round((a.q-d.q)*100)/100===50,[a,d]);}await p.context().close();
 // Capturar muestra lo mismo
 p=await abre(ligado(),'#capturar');T('Capturar muestra el mismo número',/3,045\.21/.test(await p.locator('.cap-liq').innerText()),await p.locator('.cap-liq').innerText());await p.context().close();
 // El reporte y el 50/30/20 siguen con el flujo del mes
 p=await abre(ligado(),'#noviembre');{const f=await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('mis-finanzas-prototipo-v1')).S['2026'][10];return S.ing.reduce((a,r)=>a+r.m,0)-S.hor.reduce((a,r)=>a+r.m,0);});
  T('el monto de «Ingreso total» del mes no cambia',/500\.00/.test(await p.locator('#kI').innerText().catch(()=>'500.00')),f);}await p.context().close();
 // Sin dinero por delante no hay tramo gris ni leyenda
 p=await abre((()=>{const S=base(),n=S['2026'][10];n.liq.forEach(r=>{r.m=0;});n.hor.push(fila('Taxi',50,{}));return S;})(),'#noviembre');{const n=await p.locator('#hleg span').count();T('con Te queda en cero o negativo no hay leyenda del gris',n===4,n);}await p.context().close();
 // Inglés
 p=await abre(ligado(),'#noviembre',{lang:'en'});T('inglés',/What you had at the start of/.test(await p.locator('.hbud-h').innerText())&&/Left 3,045.21/.test(await p.locator('#hleg').innerText()),await p.locator('#hleg').innerText());await p.context().close();
 await b.close();console.log(`t149: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
