// t155: Inversiones como Ahorros (4 dic. 2026). Cada inversión es una cuenta con valor acumulado entre meses y años,
// visible en cualquier mes; «Actualizar valor» no cambia «Te queda»; «Retirar» a una cuenta la sube y se puede deshacer;
// renombrar junta los meses; en dólares se valora con el cambio del mes. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const fila=(c,m,f,x)=>Object.assign({c,m,f,k:''},x);
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000},{c:'Plin',m:80}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 S['2025'][11].inv.push(fila('Bolsa',1000,'10-dic'));
 S['2026'][2].inv.push(fila('bolsa ',500,'5-mar'),fila('Fondo USA',100,'6-mar',{cur:'$'}));S['2026'][2].tc={'$':3.8};
 S['2026'][10].lb={x:1};return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(h,x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900}});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3,monedas:['$']}}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on'+h);await verInv(p);await p.waitForTimeout(400);return p;};
 const verInv=async p=>{await p.waitForSelector('[data-cid="inv"]',{state:'attached'});const t=p.locator('#mtabs [data-mtab="aho"]');if(await t.isVisible().catch(()=>false))await t.click();await p.waitForSelector('[data-cid="inv"]');};
 const num=t=>{const v=parseFloat(String(t).replace(/[^\d.]/g,''));return /[-−]/.test(t)?-v:v;};
 // [nombre, valor en soles, monto grande]: una cuenta en dólares muestra los dólares grandes y debajo «≈ S/ …»
 const accs=p=>p.$$eval('[data-cid="inv"] .invacct',l=>l.map(a=>{const v=a.querySelector('.aa-v').textContent.trim(),fx=a.querySelector('.aa-fx'),m=fx&&fx.textContent.match(/≈\s*(S\/\s?[-−]?[\d,.]+)/);return [a.querySelector('.aa-n').textContent.trim(),m?m[1]:v,v];}));
 const val=async(p,n)=>{const a=(await accs(p)).find(x=>x[0]===n);return a?num(a[1]):null;};
 const tot=async p=>num(await p.locator('#t-inv').innerText());
 const hero=async p=>({q:num(await p.locator('#hR').innerText()),d:num(await p.locator('#hL').innerText())});
 const accion=async(p,act,n,monto,dst)=>{await p.click(`[data-cid="inv"] [data-act="${act}"][data-acct="${n}"]`);const w=p.locator('[data-cid="inv"] .aa-te');await w.locator('.aa-tv').fill(String(monto));if(dst)await w.locator('.aa-ts').selectOption(dst);await w.locator('.b.p').click();await p.waitForTimeout(350);};
 for(const w of [390,1366]){
  let p=await abre('#noviembre',{w});
  {const a=await accs(p);T(w+' noviembre (sin aportes en el mes) muestra las inversiones acumuladas, con el nombre unido sin importar mayúsculas',a.length===2&&a[0][0]==='Bolsa',a);}
  T(w+' Bolsa suma diciembre 2025 + marzo 2026',await val(p,'Bolsa')===1500,await accs(p));
  T(w+' Fondo USA en dólares se valora con el cambio del mes (100 × 3.8)',await val(p,'Fondo USA')===380&&(await accs(p)).find(x=>x[0]==='Fondo USA')[2]==='$ 100.00',await accs(p));
  T(w+' el pie es el valor total',await tot(p)===1880,await p.locator('#t-inv').innerText());
  // Actualizar valor: ganancia, no toca «Te queda»
  let h0=await hero(p);await accion(p,'ival','Bolsa',1600);let h1=await hero(p);
  T(w+' actualizar valor sube la cuenta',await val(p,'Bolsa')===1600,await accs(p));
  T(w+' actualizar valor no cambia Te queda ni lo disponible',h0.q===h1.q&&h0.d===h1.d,[h0,h1]);
  T(w+' el mes lo dice como ganancia',/ganaron S\/ 100\.00/.test(await p.locator('[data-cid="inv"] .ahoflow').innerText()),await p.locator('[data-cid="inv"] .ahobody').innerText());
  T(w+' en la lista sale como cambio de valor, sin abrir el formulario de aporte',await p.locator('[data-cid="inv"] li.mvx .mvd',{hasText:'Cambio de valor'}).count()===1&&await p.locator('[data-cid="inv"] li.mvx [data-edit]').count()===0);
  // Retirar a Yape: sube la cuenta y lo disponible; se deshace
  h0=await hero(p);await accion(p,'iret','Bolsa',200,'liq:0');h1=await hero(p);
  T(w+' retirar baja la inversión',await val(p,'Bolsa')===1400,await accs(p));
  T(w+' retirar a Yape sube lo disponible y Te queda por igual (+200)',Math.round((h1.d-h0.d)*100)/100===200&&Math.round((h1.q-h0.q)*100)/100===200,[h0,h1]);
  T(w+' el aviso ofrece deshacer y nombra la cuenta',/sumado a Yape/.test(await p.locator('#toast').innerText())&&await p.locator('#toast [data-undo]').count()===1,await p.locator('#toast').innerText());
  await p.click('#toast [data-undo]');await p.waitForTimeout(350);
  {const h2=await hero(p);T(w+' deshacer devuelve todo',await val(p,'Bolsa')===1600&&h2.d===h0.d&&h2.q===h0.q,[h0,h2,await accs(p)]);}
  // Retirar sin cuenta: vuelve a lo que te queda, como en Ahorros
  h0=await hero(p);await accion(p,'iret','Bolsa',100,'none');h1=await hero(p);
  T(w+' retirar sin cuenta suma a Te queda y no toca las cuentas',Math.round((h1.q-h0.q)*100)/100===100&&h1.d===h0.d,[h0,h1]);
  // No se retira más de lo que vale
  await accion(p,'iret','Fondo USA',150);T(w+' no deja retirar más de lo que tiene',await val(p,'Fondo USA')===380&&/tiene \$ 100\.00/.test(await p.locator('#toast').innerText()),await p.locator('#toast').innerText());
  await p.click('[data-cid="inv"] [data-act="icancel"]').catch(()=>{});await p.waitForTimeout(200);
  // Retiro en dólares: se guarda en la moneda de la cuenta
  await accion(p,'iret','Fondo USA',40,'none');T(w+' retiro en dólares (60 × 3.8)',await val(p,'Fondo USA')===228,await accs(p));
  // Renombrar junta todos los meses
  await p.click('[data-cid="inv"] [data-act="iren"][data-acct="Bolsa"]');await p.fill('[data-cid="inv"] .aa-ren','Acciones');await p.keyboard.press('Enter');await p.waitForTimeout(350);
  T(w+' renombrar cambia el nombre y conserva el valor',await val(p,'Acciones')===1500&&await val(p,'Bolsa')===null,await accs(p));
  {const n=await p.evaluate(k=>{const S=JSON.parse(localStorage.getItem(k)).S;return [S['2025'][11].inv[0].c,S['2026'][2].inv[0].c];},K);T(w+' renombrar cambia también los meses anteriores',n[0]==='Acciones'&&n[1]==='Acciones',n);}
  // Diciembre (mes vacío) también las ve
  await p.goto(U+'?tabs=on#diciembre');await verInv(p);await p.waitForTimeout(300);
  T(w+' diciembre sin movimientos también muestra las inversiones',await val(p,'Acciones')===1500&&await val(p,'Fondo USA')===228,await accs(p));
  // Recargar: sigue igual
  await p.reload();await verInv(p);await p.waitForTimeout(300);
  T(w+' al recargar se conserva',await tot(p)===1728,await p.locator('#t-inv').innerText());
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 // Registrar un aporte: los nombres de tus inversiones salen como atajo
 {const p=await abre('#noviembre');await p.click('[data-cid="inv"] [data-new="inv"]');await p.waitForSelector('#sheet');await p.waitForTimeout(250);
  const c=p.locator('#sinvs [data-invn]');T('al aportar salen tus inversiones como atajo',await c.count()===2,await c.count());
  await c.first().click();T('el atajo pone el nombre',await p.inputValue('#sd')==='Bolsa',await p.inputValue('#sd'));
  await p.fill('#sa','50');await p.locator('#sheet [data-s=save]:visible').click();await p.waitForTimeout(400);
  T('el aporte suma a la misma inversión',await val(p,'Bolsa')===1550,await accs(p));await p.context().close();}
 // Inglés
 {const p=await abre('#noviembre',{lang:'en'});const t=await p.locator('[data-cid="inv"]').innerText();
  T('inglés',/Your investments/.test(t)&&/Update value/.test(t)&&/Total value/.test(t)&&/Withdraw/.test(t),t);
  await accion(p,'ival','Bolsa',1400);T('inglés: el aviso del cambio de valor',/Value of Bolsa/.test(await p.locator('#toast').innerText())&&/they lost/.test(await p.locator('[data-cid="inv"] .ahoflow').innerText()),[await p.locator('#toast').innerText(),await p.locator('[data-cid="inv"] .ahoflow').innerText()]);
  T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t155: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
