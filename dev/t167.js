// t167: «Pago al mes siguiente del corte» (9 dic. 2026). Con corte 20 y pago 21 la app suponía que se pagaba el mismo mes (vencida);
// con la casilla marcada el pago cae el mes que sigue al corte. Se guarda, no toca otras tarjetas, sale en inglés. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const C=(c,m,f)=>({c,m,f,k:'',src:'',card:'',cur:'',t:''});
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 const d=S['2026'][11];d.copen={bbva:1000,oh:500};d.bbva=[C('Zapatos',100,'2-dic')];d.oh=[C('Cena',40,'3-dic')];return S;};
(async()=>{const b=await chromium.launch();
 for(const lang of ['','en']){
  const c=await b.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});await c.clock.setFixedTime(new Date('2026-12-09T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3,corteDia:{bbva:20,oh:28},pagoDia:{bbva:21,oh:25},credito:{bbva:5000,oh:3000}}}),K,lang]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  const abre=async()=>{await p.goto(U+'?tabs=on#diciembre');await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);await p.click('[data-mtab="tar"]');await p.waitForTimeout(300);};
  const txt=s=>p.evaluate(x=>{const e=[...document.querySelectorAll(x)].find(n=>n.getClientRects().length);return e?e.textContent.replace(/\s+/g,' ').trim():null;},s);
  const sub=async(k,cls)=>await txt('[data-cid="'+k+'"] .fich'+cls+' .fi-s');
  const guardado=()=>p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k)||'{}');return (d.cfg||{}).pagoSig||null;},K);
  const abrirCfg=async()=>{await p.evaluate(()=>{document.querySelector('[data-cid="bbva"] details.cardcfg').open=true;});await p.waitForTimeout(200);};
  await abre();
  /* Sin la casilla: corte 20 y pago 21 se leen como «el mismo mes» (el problema de BCP) */
  T(lang+' sin casilla: el pago del corte cae el 21 de noviembre',(await sub('bbva','.fi-pagar'))!==null&&/21/.test(await sub('bbva','.fi-pagar'))&&/(noviembre|Nov)/.test(await sub('bbva','.fi-pagar')),await sub('bbva','.fi-pagar'));
  T(lang+' sin casilla: el periodo en curso se paga el 21 de diciembre',/(diciembre|Dec)/.test(await sub('bbva','.fi-curso')),await sub('bbva','.fi-curso'));
  T(lang+' la casilla existe, sin marcar, con su ayuda',await p.evaluate(()=>{const i=document.querySelector('[data-cid="bbva"] [data-pagosig="bbva"]');const l=i&&i.closest('label');const h=document.querySelector('[data-cid="bbva"] div.cpsig');return !!i&&!i.checked&&!!l&&!!h;}));
  T(lang+' la casilla está en inglés si toca',!lang||(await txt('[data-cid="bbva"] label.cpsig'))==='Payment due the month after the cut-off',await txt('[data-cid="bbva"] label.cpsig'));
  /* Se marca la casilla */
  await abrirCfg();
  const lab=await p.evaluate(()=>{const l=document.querySelector('[data-cid="bbva"] label.cpsig');const r=l.getBoundingClientRect(),i=l.querySelector('input').getBoundingClientRect();return{h:r.height,w:i.width,vis:r.width>0};});
  T(lang+' la casilla se puede tocar (≥44 px de alto, casilla ≥18 px)',lab.vis&&lab.h>=44&&lab.w>=18,lab);
  await p.click('[data-cid="bbva"] label.cpsig');await p.waitForTimeout(400);
  const a=await sub('bbva','.fi-pagar'),cu=await sub('bbva','.fi-curso');
  T(lang+' marcada: el corte del 20 de nov se paga el 21 de diciembre',a&&a.indexOf(lang?'Dec 21':'21 de diciembre')>=0,a);
  T(lang+' marcada: el periodo en curso se paga el 21 de enero',cu&&cu.indexOf(lang?'Jan 21':'21 de enero')>=0,cu);
  T(lang+' marcada: ya no figura vencida',!/(venci|overdue|ago)/i.test(await txt('[data-cid="bbva"] .fich.fi-pagar .fi-chip')||''),await txt('[data-cid="bbva"] .fich.fi-pagar .fi-chip'));
  T(lang+' marcada: el texto del periodo dice que se paga el mes que sigue',/(mes que sigue|month after|following month|next month)/i.test(await txt('#cper-bbva')||''),await txt('#cper-bbva'));
  T(lang+' no cambia otra tarjeta (oh!)',/25/.test(await sub('oh','.fi-curso')||'')&&/(enero|Jan)/.test(await sub('oh','.fi-curso')||''),await sub('oh','.fi-curso'));
  T(lang+' se guarda en los datos',JSON.stringify(await guardado())==='{"bbva":1}',await guardado());
  /* Persiste al recargar */
  await p.reload();await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);await p.click('[data-mtab="tar"]');await p.waitForTimeout(300);
  T(lang+' al recargar sigue marcada y con el mismo pago',await p.evaluate(()=>document.querySelector('[data-cid="bbva"] [data-pagosig="bbva"]').checked)&&(await sub('bbva','.fi-pagar')||'').indexOf(lang?'Dec 21':'21 de diciembre')>=0,await sub('bbva','.fi-pagar'));
  /* Se desmarca */
  await abrirCfg();
  await p.click('[data-cid="bbva"] label.cpsig');await p.waitForTimeout(400);
  T(lang+' desmarcada: vuelve a lo anterior y se borra del dato',/(noviembre|Nov)/.test(await sub('bbva','.fi-pagar'))&&(await guardado())===null||JSON.stringify(await guardado())==='{}',[await sub('bbva','.fi-pagar'),await guardado()]);
  T(lang+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);
  await c.close();}
 await b.close();console.log(`t167: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})();
