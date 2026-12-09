// t162: ahorros e inversiones en fichas (8 dic. 2026). Cada cuenta muestra su saldo en grande, lo que se movió en el mes, qué parte
// es del total (no un avance de meta: las metas no van por cuenta) y sus acciones como botones; los movimientos quedan plegados
// y siguen abiertos si la persona los abrió. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const C=(c,m,f,x)=>Object.assign({c,m,f,k:'',src:'',card:'',cur:'',t:''},x);
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 const a=S['2026'];a[10].aho=[C('Banco uno',750,'3-nov'),C('Alcancía',250,'4-nov')];a[11].aho=[C('Banco uno',200,'5-dic')];
 a[11].inv=[C('Fondo prueba',400,'6-dic')];return S;};
(async()=>{const b=await chromium.launch();
 const abre=async o=>{o=o||{};const c=await b.newContext({viewport:{width:o.w||1280,height:900}});await c.clock.setFixedTime(new Date('2026-12-08T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3}}),K,o.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'#diciembre');await p.waitForSelector('[data-cid="aho"] .aacct',{state:'attached'});await p.waitForTimeout(500);return p;};
 const fichas=(p,cid)=>p.evaluate(c=>[...document.querySelectorAll('[data-cid="'+c+'"] .aacct')].map(e=>e.textContent.replace(/\s+/g,' ')),cid);
 for(const w of [390,1280]){const p=await abre({w});const a=await fichas(p,'aho'),i=await fichas(p,'inv');
  T(w+' cada cuenta tiene su ficha con saldo y parte del total',a.length===2&&/Banco uno.*S\/ 950\.00.*79% de tu ahorro/.test(a[0])&&/Alcancía.*S\/ 250\.00.*21% de tu ahorro/.test(a[1]),a);
  T(w+' dice lo movido en el mes solo donde hubo movimiento',/En el mes: \+S\/ 200\.00/.test(a[0])&&!/En el mes/.test(a[1]),a);
  T(w+' una sola inversión: sin barra de reparto',i.length===1&&/En el mes: \+S\/ 400\.00/.test(i[0])&&!/% de tus inversiones/.test(i[0]),i);
  const mov=()=>p.evaluate(()=>['aho','inv'].map(c=>{const d=document.querySelector('[data-cid="'+c+'"] details.cmovs');return d?[d.open,d.querySelector('summary').textContent]:null;}));
  T(w+' los movimientos quedan plegados con su cuenta',JSON.stringify(await mov())===JSON.stringify([[false,'Ver 1 movimiento'],[false,'Ver 1 movimiento']]),await mov());
  await p.click('[data-cid="aho"] details.cmovs>summary');await p.waitForTimeout(150);await p.click('[data-cid="aho"] [data-edit="aho"]');await p.waitForSelector('#sheet');await p.keyboard.press('Escape');
  await p.evaluate(()=>{location.hash='#noviembre';});await p.waitForTimeout(300);await p.evaluate(()=>{location.hash='#diciembre';});await p.waitForTimeout(400);
  T(w+' lo abierto sigue abierto al volver a dibujar',(await mov())[0][0]===true,await mov());
  await p.click('[data-cid="aho"] [data-act="aren"]');const r=await p.evaluate(()=>{const e=document.querySelector('[data-cid="aho"] .aa-ren');const c=e&&e.closest('.aacct').getBoundingClientRect(),x=e&&e.getBoundingClientRect();return e?[x.width>c.width*.4,x.right<=c.right]:null;});
  T(w+' cambiar nombre: la casilla cabe en la ficha',JSON.stringify(r)==='[true,true]',r);
  T(w+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);await p.context().close();}
 {const p=await abre({lang:'en'});const a=(await fichas(p,'aho')).join(' ');T('inglés',/This month: \+S\/ 200\.00/.test(a)&&/79% of your savings/.test(a)&&!/de tu ahorro|En el mes/.test(a)&&await p.evaluate(()=>/See 1 entry/.test(document.querySelector('[data-cid="aho"] details.cmovs summary').textContent)),a);T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t162: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})();
