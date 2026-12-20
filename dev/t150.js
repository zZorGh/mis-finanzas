// t150: «Editar» en «Dónde está tu dinero» solo administra cuentas (nombre, agregar, quitar, recuperar) y el saldo se cambia por «Cuadrar», que muestra la diferencia
// y rechaza un monto que no entiende. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:900},{c:'Plin',m:40},{c:'Efectivo',m:20}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));S['2026'][10].lb={x:1};return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900},hasTouch:(x.w||1366)<700,isMobile:(x.w||1366)<700});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3}}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'#noviembre');await p.waitForSelector('[data-act="cuad"]');await p.waitForTimeout(400);return p;};
 const liq=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).S['2026'][10].liq.map(r=>[r.c,r.m,r.h?1:0]),K);
 const abreCuad=async p=>{await p.click('#app [data-act="cuad"]');await p.waitForSelector('#sheet [data-cq="0"]');};
 for(const w of [390,1366]){
  let p=await abre({w});
  T(w+' el panel tiene «Cuadrar» y «Editar»',await p.locator('.liq-h [data-act="cuad"]').innerText()==='Cuadrar'&&await p.locator('.liq-h [data-act="liqedit"]').innerText()==='Editar');
  if(w<700)T(w+' los botones miden 44 px',(await p.locator('.liq-h [data-act="cuad"]').boundingBox()).height>=44&&(await p.locator('.liq-h [data-act="liqedit"]').boundingBox()).height>=44);
  T(w+' el encabezado cabe',await p.evaluate(()=>{const h=document.querySelector('.liq-h').getBoundingClientRect(),l=document.querySelector('.liq').getBoundingClientRect();return h.right<=l.right+1&&document.documentElement.scrollWidth<=innerWidth;}));
  await p.click('[data-act="liqedit"]');await p.waitForTimeout(300);
  T(w+' en «Editar» el saldo ya no es un campo editable',await p.locator('.liq-rows input[data-k="m"]').count()===0&&await p.locator('.liq-rows .liq-mro').count()===3,await p.locator('.liq-rows .liq-mro').count());
  T(w+' pero el nombre sí',await p.locator('.liq-rows input[data-k="c"]').count()===3);
  T(w+' la nota dice dónde cambiar un saldo',/Para cambiar un saldo usa «Cuadrar»/.test(await p.locator('.liq-n').innerText()));
  T(w+' «Cuadrar» también está en la cabecera de «Editar»',await p.locator('.liq-h [data-act="cuad"]').count()===1);
  T(w+' sin errores',!p.errs.length,p.errs);await p.context().close();}
 // Cuadrar desde el panel: muestra la diferencia y solo cambia lo que se escribe
 let p=await abre();await abreCuad(p);await p.fill('#sheet [data-cq="0"]','950');await p.waitForTimeout(200);
 T('muestra «Sobran» con la diferencia',/Sobran S\/ 50\.00 frente a la app/.test(await p.locator('#cd0').innerText()),await p.locator('#cd0').innerText());
 await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(400);
 {const l=await liq(p);T('aplica solo la cuenta escrita',l[0][1]===950&&l[1][1]===40&&l[2][1]===20,l);}
 T('el saldo queda a mano (ya no sigue al mes anterior)',await p.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k)).S['2026'][10].lb),K)==='{"x":1}');
 await p.context().close();
 // Un monto que no se entiende no deja la cuenta en cero
 p=await abre();await abreCuad(p);await p.fill('#sheet [data-cq="0"]','abc');await p.waitForTimeout(200);
 T('avisa que no entiende el monto',/No entiendo ese monto/.test(await p.locator('#cd0').innerText()),await p.locator('#cd0').innerText());
 await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(300);
 {const l=await liq(p);T('no cambia nada y lo dice',l[0][1]===900&&/Revisa los montos/.test(await p.locator('#cmsg').innerText()),[l,await p.locator('#cmsg').innerText()]);}
 await p.context().close();
 // Formatos de monto
 for(const [txt,v] of [['1,200.50',1200.5],['S/ 12',12],['1.234,50',1234.5],['-15',-15]]){p=await abre();await abreCuad(p);await p.fill('#sheet [data-cq="0"]',txt);await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(300);const l=await liq(p);T('monto «'+txt+'»',l[0][1]===v,l);await p.context().close();}
 // Cuenta nueva: se crea en «Editar» y se cuadra con «Cuadrar»
 p=await abre();await p.click('[data-act="liqedit"]');await p.click('[data-add="liq"]');await p.waitForTimeout(300);
 {const n=await p.locator('.liq-rows input[data-k="c"]').count();await p.locator('.liq-rows input[data-k="c"]').nth(n-1).fill('Interbank');await p.locator('.liq-rows input[data-k="c"]').nth(n-1).blur();await p.waitForTimeout(300);}
 await abreCuad(p);T('la cuenta nueva con nombre sale en «Cuadrar» y empieza en cero',await p.locator('#sheet [data-cq]').count()===4&&/Interbank/.test(await p.locator('#sheet .cr').nth(3).innerText())&&/0\.00/.test(await p.locator('#sheet .cr').nth(3).innerText()));
 await p.fill('#sheet [data-cq="3"]','75');await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(400);
 {const l=await liq(p);T('y se le pone su saldo',l[3]&&l[3][0]==='Interbank'&&l[3][1]===75,l);}
 // Quitar y recuperar siguen en «Editar»
 if(!(await p.locator('.liq-rows').count()))await p.click('[data-act="liqedit"]');await p.waitForTimeout(200);
 T('«Editar» sigue quitando cuentas',await p.locator('.liq-rows [data-del="liq"]').count()>=1);
 await p.context().close();
 // Cuadrar sin salir de «Editar»
 p=await abre();await p.click('[data-act="liqedit"]');await p.waitForTimeout(200);await abreCuad(p);await p.fill('#sheet [data-cq="1"]','55');await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(400);
 {const l=await liq(p);T('desde «Editar» también se puede cuadrar',l[1][1]===55,l);}await p.context().close();
 // Inglés
 p=await abre({lang:'en'});T('inglés: botón',await p.locator('.liq-h [data-act="cuad"]').innerText()==='Reconcile');await p.click('[data-act="liqedit"]');await p.waitForTimeout(250);
 T('inglés: nota',/To change a balance use “Reconcile”/.test(await p.locator('.liq-n').innerText()),await p.locator('.liq-n').innerText());
 await abreCuad(p);await p.fill('#sheet [data-cq="0"]','abc');await p.waitForTimeout(200);T('inglés: monto no entendido',/I don't understand that amount/.test(await p.locator('#cd0').innerText()),await p.locator('#cd0').innerText());await p.context().close();
 await b.close();console.log(`t150: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
