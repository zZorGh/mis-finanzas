// t163: ayuda para quien empieza (8 dic. 2026). Botones «?» junto a las palabras difíciles (explicación corta con ejemplo, se cierra con
// Escape y devuelve el foco) y recorrido guiado de 5 paradas (desde la bienvenida y desde Ajustes; se puede saltar). Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const C=(c,m,f,x)=>Object.assign({c,m,f,k:'',src:'',card:'',cur:'',t:''},x);
const datos=vacio=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:vacio?0:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 if(!vacio){const a=S['2026'];a[10].aho=[C('Banco uno',750,'3-nov'),C('Alcancía',250,'4-nov')];a[10].bbva=[C('Mercado',270,'8-nov')];}return S;};
(async()=>{const b=await chromium.launch();
 const abre=async o=>{o=o||{};const c=await b.newContext({viewport:{width:o.w||1280,height:o.h||900},isMobile:(o.w||1280)<500,hasTouch:(o.w||1280)<500});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(o.vacio),cfg:{onb:1,ahoV:3}}),K,o.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+(o.hash||'#noviembre'));await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);return p;};
 // «?»
 {const p=await abre({w:390,hash:'?tabs=on#noviembre'});
  const ids=await p.evaluate(()=>[...new Set([...document.querySelectorAll('.qh')].map(b=>b.dataset.ayuda))].sort());
  T('hay «?» en línea de crédito, fijos, cotidianos, presupuesto, disponible y ahorro (TREA)',['disp','fij','hor','linea','pre','trea'].every(x=>ids.includes(x)),ids);
  T('cada «?» mide al menos 44 px',await p.evaluate(()=>[...document.querySelectorAll('.qh')].filter(b=>b.getClientRects().length).every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44;})));
  await p.click('.qh[data-ayuda="disp"]');await p.waitForSelector('#ayuda');
  const t=await p.innerText('#ayuda');
  T('explica con palabras simples y con ejemplo',/Tienes disponible/.test(t)&&/Yape, Plin y efectivo/.test(t)&&/tarjeta/.test(t),t);
  T('el foco va al botón «Entendido»',await p.evaluate(()=>document.activeElement&&/Entendido/.test(document.activeElement.textContent)));
  await p.keyboard.press('n');await p.waitForTimeout(200);T('con la ayuda abierta el atajo «n» no abre el registro',!(await p.$('#sheet')));
  await p.keyboard.press('Escape');await p.waitForTimeout(200);
  T('Escape la cierra y devuelve el foco al «?»',!(await p.$('#ayuda'))&&await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.ayuda==='disp'));
  await p.click('[data-mtab="tar"]');await p.click('.qh[data-ayuda="linea"]:visible');await p.waitForSelector('#ayuda');await p.click('#ayudabg',{position:{x:5,y:5}});await p.waitForTimeout(150);T('tocar fuera la cierra',!(await p.$('#ayuda')));
  T('sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 // recorrido en celular
 {const p=await abre({w:390,hash:'?tabs=on#ajustes'});
  await p.click('[data-tour]');await p.waitForSelector('#tourc');
  const info=()=>p.evaluate(()=>{const c=document.getElementById('tourc'),h=document.getElementById('tourhl');return{t:c?c.querySelector('.tr-t').textContent:'',n:c?c.querySelector('.tr-n').textContent:'',hl:!!h&&!h.hidden,vis:h?(()=>{const r=h.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight;})():false,btn:c?c.querySelector('.b.p').textContent:''};});
  const vistos=[];
  for(let i=0;i<5;i++){await p.waitForTimeout(500);const x=await info();vistos.push(x);if(i<4)await p.click('[data-tr="sig"]');}
  T('cinco paradas, en orden',vistos.map(x=>x.t).join('|')==='Lo que tienes hoy|Anota en segundos|Tus tarjetas|Tus ahorros|El año completo',vistos.map(x=>x.t));
  T('cada parada resalta algo visible y dice «n de 5»',vistos.every((x,i)=>x.hl&&x.vis&&x.n===(i+1)+' de 5'),vistos);
  T('la última dice «Terminar»',vistos[4].btn==='Terminar');
  await p.click('[data-tr="atras"]');await p.waitForTimeout(300);T('«Atrás» vuelve a la parada anterior',(await info()).t==='Tus ahorros');
  await p.click('[data-tr="sig"]');await p.waitForTimeout(300);await p.click('[data-tr="sig"]');await p.waitForTimeout(300);
  T('«Terminar» cierra el recorrido',!(await p.$('#tour'))&&!(await p.$('#tourc')));
  T('y deja la pestaña que tenías',await p.evaluate(()=>localStorage.getItem('mis-finanzas-prototipo-v1-tab')==='resumen'||localStorage.getItem('mis-finanzas-prototipo-v1-tab')===null));
  await p.evaluate(()=>{location.hash='#ajustes';});await p.waitForSelector('[data-tour]');await p.click('[data-tour]');await p.waitForSelector('#tourc');await p.keyboard.press('Escape');await p.waitForTimeout(200);T('Escape lo cierra',!(await p.$('#tourc')));
  T('sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 // escritorio: hay botón de registrar y tarjetas a la vista
 {const p=await abre({w:1280,hash:'#ajustes'});await p.click('[data-tour]');await p.waitForSelector('#tourc');await p.waitForTimeout(500);
  const t=[];for(let i=0;i<5;i++){await p.waitForTimeout(400);t.push(await p.evaluate(()=>{const h=document.getElementById('tourhl'),c=document.getElementById('tourc');const r=h.getBoundingClientRect(),q=c.getBoundingClientRect();return !h.hidden&&r.width>0&&r.top<innerHeight&&r.bottom>0&&!(r.top<q.bottom&&r.bottom>q.top&&r.left<q.right&&r.right>q.left&&r.height<q.height);}));if(i<4)await p.click('[data-tr="sig"]');}
  T('en escritorio también se resalta cada parada',t.every(Boolean),t);await p.context().close();}
 // bienvenida (cuenta vacía)
 {const p=await abre({w:390,vacio:1,hash:'#resumen'});const ok0=await p.$('.ini-tour [data-tour]');T('la bienvenida ofrece el recorrido',!!ok0);
  if(ok0){await p.click('.ini-tour [data-tour]');await p.waitForSelector('#tourc',{timeout:6000}).catch(()=>{});T('y lo inicia',!!(await p.$('#tourc')));}
  T('sin errores',!p.errs.length,p.errs);await p.context().close();}
 // inglés
 {const p=await abre({w:390,lang:'en',hash:'?tabs=on#noviembre'});
  await p.click('[data-mtab="tar"]');await p.click('.qh[data-ayuda="linea"]:visible');await p.waitForSelector('#ayuda');const t=await p.innerText('#ayuda');
  T('«?» en inglés',/Credit line/.test(t)&&/most the bank lets you spend/.test(t)&&/Got it/.test(t)&&!/Línea de crédito/.test(t),t);await p.keyboard.press('Escape');
  await p.evaluate(()=>location.hash='#ajustes');await p.waitForTimeout(500);await p.click('[data-tour]');await p.waitForSelector('#tourc');await p.waitForTimeout(400);
  const e=await p.innerText('#tourc');T('recorrido en inglés',/1 of 5/.test(e)&&/What you have today/.test(e)&&/Next/.test(e)&&/Skip/.test(e)&&!/Siguiente|Saltar/.test(e),e);
  T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t163: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})();
