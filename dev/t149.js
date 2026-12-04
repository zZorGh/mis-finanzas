// t149: «Te queda libre» = lo que tienes hoy en tus cuentas − lo que aún falta pagar ese mes (pagos recurrentes de «Por pagar» sin registrar
// y deuda de tarjetas; en el mes actual, lo del periodo si hay día de corte). Los movimientos sin cuenta no lo mueven. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const base=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000},{c:'Plin',m:45.21}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));S['2026'][10].lb={x:1};return S;};
const fila=(c,m,x)=>Object.assign({c,m,f:'18',k:'Deseo'},x);
const ligado=()=>{const S=base(),n=S['2026'][10];n.hor.push(fila('Taxi',9.7,{src:'liq:0',_d:9.7}),fila('Menú',20,{src:'liq:1'}));n.ing.push(fila('Sueldo',500,{src:'liq:0',_d:-500}));return S;};
const suelto=()=>{const S=ligado(),n=S['2026'][10];n.hor.push(fila('Efectivo de un amigo',30,{}));n.inv.push(fila('Bolsa',100,{}));n.ing.push(fila('Extra',200,{}));return S;};
const REC=[{s:'fij',sec:'fij',c:'Internet',m:120,f:28,k:'Necesidad',src:'liq:0'},{s:'fij',sec:'fij',c:'Luz',m:80,f:10,k:'Necesidad'}];
const conDeudas=()=>{const S=suelto(),n=S['2026'][10];n.fij.push(fila('Luz',80,{src:'liq:0',k:'Necesidad'}));n.copen={bbva:200};n.bbva.push(fila('Zapatillas',50,{f:'20'}));return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(S,h,x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900}});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg:Object.assign({onb:1,ahoV:3},x.cfg||{})}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+h);await p.waitForSelector('.hero,.cap-wrap');await p.waitForTimeout(400);return p;};
 const num=t=>parseFloat(String(t).replace(/[^\d.-]/g,'').replace(/^-?(?=-)/,''))*(/[-−]/.test(t)?-1:1);
 const par=async p=>({q:num(await p.locator('#hR').innerText()),d:num(await p.locator('#hL').innerText()),texto:await p.locator('#hR').innerText()});
 const leyenda=p=>p.evaluate(()=>[...document.querySelectorAll('#hleg span')].map(s=>s.textContent.trim()));
 for(const w of [390,1366]){
  let p=await abre(ligado(),'#noviembre',{w}),r=await par(p);
  T(w+' sin nada por pagar, Te queda libre = Tienes disponible',r.d===3045.21&&r.q===r.d,r);
  {const l=await leyenda(p),o=await p.evaluate(()=>[...document.querySelectorAll('#hbar span')].map(s=>parseFloat(s.style.width)));T(w+' la barra es todo «Te queda»',l.length===1&&l[0]==='Te queda 3,045.21'&&o.length===1&&o[0]>99,[l,o]);}
  T(w+' el título y el texto explican la fórmula',/Te queda libre/.test(await p.locator('.hbud-l').innerText())&&/Lo que tienes hoy menos lo que aún falta pagar en noviembre/.test(await p.locator('.hbud-h').innerText()));
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();
  p=await abre(suelto(),'#noviembre',{w});r=await par(p);
  T(w+' lo que no tiene cuenta (gasto, inversión, ingreso) no lo mueve',r.q===r.d,r);await p.context().close();
  // Por pagar y tarjetas, sin día de corte: toda la deuda
  p=await abre(conDeudas(),'#noviembre',{w,cfg:{rec:REC}});r=await par(p);
  T(w+' resta el recurrente sin registrar (Internet 120, no Luz) y la deuda de la tarjeta (200 + 50)',Math.round((r.d-120-250)*100)/100===r.q,r);
  {const l=await leyenda(p);T(w+' la leyenda dice qué falta pagar',l.join('|')==='Por pagar 120.00|Tarjetas 250.00|Te queda '+r.q.toLocaleString('en-US',{minimumFractionDigits:2}),l);}
  await p.context().close();}
 // Con día de corte, solo lo del periodo (la compra del 20 va al siguiente)
 let p=await abre(conDeudas(),'#noviembre',{cfg:{rec:REC,corteDia:{bbva:15}}});{const r=await par(p);T('con día de corte resta solo lo del periodo (200)',Math.round((r.d-120-200)*100)/100===r.q,r);}await p.context().close();
 // Lo que falta pagar supera lo que tienes: «Te faltan»
 p=await abre((()=>{const S=base();S['2026'][10].liq.forEach(r=>{r.m=0;});return S;})(),'#noviembre',{cfg:{rec:REC}});
 {const r=await par(p),l=await leyenda(p),neg=await p.locator('#hR').getAttribute('class');T('si no alcanza, sale en negativo y la leyenda dice cuánto falta',/-200.00/.test(r.texto)&&/neg/.test(neg||'')&&l.includes('Te faltan 200.00'),[r,l,neg]);}await p.context().close();
 // Un mes pasado no tiene nada por pagar: no se muestra
 p=await abre(conDeudas(),'#octubre',{cfg:{rec:REC}});T('en un mes pasado no aparece',await p.locator('.hbud').count()===0&&await p.locator('#hbar').count()===0);T('mes pasado sin errores',!p.errs.length,p.errs);await p.context().close();
 // Cuadrar: el número se mueve lo mismo que lo disponible
 p=await abre(ligado(),'#noviembre');{const a=await par(p);await p.click('[data-act="cuad"]');await p.waitForSelector('#sheet [data-cq="0"]');
  await p.fill('#sheet [data-cq="0"]','3100');await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(400);const d=await par(p);
  T('al cuadrar un saldo, Te queda se mueve igual (+100)',Math.round((d.d-a.d)*100)/100===100&&Math.round((d.q-a.q)*100)/100===100,[a,d]);}await p.context().close();
 // Registrar el recurrente pendiente: deja de restarse y baja la cuenta; Te queda no cambia
 p=await abre(conDeudas(),'#noviembre',{cfg:{rec:REC}});{const a=await par(p);await p.locator('[data-pay="0"]').first().click();await p.waitForTimeout(500);const d=await par(p);
  T('pagar lo que estaba por pagar baja lo disponible, no lo libre',Math.round((a.d-d.d)*100)/100===120&&Math.round((a.q-d.q)*100)/100===0,[a,d]);}await p.context().close();
 // Capturar muestra lo mismo
 p=await abre(ligado(),'#capturar');T('Capturar muestra «Te queda libre» con el mismo número',/Te queda libre/.test(await p.locator('.cap-liq').innerText())&&/3,045\.21/.test(await p.locator('.cap-liq').innerText()),await p.locator('.cap-liq').innerText());await p.context().close();
 // El 50/30/20 y los reportes siguen con el flujo del mes
 p=await abre(ligado(),'#noviembre');T('el monto de «Ingreso total» del mes no cambia',/500\.00/.test(await p.locator('#kI').innerText()));await p.context().close();
 // Inglés
 p=await abre(conDeudas(),'#noviembre',{lang:'en',cfg:{rec:REC}});{const h=await p.locator('.hbud-h').innerText(),l=(await leyenda(p)).join('|');
  T('inglés',/Left to spend/.test(await p.locator('.hbud-l').innerText())&&/What you have today minus what you still have to pay in November/.test(h)&&/Due 120\.00/.test(l)&&/Cards 250\.00/.test(l)&&/Left /.test(l),[h,l]);}await p.context().close();
 await b.close();console.log(`t149: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
