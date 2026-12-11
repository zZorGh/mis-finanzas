// t169: tarjeta con dos monedas (11 dic. 2026, ADR-046). Cada moneda lleva su deuda aparte: un pago en dólares solo baja lo que se debe en dólares y
// lo que sobra queda «a favor»; «Por pagar» muestra soles y dólares y hay un botón de pago por moneda. La deuda «de un número» no cambia. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const C=(c,m,f,cur)=>({c,m,f,k:'',src:'',card:'',cur:cur||'',t:''});
const base=()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]});
/* corte 20 (hoy 9 dic): el periodo cerrado va del 21 oct al 20 nov. Saldo anterior S/ 300 y $ 100; en diciembre una compra de S/ 50 (periodo en curso). */
const datos=(pagoUsd)=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},base);
 const n=S['2026'][10];n.bbva=[C('Super',200,'5-nov'),C('Software',100,'8-nov','$')];
 const d=S['2026'][11];d.copen={bbva:300,oh:500};d.copenX={bbva:{'$':100}};d.bbva=[C('Cena',50,'2-dic')];d.oh=[C('Postre',40,'3-dic')];
 if(pagoUsd){const r=C('Pago BBVA',pagoUsd,'3-dic','$');r.card='bbva';r.src='liq:0';d.fij=[r];}
 return S;};
const cfg={onb:1,ahoV:3,corteDia:{bbva:20,oh:28},pagoDia:{bbva:15,oh:25},credito:{bbva:5000,oh:3000},tc:{'$':3.5}};
(async()=>{const b=await chromium.launch();
 for(const [lang,pago] of [['',150],['en',0]]){
  const c=await b.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});await c.clock.setFixedTime(new Date('2026-12-09T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(pago),cfg}),K,lang]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  const abre=async()=>{await p.goto(U+'?tabs=on#diciembre');await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);await p.click('[data-mtab="tar"]');await p.waitForTimeout(300);};
  const txt=s=>p.evaluate(x=>{const e=[...document.querySelectorAll(x)].find(n=>n.getClientRects().length);return e?e.textContent.replace(/\s+/g,' ').trim():null;},s);
  const todos=s=>p.evaluate(x=>[...document.querySelectorAll(x)].filter(n=>n.getClientRects().length).map(n=>n.textContent.replace(/\s+/g,' ').trim()),s);
  await abre();
  const pg='[data-cid="bbva"] .fich.fi-pagar';
  if(pago){
   /* Con un pago de $ 150 sobre $ 100: sobran $ 50 a favor, no bajan los soles */
   T('pago de más: Por pagar en soles = S/ 300.00 (no se compensa con los dólares)',(await txt(pg+' .fi-m'))==='S/ 300.00',await txt(pg+' .fi-m'));
   T('pago de más: no hay otra moneda por pagar ni botón en dólares',(await txt(pg+' .fi-x'))===null&&!(await todos(pg+' .fi-pay')).some(t=>/\$/.test(t)),await todos(pg+' .fi-pay'));
   T('pago de más: el botón paga los soles',JSON.stringify(await todos(pg+' .fi-pay'))==='["Pagar S/ 300.00"]',await todos(pg+' .fi-pay'));
   T('pago de más: dice «a favor» $ 50.00',/\$ 50\.00/.test(await txt('[data-cid="bbva"] .fi-fav')||'')&&/(A favor)/.test(await txt('[data-cid="bbva"] .fi-fav')||''),await txt('[data-cid="bbva"] .fi-fav'));
   T('pago de más: «Por moneda» muestra soles y el a favor',/S\/ 350\.00/.test(await txt('#cx-bbva')||'')&&/\$ 50\.00/.test(await txt('#cx-bbva')||''),await txt('#cx-bbva'));
   /* La deuda de un número sigue neta: 350 + (100 − 150) × 3.5 = 175 */
   T('«Debes» sigue sumado: S/ 175.00',(await txt('#cd-bbva'))==='S/ 175.00',await txt('#cd-bbva'));
  }else{
   T('sin pago: Por pagar en soles = S/ 300.00 y aparte + $ 100.00',(await txt(pg+' .fi-m'))==='S/ 300.00'&&/\$ 100\.00/.test(await txt(pg+' .fi-x')||''),[await txt(pg+' .fi-m'),await txt(pg+' .fi-x')]);
   T('sin pago: hay un botón por moneda',/^\["(Pagar|Pay) S\/ 300\.00","(Pagar|Pay) \$ 100\.00"\]$/.test(JSON.stringify(await todos(pg+' .fi-pay'))),await todos(pg+' .fi-pay'));
   T('sin pago: la lista del periodo trae la compra en dólares con su moneda',await p.evaluate(()=>{[...document.querySelectorAll('[data-cid="bbva"] .fich.fi-pagar details.ciclo')].forEach(d=>d.open=true);return /\$ 100\.00/.test(document.querySelector('[data-cid="bbva"] .fich.fi-pagar').textContent);}));
   T('sin pago: «Por moneda» en inglés',/By currency:/.test(await txt('#cx-bbva')||'')&&/S\/ 350\.00 \+ \$ 100\.00/.test(await txt('#cx-bbva')||''),await txt('#cx-bbva'));
   T('sin pago: «Debes» = 350 + 100 × 3.5 = S/ 700.00',(await txt('#cd-bbva'))==='S/ 700.00',await txt('#cd-bbva'));
   /* El botón en dólares abre el pago en dólares con lo que toca */
   await p.click(pg+' .fi-pay[data-cur="$"]');await p.waitForTimeout(400);
   T('botón en dólares: abre el pago con $ 100.00',(await p.evaluate(()=>document.getElementById('sa').value))==='100.00'&&/\$/.test(await txt('#scur')||''),[await p.evaluate(()=>document.getElementById('sa').value),await txt('#scur')]);
   T('botón en dólares: el aviso del corte habla de dólares',/\$ 100\.00/.test(await txt('#spagox')||''),await txt('#spagox'));
   await p.keyboard.press('Escape');await p.waitForTimeout(300);
  }
  /* Una tarjeta solo en soles no cambia: nada de «Por moneda», sin otra moneda */
  T('oh!: sin «Por moneda» ni línea de otra moneda',!(await txt('#cx-oh'))&&(await txt('[data-cid="oh"] .fich.fi-pagar .fi-x'))===null,await txt('#cx-oh'));
  T('oh!: Por pagar S/ 500.00 como siempre',(await txt('[data-cid="oh"] .fich.fi-pagar .fi-m'))==='S/ 500.00',await txt('[data-cid="oh"] .fich.fi-pagar .fi-m'));
  /* Saldo anterior en dólares: se puede escribir, se guarda y pierde la marca de heredado */
  await p.evaluate(()=>{document.querySelector('[data-cid="bbva"] details.cardcfg').open=true;});await p.waitForTimeout(200);
  const campo='[data-cid="bbva"] [data-copenx="bbva|$"]';
  T('hay campo «Saldo anterior en dólares»',await p.locator(campo).count()===1&&(await p.locator(campo).inputValue())==='100');
  await p.fill(campo,'40');await p.locator(campo).dispatchEvent('change');await p.waitForTimeout(400);
  const g=await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k)||'{}');return ((d.S['2026'][11]||{}).copenX||{}).bbva||null;},K);
  T('el saldo anterior en dólares se guarda',g&&g['$']===40,g);
  T('al cambiarlo, Por pagar usa los $ 40.00 nuevos',pago?true:/\$ 40\.00/.test(await txt(pg+' .fi-x')||''),await txt(pg+' .fi-x'));
  T('sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);
  await c.close();}
 /* Datos manipulados: copenX con basura se limpia al cargar */
 {const c=await b.newContext({viewport:{width:390,height:900}});await c.clock.setFixedTime(new Date('2026-12-09T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  const S=datos(0);S['2026'][11].copenX={bbva:{'$':'<img src=x onerror=window.__x=1>','€':'abc','X':5,'S/':7},evil:{'$':9},'__proto__':{'$':1}};
  await c.addInitScript(([d,k])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg}),K]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto(U+'?tabs=on#diciembre');await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(800);
  await p.click('[data-mtab="tar"]');await p.waitForTimeout(300);await p.evaluate(()=>{document.querySelector('[data-cid="bbva"] details.cardcfg').open=true;});
  await p.fill('[data-cid="bbva"] [data-copenx="bbva|$"]','40');await p.locator('[data-cid="bbva"] [data-copenx="bbva|$"]').dispatchEvent('change');await p.waitForTimeout(500);
  const t=await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k)||'{}');const m=d.S&&d.S['2026']&&d.S['2026'][11];return {x:window.__x||0,cx:m&&m.copenX||null};},K);
  T('copenX manipulado: no se ejecuta nada y solo queda lo numérico válido',t.x===0&&(!t.cx||JSON.stringify(t.cx)==='{"bbva":{"S/":7,"$":40}}'),t);
  T('copenX manipulado: sin errores',!p.errs.length,p.errs);
  await c.close();}
 await b.close();console.log(`t169: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})();
