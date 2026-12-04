// t160: sello «Cuadra» (4 dic. 2026, ADR-039). Al cuadrar escribiendo el saldo real de TODAS las cuentas, el mes queda con
// el sello y el día; si solo se escriben algunas, no. Si todo coincide, ya no se queda en «No hay diferencias»: pone el sello.
// Deshacer lo quita; un saldo escrito a mano después lo quita; la primera vez (poner saldos) no lo da. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const base=saldo=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:saldo},{c:'Plin',m:saldo?40:0}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));if(saldo){S['2026'][10].lb={x:1};S['2026'][9].lb={x:1};}return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(S,h,x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900},colorScheme:x.tema||'light'});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l,sk])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);if(sk)localStorage.setItem(k+'-skin',sk);localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg:{onb:1,ahoV:3}}),K,x.lang||'',x.skin||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+h);await p.waitForSelector('[data-act="cuad"]');await p.waitForTimeout(400);return p;};
 const cq=(p,i)=>p.evaluate(([k,i])=>JSON.parse(localStorage.getItem(k)).S['2026'][i].cq||null,[K,i]);
 const cuadra=async(p,vals)=>{await p.click('#app [data-act="cuad"]');await p.waitForSelector('#sheet [data-cq="0"]');for(const j of Object.keys(vals))await p.fill('#sheet [data-cq="'+j+'"]',String(vals[j]));await p.waitForTimeout(100);await p.click('#sheet [data-s="apply"]');await p.waitForTimeout(400);};
 const sello=async p=>(await p.locator('#app .sello').count())?(await p.locator('#app .sello').innerText()).replace(/\s+/g,' ').trim():'';
 for(const w of [390,1366]){
  // Solo una cuenta: ajusta pero no da sello
  let p=await abre(base(100),'#noviembre',{w});
  T(w+' sin cuadrar no hay sello',await sello(p)==='');
  await cuadra(p,{0:120});T(w+' cuadrar solo una cuenta no da sello',await sello(p)===''&&!(await cq(p,10)));
  // Todas, con diferencia: ajusta y da sello
  await cuadra(p,{0:130,1:35});const s=await sello(p);
  T(w+' cuadrar todas las cuentas da el sello con el día',/^Cuadra · 22 nov$/i.test(s)&&JSON.stringify(await cq(p,10))==='{"f":"22-nov"}',[s,await cq(p,10)]);
  T(w+' el aviso lo dice',/¡Cuadra!/.test(await p.locator('#toast').innerText()),await p.locator('#toast').innerText());
  await p.click('#toast [data-undo]');await p.waitForTimeout(350);T(w+' deshacer quita el sello',await sello(p)===''&&!(await cq(p,10)));
  // Todo coincide: antes se quedaba en «No hay diferencias»; ahora pone el sello y cierra
  await cuadra(p,{0:120,1:40});T(w+' si todo coincide, sello sin ajustes',await sello(p)!==''&&!(await p.locator('#sheet').count())&&/Todas tus cuentas coinciden/.test(await p.locator('#toast').innerText()));
  {const aj=await p.evaluate(k=>(JSON.parse(localStorage.getItem(k)).S['2026'][10].aj||[]).length,K);T(w+' y no anota ajustes de más',aj===1,aj);}
  // Se conserva al recargar
  await p.reload();await p.waitForSelector('[data-act="cuad"]');await p.waitForTimeout(300);T(w+' el sello sobrevive a recargar',await sello(p)!=='');
  // Ajustar solo una cuenta después: el sello se va (cambió un saldo sin revisar todas)
  await cuadra(p,{0:125});T(w+' cuadrar luego solo una cuenta con diferencia quita el sello',await sello(p)==='');
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 // Un saldo escrito a mano (escritura directa del campo del saldo) quita el sello
 {const S=base(100);S['2026'][10].cq={f:'20-nov'};const p=await abre(S,'#noviembre');T('un sello guardado se muestra',/20 nov/i.test(await sello(p)));
  await p.click('#app [data-act="liqedit"]');await p.waitForTimeout(250);const inp=p.locator('#app [data-s="liq"][data-k="m"]').first();
  if(await inp.count()){await inp.fill('77');await inp.dispatchEvent('change');await p.waitForTimeout(300);T('escribir un saldo a mano quita el sello',!(await cq(p,10)));}
  else T('en «Editar» no se escriben saldos (se usa Cuadrar): el sello sigue',!!(await cq(p,10)));
  await p.context().close();}
 // La primera vez (poner saldos) no da sello
 {const p=await abre(base(0),'#noviembre');await cuadra(p,{0:500,1:20});T('poner los saldos la primera vez no da sello',await sello(p)===''&&!(await cq(p,10)));await p.context().close();}
 // Mes pasado: el día es el último del mes
 {const p=await abre(base(100),'#octubre');await cuadra(p,{0:100,1:40});T('cuadrar octubre deja el sello del 31 oct',/31 oct/i.test(await sello(p)),await sello(p));await p.context().close();}
 // Inglés
 {const p=await abre(base(100),'#noviembre',{lang:'en'});await cuadra(p,{0:100,1:40});
  T('inglés',/^Balanced · (22 nov|nov 22)$/i.test(await sello(p))&&/Balanced!/.test(await p.locator('#toast').innerText()),[await sello(p),await p.locator('#toast').innerText()]);T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 // En Cuadre (tira de papel lisa) se mide el contraste; en Original y Escalón el fondo es un degradado y se revisa en las capturas
 for(const skin of ['cuadre'])for(const tema of ['light','dark']){const S=base(100);S['2026'][10].cq={f:'22-nov'};const p=await abre(S,'#noviembre',{skin,tema});
  const r=await p.evaluate(()=>{const e=document.querySelector('#app .sello');if(!e)return null;const cv=document.createElement('canvas').getContext('2d');const rgb=c=>{cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data];};
   let bg=null;for(let x=e;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor;if(c&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c)){bg=c;break;}}
   const L=a=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(a[0])+.7152*f(a[1])+.0722*f(a[2]);};
   const a=L(rgb(getComputedStyle(e).color)),z=L(rgb(bg||'#fff'));return Math.round((Math.max(a,z)+.05)/(Math.min(a,z)+.05)*10)/10;});
  T(skin+' '+tema+' el sello se lee (contraste ≥ 4.5)',r!==null&&r>=4.5,r);await p.context().close();}
 await b.close();console.log(`t160: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
