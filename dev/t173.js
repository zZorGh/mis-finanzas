// t173: «Mover» en «Dónde está tu dinero» pasa plata entre tus cuentas sin contar como gasto ni ingreso, queda en el historial de las dos,
// se puede deshacer, sobrevive al recargar y no deja mover más de lo que hay. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:900},{c:'Plin',m:40},{c:'Efectivo',m:20}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));S['2026'][10].lb={x:1};return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(x)=>{x=x||{};const w=x.w||1366,c=await b.newContext({viewport:{width:w,height:900},hasTouch:w<700,isMobile:w<700});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1}}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'#noviembre');await p.waitForSelector('[data-act="movliq"]');await p.waitForTimeout(500);return p;};
 const mes=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).S['2026'][10],K);
 const saldos=async p=>(await mes(p)).liq.map(r=>r.m);
 const mueve=async(p,de,a,monto)=>{await p.click('#app [data-act="movliq"]');await p.waitForSelector('#sheet [data-mvde]');if(de!==null)await p.click(`#sheet [data-mvde="${de}"]`);if(a!==null)await p.click(`#sheet [data-mva="${a}"]`);await p.fill('#mvm',monto);await p.click('#sheet [data-s="ok"]');await p.waitForTimeout(500);};
 for(const w of [360,390,1366]){const p=await abre({w});
  T(w+' el encabezado cabe',await p.evaluate(()=>{const h=document.querySelector('.liq-h').getBoundingClientRect(),l=document.querySelector('.liq').getBoundingClientRect();return h.right<=l.right+1&&document.documentElement.scrollWidth<=innerWidth;}));
  if(w<700)T(w+' «Mover» mide 44 px',(await p.locator('.liq-h [data-act="movliq"]').boundingBox()).height>=44);
  await mueve(p,0,1,'50');{const s=await saldos(p);T(w+' mueve de Yape a Plin',s[0]===850&&s[1]===90&&s[2]===20,s);}
  const m=await mes(p);T(w+' no crea gasto ni ingreso',[...m.hor,...m.fij,...m.ing].every(r=>!+r.m),[m.hor,m.fij,m.ing]);
  T(w+' anota en las dos cuentas',m.aj&&m.aj.length===2&&m.aj[0].i===0&&m.aj[0].d===-50&&m.aj[1].i===1&&m.aj[1].d===50&&m.aj.every(x=>x.mv===1&&x.f==='22-nov'),m.aj);
  T(w+' sin errores',!p.errs.length,p.errs);await p.context().close();}
 let p=await abre();await mueve(p,0,1,'50');
 await p.click('[data-hist="1"],[data-act="hist"][data-i="1"]').catch(()=>{});
 // Sobrevive al recargar (el saneo conserva la marca)
 await p.reload();await p.waitForSelector('[data-act="movliq"]');await p.waitForTimeout(500);
 {const s=await saldos(p),m=await mes(p);T('tras recargar sigue movido',s[0]===850&&s[1]===90,s);T('tras recargar sigue la marca',(m.aj||[]).filter(x=>x.mv===1).length===2,m.aj);}
 await p.context().close();
 p=await abre();await mueve(p,2,0,'20');await p.click('.toast button, #toast button');await p.waitForTimeout(500);
 {const s=await saldos(p),m=await mes(p);T('«Deshacer» devuelve los saldos y borra las líneas',s[0]===900&&s[2]===20&&!(m.aj||[]).length,[s,m.aj]);}
 await mueve(p,1,0,'500');T('no deja mover más de lo que hay',/No alcanza/.test(await p.locator('#mvmsg').innerText())&&(await saldos(p))[1]===40);
 await p.fill('#mvm','');await p.click('#sheet [data-s="ok"]');T('pide el monto',/Escribe cuánto/.test(await p.locator('#mvmsg').innerText()));
 await p.click('#sheet [data-mva="1"]');T('no se puede elegir la misma cuenta en los dos lados',await p.locator('#sheet [data-mvde="1"]').getAttribute('aria-checked')==='false');
 await p.keyboard.press('Escape');T('Escape cierra',await p.locator('#sheet').count()===0);await p.context().close();
 p=await abre({lang:'en'});T('inglés: botón',await p.locator('.liq-h [data-act="movliq"]').innerText()==='Move');await p.click('#app [data-act="movliq"]');await p.waitForTimeout(300);
 T('inglés: título y nota',/Move money/.test(await p.locator('#sheet').innerText())&&/not an expense or income/.test(await p.locator('#sheet').innerText()),await p.locator('#sheet').innerText());await p.context().close();
 await b.close();console.log(`t173: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
