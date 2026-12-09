// t161: periodos de la tarjeta (8 dic. 2026, ADR-041). Con día de corte, la tarjeta muestra el periodo que cerró («del … al …») y
// el que está en curso, cada uno con sus compras; el total del periodo cuadra con lo que toca pagar (lo que no es compra sale en
// una línea: saldo de antes o pagos). Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const C=(c,m,f,x)=>Object.assign({c,m,f,k:'',src:'',card:'',cur:'',t:''},x);
const datos=o=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 const a=S['2026'];a[9].bbva=[C('Compra vieja',50,'15-oct'),C('Supermercado',220,'25-oct')];a[9].copen={bbva:0};
 a[10].bbva=[C('Zapatillas',300,'3-nov'),C(o.malo||'Gasolina',120,'18-nov'),C('Farmacia',65,'28-nov')];a[10].copen={bbva:270};a[10].lb={x:1};
 a[11].bbva=[C('Cena',120,'5-dic')];a[11].copen={bbva:755};a[11].lb={x:1};
 if(o.sinDia)a[10].bbva.unshift(C('Sin fecha anotada',10,''));
 if(o.pago)a[11].fij=[C('Pago tarjeta',o.pago,'2-dic',{k:'Pago tarjeta',card:'bbva'})];return S;};
(async()=>{const b=await chromium.launch();
 const abre=async o=>{o=o||{};const c=await b.newContext({viewport:{width:o.w||1280,height:900}});await c.clock.setFixedTime(new Date(o.fecha||'2026-12-08T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(o),cfg:{onb:1,ahoV:3,credito:{bbva:3000},corteDia:{bbva:20},pagoDia:{bbva:15}}}),K,o.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'#diciembre');await p.waitForSelector('#cp-bbva',{state:'attached'});await p.waitForTimeout(500);
  await p.evaluate(()=>document.querySelectorAll('details.ciclo').forEach(d=>d.open=true));return p;};
 const txt=async(p,n)=>p.evaluate(n=>{const e=document.querySelectorAll('#cp-bbva .fich')[n];return e?e.textContent.replace(/\s+/g,' '):'';},n);
 const todo=p=>p.evaluate(()=>document.getElementById('cp-bbva').textContent.replace(/\s+/g,' '));
 for(const w of [390,1280]){const p=await abre({w});const a=await txt(p,0),c=await txt(p,1);
  T(w+' ficha «Por pagar»: monto, fecha límite y cuenta regresiva',/Por pagar/.test(a)&&/en 7 días/.test(a)&&/S\/ 690\.00/.test(a)&&/Paga hasta el 15 de diciembre/.test(a),a);
  T(w+' su periodo va del 21 oct al corte del 20 nov',/21 oct.*Corte 20 nov/.test(a),a);
  T(w+' lista sus compras, la más nueva arriba, y no las de fuera',/Ver 3 compras.*18 nov.*Gasolina.*3 nov.*Zapatillas.*25 oct.*Supermercado/.test(a)&&!/Compra vieja|Farmacia|Cena/.test(a),a);
  T(w+' lo de antes sale aparte y el total cuadra',/Saldo de antes \(menos tus pagos\)S\/ 50\.00/.test(a)&&/Total del periodoS\/ 690\.00/.test(a),a);
  T(w+' ficha «En curso»: del 21 nov al 20 dic, se paga el 15 de enero',/En curso/.test(c)&&/corta en 12 días/.test(c)&&/Se paga el 15 de enero/.test(c)&&/21 nov.*Corte 20 dic/.test(c),c);
  T(w+' con sus compras y su total',/Ver 2 compras.*5 dic.*Cena.*28 nov.*Farmacia/.test(c)&&/Total del periodoS\/ 185\.00/.test(c),c);
  T(w+' ya no se repiten las frases de antes y los consumos del mes quedan plegados',!/A pagar este periodo|Desde el corte llevas/.test(await todo(p))&&await p.evaluate(()=>{const d=document.querySelector('[data-cid="bbva"] details.cmovs');return !!d&&!d.open&&/\(1\)/.test(d.querySelector('summary').textContent);}));
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 // El periodo dicho en palabras bajo los días, y «Pagar» dentro de la ficha
 {const p=await abre({w:390});const per=()=>p.evaluate(()=>document.getElementById('cper-bbva').textContent);
  T('dice el periodo y cuándo pagas',/del 21 de un mes al 20 del siguiente\. Pagas el 15 del mes que sigue al corte\./.test(await per()),await per());
  const vis=await p.evaluate(()=>[...document.querySelectorAll('[data-act="pagar"][data-card="bbva"]')].filter(b=>b.offsetParent).map(b=>({f:!!b.closest('.fi-pagar'),t:b.textContent})));
  T('un solo botón «Pagar», dentro de «Por pagar», con el monto',vis.length===1&&vis[0].f&&/Pagar S\/ 690\.00/.test(vis[0].t),vis);
  await p.click('[data-cid="bbva"] .fi-pay');await p.waitForSelector('#sheet');T('abre el pago con el monto del periodo',(await p.inputValue('#sa'))==='690.00');await p.keyboard.press('Escape');await p.waitForTimeout(300);
  await p.evaluate(()=>{const d=document.querySelector('[data-cid="bbva"] details.cardcfg');d.open=true;});
  await p.fill('[data-pagodia="bbva"]','25');await p.press('[data-pagodia="bbva"]','Tab');await p.waitForTimeout(400);
  T('al cambiar el día de pago la frase se actualiza',/Pagas el 25 de ese mismo mes, después del corte/.test(await per()),await per());await p.context().close();}
 {const p=await abre({pago:900});T('si no debes nada del periodo, queda el botón de abajo',await p.evaluate(()=>!document.querySelector('.fi-pay')&&!!document.querySelector('[data-cid="bbva"] .cardpay').offsetParent));await p.context().close();}
 // Sin día: al final de la lista
 {const p=await abre({sinDia:1});const a=await txt(p,0);T('lo que no tiene día va al final',/18 nov.*25 oct.*—Sin fecha anotada/.test(a),a);await p.context().close();}
 {const p=await abre({pago:150});const a=await txt(p,0);T('un pago baja lo del periodo y sale como «Pagos y abonos»',/Pagos y abonos(-|−)?\s?S\/ ?(-|−)?100\.00|Pagos y abonos.{0,6}100\.00/.test(a)&&/Total del periodoS\/ 540\.00/.test(a),a);await p.context().close();}
 // El día del corte todavía es parte del periodo que cierra ese día
 {const p=await abre({fecha:'2026-12-20T12:00:00-05:00'});const a=await txt(p,0);T('el día del corte el periodo es del 21 de noviembre al 20 de diciembre',/21 nov.*Corte 20 dic/.test(a)&&/Cena.*Farmacia/.test(a),a);await p.context().close();}
 {const p=await abre({malo:'<img src=x onerror="window.__x=1">'});const a=await txt(p,0);T('el concepto se muestra como texto, no como HTML',/<img/.test(a)&&!(await p.evaluate(()=>window.__x)),a);await p.context().close();}
 {const p=await abre({lang:'en'});const a=await txt(p,0),c=await txt(p,1);T('inglés',/in 7 days/.test(a)&&/Pay by Dec 15/.test(a)&&/See 3 purchases/.test(a)&&/Period total/.test(a)&&/Earlier balance/.test(a)&&/Cut-off Nov 20/.test(a)&&/Current/.test(c)&&/closes in 12 days/.test(c)&&/Due on Jan 15/.test(c)&&!/ de (noviembre|octubre|diciembre|enero)|compras|Corte/.test(a+c),[a,c]);T('inglés: la frase del periodo y el botón',await p.evaluate(()=>/Your period runs from day 21[\s\S]*month after the cut-off/.test(document.getElementById('cper-bbva').textContent)&&/Pay S\/ 690\.00/.test(document.querySelector('.fi-pay').textContent)));T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t161: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
