// t158: cada cuenta de Ahorros e Inversiones trae sus acciones (4 dic. 2026). Inversiones: «Aportar» abre el registro con el
// nombre puesto; la papelera esconde una inversión en cero (con deshacer y al recargar sigue escondida); si aún vale algo,
// pregunta qué pasó («Lo retiré» con el monto completo, «Ya no vale nada» la deja en 0 y la quita). Ahorros: «Depositar»,
// «Retirar» y «Ajustar saldo» abren el registro con la cuenta elegida. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const fila=(c,m,f,x)=>Object.assign({c,m,f,k:''},x);
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000},{c:'Plin',m:80}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 S['2026'][2].inv.push(fila('Bolsa',1000,'5-mar'),fila('Cripto',300,'6-mar'));
 S['2026'][10].inv.push(fila('Fondo viejo',200,'2-nov'),fila('Fondo viejo',-200,'3-nov',{t:'ret'}));
 S['2026'][2].aho.push(fila('Caja Sol',800,'5-mar'));
 S['2026'][10].lb={x:1};return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(h,x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900}});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3}}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on'+h);await ver(p);await p.waitForTimeout(400);return p;};
 const ver=async p=>{await p.waitForSelector('[data-cid="inv"]',{state:'attached'});const t=p.locator('#mtabs [data-mtab="aho"]');if(await t.isVisible().catch(()=>false))await t.click();await p.waitForSelector('[data-cid="inv"]');};
 const num=t=>{const v=parseFloat(String(t).replace(/[^\d.]/g,''));return /[-−]/.test(t)?-v:v;};
 const accs=p=>p.$$eval('[data-cid="inv"] .invacct',l=>l.map(a=>[a.querySelector('.aa-n').textContent.trim(),a.querySelector('.aa-v').textContent.trim()]));
 const nombres=async p=>(await accs(p)).map(a=>a[0]);
 const val=async(p,n)=>{const a=(await accs(p)).find(x=>x[0]===n);return a?num(a[1]):null;};
 const inv=(a,n)=>`[data-cid="inv"] [data-act="${a}"][data-acct="${n}"]`;
 const cierra=async p=>{await p.keyboard.press('Escape');await p.waitForTimeout(250);};
 for(const w of [390,1366]){
  const p=await abre('#noviembre',{w});
  T(w+' cada inversión trae Aportar, Actualizar valor, Retirar y la papelera',await p.locator(inv('iapo','Bolsa')).isVisible()&&await p.locator(inv('ival','Bolsa')).isVisible()&&await p.locator(inv('iret','Bolsa')).isVisible()&&await p.locator(inv('idel','Bolsa')).isVisible());
  // Aportar: abre el registro de inversión con el nombre puesto
  await p.click(inv('iapo','Bolsa'));await p.waitForSelector('#sheet');await p.waitForTimeout(300);
  T(w+' Aportar abre el registro con el nombre',await p.inputValue('#sd')==='Bolsa',await p.inputValue('#sd'));
  await p.fill('#sa','100');await p.locator('#sheet [data-s=save]:visible').click();await p.waitForTimeout(450);
  T(w+' el aporte suma a esa inversión',await val(p,'Bolsa')===1100,await accs(p));
  // Fondo viejo vale 0 y se tocó en el mes: aparece y se puede quitar al toque, con deshacer
  T(w+' la inversión en cero tocada este mes se ve',(await nombres(p)).includes('Fondo viejo'),await nombres(p));
  await p.click(inv('idel','Fondo viejo'));await p.waitForTimeout(350);
  T(w+' la papelera quita la inversión en cero',!(await nombres(p)).includes('Fondo viejo')&&/Inversión quitada: Fondo viejo/.test(await p.locator('#toast').innerText()),[await nombres(p),await p.locator('#toast').innerText()]);
  await p.click('#toast [data-undo]');await p.waitForTimeout(350);
  T(w+' deshacer la vuelve a mostrar',(await nombres(p)).includes('Fondo viejo'),await nombres(p));
  await p.click(inv('idel','Fondo viejo'));await p.waitForTimeout(350);
  // Con valor: pregunta, Cancelar no cambia nada
  await p.click(inv('idel','Cripto'));await p.waitForTimeout(250);
  {const t=await p.locator('[data-cid="inv"]').innerText();T(w+' si aún vale algo, pregunta qué pasó',/Cripto aún vale/.test(t)&&/Lo retiré/.test(t)&&/Ya no vale nada/.test(t),t);}
  await p.click('[data-cid="inv"] [data-act="icancel"]');await p.waitForTimeout(250);
  T(w+' cancelar no cambia nada',await val(p,'Cripto')===300);
  // «Lo retiré» abre el retiro con el monto completo
  await p.click(inv('idel','Cripto'));await p.waitForTimeout(200);await p.click('[data-cid="inv"] [data-act="iret"][data-all="1"]');await p.waitForTimeout(200);
  T(w+' «Lo retiré» trae el monto completo',await p.inputValue('[data-cid="inv"] .aa-tv')==='300',await p.inputValue('[data-cid="inv"] .aa-tv'));
  await p.click('[data-cid="inv"] [data-act="icancel"]');await p.waitForTimeout(250);
  // «Ya no vale nada»: ajuste a 0 (no cambia Te queda) y la quita; deshacer devuelve el valor y la cuenta
  const q0=num(await p.locator('#hR').innerText());
  await p.click(inv('idel','Cripto'));await p.waitForTimeout(200);await p.click('[data-cid="inv"] [data-act="icero"]');await p.waitForTimeout(400);
  T(w+' «Ya no vale nada» la quita',!(await nombres(p)).includes('Cripto'),await nombres(p));
  T(w+' y no cambia lo que te queda',num(await p.locator('#hR').innerText())===q0);
  await p.click('#toast [data-undo]');await p.waitForTimeout(400);
  T(w+' deshacer devuelve el valor y la cuenta',await val(p,'Cripto')===300,await accs(p));
  await p.click(inv('idel','Cripto'));await p.waitForTimeout(200);await p.click('[data-cid="inv"] [data-act="icero"]');await p.waitForTimeout(400);
  // Al recargar y en diciembre siguen escondidas
  await p.reload();await ver(p);await p.waitForTimeout(300);
  T(w+' al recargar siguen quitadas',!(await nombres(p)).includes('Cripto')&&!(await nombres(p)).includes('Fondo viejo')&&(await nombres(p)).includes('Bolsa'),await nombres(p));
  {const o=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).cfg.invOcultas,K);T(w+' se guarda en minúsculas',JSON.stringify(o)==='["fondo viejo","cripto"]',o);}
  // Ahorros: acciones por cuenta
  T(w+' cada cuenta de ahorro trae Depositar, Retirar y Ajustar saldo',await p.locator('[data-cid="aho"] [data-act="adep"][data-acct="Caja Sol"]').isVisible()&&await p.locator('[data-cid="aho"] [data-act="aret"][data-acct="Caja Sol"]').isVisible()&&await p.locator('[data-cid="aho"] [data-act="aadj"][data-acct="Caja Sol"]').isVisible());
  for(const [a,ax] of [['adep','dep'],['aret','ret'],['aadj','aj']]){
   await p.click(`[data-cid="aho"] [data-act="${a}"][data-acct="Caja Sol"]`);await p.waitForSelector('#sheet');await p.waitForTimeout(250);
   const e=await p.evaluate(()=>({ax:(document.querySelector('#sheet [data-ax][aria-checked="true"]')||{}).dataset,from:(document.querySelector('#sheet [data-from][aria-checked="true"]')||{}).dataset}));
   T(w+' '+a+' abre el registro con esa cuenta',e.from&&e.from.from==='aho:Caja Sol'&&e.ax&&e.ax.ax===ax,e);await cierra(p);}
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 // Inglés
 {const p=await abre('#noviembre',{lang:'en'});const t=await p.locator('[data-cid="inv"]').innerText();
  T('inglés: Aportar',/Add money/.test(t),t);
  await p.click(inv('idel','Cripto'));await p.waitForTimeout(250);const t2=await p.locator('[data-cid="inv"]').innerText();
  T('inglés: la pregunta',/Cripto is still worth/.test(t2)&&/I withdrew it/.test(t2)&&/worth nothing now/.test(t2),t2);
  T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 // Resumen: «Tus inversiones» muestra lo que valen hoy (con la ganancia) y debajo lo aportado en el año
 for(const lang of ['','en']){const p=await abre('#noviembre',{lang});
  await p.click(inv('ival','Bolsa'));await p.locator('[data-cid="inv"] .aa-tv').fill('1500');await p.click('[data-cid="inv"] [data-act="ivalsave"]');await p.waitForTimeout(350);
  await p.goto(U+'#resumen');await p.waitForSelector('.kpi');await p.waitForTimeout(300);
  const k=await p.$$eval('.kpi',l=>l.map(e=>e.innerText.replace(/\s+/g,' ')));const x=k.find(t=>/inversiones|investments/i.test(t))||'';
  T((lang||'es')+' Resumen: valor de hoy y aporte del año',lang?/YOUR INVESTMENTS|Your investments/.test(x)&&/1,800\.00/.test(x)&&/You put in S\/ 1,300\.00 in 2026/.test(x):/Tus inversiones/i.test(x)&&/1,800\.00/.test(x)&&/Aportaste S\/ 1,300\.00 en 2026/.test(x),k);
  T((lang||'es')+' Resumen: ya no dice «Suma de los meses»',!k.some(t=>/Suma de los meses|Sum of the months/.test(t)),k);
  T((lang||'es')+' Resumen sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t158: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
