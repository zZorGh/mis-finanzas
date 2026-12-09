// t166: fichas-resumen de Ingresos, Gastos fijos y cotidianos (9 dic. 2026). Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const R=(c,m,f,k)=>({c,m,f,k:k||'',src:'',card:'',cur:'',t:''});
const mes=()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]});
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},mes);
 S['2026'][9].fij=[R('Alquiler',1000,'2-oct','Necesidad')];S['2026'][9].ing=[R('Sueldo',4000,'3-oct')];
 S['2026'][10].fij=[R('Alquiler',1200,'2-nov','Necesidad'),R('Gimnasio',100,'4-nov','Deseo')];S['2026'][10].ing=[R('Sueldo',5000,'3-nov')];return S;};
(async()=>{const b=await chromium.launch();
 for(const lang of ['','en']){
  const c=await b.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3}}),K,lang]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on#noviembre');await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);
  await p.click('[data-mtab="mov"]');await p.waitForTimeout(300);
  const f=await p.evaluate(()=>{const g=s=>{const e=document.querySelector('#mvs-'+s);return e?{t:e.innerText.replace(/\s+/g,' '),chip:(e.querySelector('.fi-chip')||{}).className,stack:e.querySelectorAll('.fi-stack i').length,vis:e.getBoundingClientRect().height>0}:null;};return{ing:g('ing'),fij:g('fij'),hor:g('hor'),tot:getComputedStyle(document.querySelector('[data-cid="fij"]>.tot')).display};});
  T(lang+' ficha de ingresos: total y +25% bueno',!!f.ing&&f.ing.t.includes('5,000.00')&&/ok up/.test(f.ing.chip||''),f.ing);
  T(lang+' ficha de fijos: total, +30% malo y 2 grupos',!!f.fij&&f.fij.t.includes('1,300.00')&&/bad up/.test(f.fij.chip||'')&&f.fij.stack===2,f.fij);
  T(lang+' sin gastos cotidianos: ficha sin barra ni chip',!!f.hor&&f.hor.stack===0&&!f.hor.chip,f.hor);
  T(lang+' el «Total» de abajo se oculta',f.tot==='none',f.tot);
  T(lang+' textos en el idioma',lang?/This month/.test(f.fij.t)&&/vs last month/.test(f.fij.t)&&/Needs/.test(f.fij.t)&&/2 transactions/.test(f.fij.t):/Este mes/.test(f.fij.t)&&/vs mes pasado/.test(f.fij.t)&&/Necesidades/.test(f.fij.t),f.fij&&f.fij.t);
  await p.click('[data-cid="fij"] .fold-t').catch(()=>{});await p.waitForTimeout(250);
  T(lang+' plegada, la ficha sigue visible',await p.evaluate(()=>document.querySelector('#mvs-fij').getBoundingClientRect().height>0));
  T(lang+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);
  await c.close();}
 await b.close();console.log(`t166: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})();
