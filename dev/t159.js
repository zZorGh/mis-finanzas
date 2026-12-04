// t159: un solo fondo de emergencia (4 dic. 2026, ADR-038). Si hay una meta «Fondo de emergencia» con objetivo, la tarjeta del
// fondo y la barra del inicio del Resumen usan ese objetivo y lo asignado a esa meta, y la meta no se repite en «Metas de ahorro».
// El avance de una meta nunca pasa de lo que de verdad hay ahorrado (los retiros sin meta no se le restan). Sin esa meta, todo
// sigue como antes (meses de gastos fijos). Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const fila=(c,m,f,x)=>Object.assign({c,m,f,k:''},x);
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},(_,i)=>({liq:[{c:'Yape',m:3000}],ing:[],fij:y==='2026'&&i<=10?[{c:'Alquiler',m:1000,f:'2'}]:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 S['2026'][2].aho.push(fila('Caja Sol',5000,'5-mar',{k:'Fondo de emergencia'}),fila('Caja Sol',500,'6-mar',{k:'Viaje'}));
 S['2026'][5].aho.push(fila('Caja Sol',-2000,'5-jun'));
 S['2026'][10].lb={x:1};return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(metas,x)=>{x=x||{};const c=await b.newContext({viewport:{width:x.w||1366,height:900}});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3,meses:8,metas}}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'#resumen');await p.waitForSelector('[data-cid="rf"]');await p.waitForTimeout(400);return p;};
 const txt=async(p,s)=>(await p.locator(s).count())?(await p.locator(s).first().innerText()).replace(/\s+/g,' '):'';
 const ambas=[{n:'Fondo de emergencia',o:6000},{n:'Viaje',o:2000}];
 for(const w of [390,1366]){const p=await abre(ambas,{w});
  const f=await txt(p,'[data-cid="rf"]');
  T(w+' el fondo usa tu meta; lo ahorrado (3,500) se reparte entre metas que suman 5,500: 3,181.82 de 6,000',/53%/.test(f)&&/S\/ 3,181\.82 de tu meta de S\/ 6,000\.00 \(≈ 6 meses de gastos fijos\)/.test(f),f);
  T(w+' la barra del inicio dice lo mismo',/53% de S\/ 6,000\.00/.test(await txt(p,'.hleg.hfondo')),await txt(p,'.hleg.hfondo'));
  const m=await txt(p,'[data-cid="mg"]');
  T(w+' «Metas de ahorro» ya no repite el fondo y muestra las demás',!/Fondo de emergencia/.test(m)&&/Viaje/.test(m)&&/S\/ 318\.18 de S\/ 2,000\.00/.test(m),m);
  T(w+' y explica el reparto',/pasa de lo que tienes ahorrado \(S\/ 3,500\.00\)/.test(m)&&/S\/ 5,500\.00/.test(m),m);
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 // Solo la meta del fondo: no queda una tarjeta de metas vacía
 {const p=await abre([{n:'fondo de emergencia ',o:6000}]);T('con solo la meta del fondo no sale «Metas de ahorro»',!(await p.locator('[data-cid="mg"]').count()));
  T('el nombre se reconoce sin importar mayúsculas ni espacios',/de tu meta de S\/ 6,000\.00/.test(await txt(p,'[data-cid="rf"]')),await txt(p,'[data-cid="rf"]'));await p.context().close();}
 // Sin esa meta (o sin objetivo): como antes, con los meses de gastos fijos; el avance de otra meta tiene tope
 {const p=await abre([{n:'Fondo de emergencia',o:0},{n:'Casa',o:10000}]);const f=await txt(p,'[data-cid="rf"]');
  T('sin objetivo en la meta, el fondo usa 8 meses de gastos fijos',/S\/ 3,500\.00 ahorrados de una meta de S\/ 8,000\.00 \(8 meses de gastos fijos\)/.test(f),f);
  const m=await txt(p,'[data-cid="mg"]');T('la meta sin objetivo sigue en «Metas de ahorro» con su avance con tope',/Fondo de emergencia S\/ 3,500\.00 Sin objetivo/.test(m),m);
  await p.goto(U+'#ajustes');await p.waitForTimeout(400);T('sin meta del fondo, Ajustes no muestra el aviso',!/Tu fondo usa tu meta/.test(await p.locator('body').innerText()));await p.context().close();}
 {const p=await abre(ambas);await p.goto(U+'#ajustes');await p.waitForTimeout(400);
  T('con la meta, Ajustes avisa que los meses no cuentan',/Tu fondo usa tu meta «Fondo de emergencia» de S\/ 6,000\.00/.test(await p.locator('body').innerText()));await p.context().close();}
 // Inglés
 {const p=await abre(ambas,{lang:'en'});const f=await txt(p,'[data-cid="rf"]');
  T('inglés',/S\/ 3,181\.82 of your goal of S\/ 6,000\.00 \(≈ 6 months of fixed expenses\)/.test(f),f);T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 // Sin pasarse: si lo asignado cabe en lo ahorrado, no se reparte ni se avisa
 {const p=await abre([{n:'Viaje',o:2000}]);const m=await txt(p,'[data-cid="mg"]');T('si cabe, cada meta muestra lo suyo y no hay aviso',/S\/ 500\.00 de S\/ 2,000\.00/.test(m)&&!/pasa de lo que tienes/.test(m),m);await p.context().close();}
 {const p=await abre(ambas,{lang:'en'});const m=await txt(p,'[data-cid="mg"]');T('inglés: el aviso del reparto',/split proportionally/.test(m),m);await p.context().close();}
 await b.close();console.log(`t159: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
