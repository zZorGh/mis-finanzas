// t153: «Cuadrar» deja un ajuste con la diferencia, el día y una nota opcional; se ve en el historial de la cuenta,
// no cuenta como ingreso ni gasto y se puede deshacer. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const base=saldo=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:saldo},{c:'Plin',m:saldo?40:0}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));if(saldo){S['2026'][10].lb={x:1};S['2026'][9].lb={x:1};}return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(S,h,x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900}});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg:{onb:1,ahoV:3}}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+h);await p.waitForSelector('[data-act="cuad"]');await p.waitForTimeout(400);return p;};
 const mes=(p,i)=>p.evaluate(([k,i])=>{const m=JSON.parse(localStorage.getItem(k)).S['2026'][i];return{aj:m.aj||null,liq:m.liq.map(r=>r.m)};},[K,i]);
 const cuadra=async(p,j,v,nota)=>{await p.click('#app [data-act="cuad"]');await p.waitForSelector('#sheet [data-cq="'+j+'"]');await p.fill('#sheet [data-cq="'+j+'"]',String(v));await p.waitForTimeout(100);if(nota!==undefined)await p.fill('#sheet [data-cn="'+j+'"]',nota);await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(400);};
 const hist=async(p,i)=>{await p.click('#app .liq-nm[data-i="'+i+'"]');await p.waitForSelector('#sheet.hist');await p.waitForTimeout(150);const r=await p.evaluate(()=>({filas:[...document.querySelectorAll('#sheet .hr')].map(x=>({t:x.innerText.replace(/\s+/g,' ').trim(),boton:x.tagName==='BUTTON'})),partida:[...document.querySelectorAll('#sheet .hsum div')].map(x=>x.innerText.replace(/\s+/g,' ').trim())}));await p.keyboard.press('Escape');await p.waitForTimeout(150);return r;};
 // 1. La nota aparece solo cuando hay diferencia
 {const p=await abre(base(100),'#noviembre');await p.click('#app [data-act="cuad"]');await p.waitForSelector('#sheet [data-cq="0"]');
  T('sin escribir nada no hay campo de nota a la vista',await p.locator('#sheet [data-cn="0"]:visible').count()===0);
  await p.fill('#sheet [data-cq="0"]','120');await p.waitForTimeout(100);T('con diferencia aparece «Nota (opcional)»',await p.locator('#sheet [data-cn="0"]:visible').count()===1&&await p.getAttribute('#sheet [data-cn="0"]','placeholder')==='Nota (opcional)');
  await p.fill('#sheet [data-cq="0"]','100');await p.waitForTimeout(100);T('si coincide, se esconde',await p.locator('#sheet [data-cn="0"]:visible').count()===0);
  await p.keyboard.press('Escape');await p.context().close();}
 // 2. Guardar el ajuste con nota, verlo en el historial, sin tocar los totales; deshacer
 {const p=await abre(base(100),'#noviembre');const k0=await p.evaluate(()=>[document.getElementById('kI')?.textContent,document.getElementById('kG')?.textContent].join('|'));
  await cuadra(p,0,120,'Me devolvieron una comisión');
  let m=await mes(p,10);T('se guarda el ajuste: cuenta, +20, día de hoy y nota',m.liq[0]===120&&m.aj&&m.aj.length===1&&m.aj[0].i===0&&m.aj[0].c==='Yape'&&m.aj[0].d===20&&m.aj[0].f==='22-nov'&&m.aj[0].n==='Me devolvieron una comisión',m);
  T('no cuenta como ingreso ni gasto',(await p.evaluate(()=>[document.getElementById('kI')?.textContent,document.getElementById('kG')?.textContent].join('|')))===k0);
  const h=await hist(p,0);T('el historial muestra el ajuste con su nota y el +20',h.filas.some(f=>/Me devolvieron una comisión/.test(f.t)&&/Ajuste al cuadrar/.test(f.t)&&/\+ S\/ 20\.00/.test(f.t)&&!f.boton),h);
  T('el saldo de partida ya no lo esconde (sigue en 100)',h.partida.some(t=>/Saldo de partida S\/ 100\.00/.test(t)),h.partida);
  await cuadra(p,1,35);m=await mes(p,10);T('sin nota también se guarda (−5)',m.aj.length===2&&m.aj[1].i===1&&m.aj[1].d===-5&&m.aj[1].n==='',m.aj);
  const h2=await hist(p,1);T('sin nota se ve «Ajuste al cuadrar»',h2.filas.some(f=>/Ajuste al cuadrar/.test(f.t)&&/− S\/ 5\.00/.test(f.t)),h2);
  await p.locator('#toast [data-undo]').click();await p.waitForTimeout(300);m=await mes(p,10);
  T('«Deshacer» devuelve el saldo y quita el ajuste',m.liq[1]===40&&m.aj.length===1,m);
  await p.reload();await p.waitForSelector('[data-act="cuad"]');await p.waitForTimeout(300);m=await mes(p,10);T('el ajuste sobrevive a recargar',m.aj&&m.aj.length===1&&m.aj[0].d===20,m.aj);
  T('sin errores',!p.errs.length,p.errs);await p.context().close();}
 // 3. Un mes pasado: el ajuste queda con su último día
 {const p=await abre(base(100),'#octubre');await cuadra(p,0,90,'Cierre');const m=await mes(p,9);T('cuadrar octubre deja el ajuste el 31-oct',m.aj&&m.aj[0].f==='31-oct'&&m.aj[0].d===-10,m.aj);await p.context().close();}
 // 4. Poner los saldos por primera vez no es un ajuste
 {const p=await abre(base(0),'#noviembre');await p.click('#app [data-act="cuad"]');await p.waitForSelector('#sheet [data-cq="0"]');
  T('al poner los saldos la primera vez no hay campo de nota',await p.locator('#sheet [data-cn]').count()===0);
  await p.fill('#sheet [data-cq="0"]','500');await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(300);const m=await mes(p,10);
  T('y no se anota como ajuste',m.liq[0]===500&&!m.aj,m);await p.context().close();}
 // 5. Una nota con código no se ejecuta
 {const p=await abre(base(100),'#noviembre');await cuadra(p,0,101,'<img src=x onerror="window.__x=1">');const h=await hist(p,0);
  T('la nota se muestra como texto, sin ejecutarse',!(await p.evaluate(()=>window.__x))&&h.filas.some(f=>/<img src=x/.test(f.t)),h.filas);await p.context().close();}
 // 6. Inglés
 {const p=await abre(base(100),'#noviembre',{lang:'en'});await cuadra(p,0,110);const h=await hist(p,0);
  T('inglés: «Reconciliation adjustment»',h.filas.some(f=>/Reconciliation adjustment/.test(f.t)),h.filas);await p.context().close();}
 await b.close();console.log(`t153: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
