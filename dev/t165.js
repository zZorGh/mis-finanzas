// t165: al pagar una tarjeta por completo, la ficha «Por pagar» muestra «¡Pago listo!» con un check (9 dic. 2026). Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const C=(c,m,f)=>({c,m,f,k:'',src:'',card:'',cur:'',t:''});
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 S['2026'][10].bbva=[C('Mochila',50,'8-nov')];return S;};
(async()=>{const b=await chromium.launch();
 for(const lang of ['','en']){
  const c=await b.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3,corteDia:{bbva:20},pagoDia:{bbva:15},credito:{bbva:5000}}}),K,lang]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on#noviembre');await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);
  await p.click('[data-mtab="tar"]');await p.waitForTimeout(300);
  T(lang+' antes de pagar no hay «Pago listo»',!(await p.$('[data-cid="bbva"] .fi-done')));
  await p.click('[data-cid="bbva"] .fi-pay');await p.waitForSelector('#sheet');await p.waitForTimeout(250);
  await p.click('#ssrc [data-src="liq:0"]');await p.click('#sheet [data-s="save"]');await p.waitForTimeout(700);
  const d=await p.evaluate(()=>{const e=document.querySelector('[data-cid="bbva"] .fi-done');if(!e)return null;const r=e.getBoundingClientRect(),s=e.querySelector('svg').getBoundingClientRect();return{t:e.textContent.trim(),h:r.height,w:r.width,svg:s.width,bg:getComputedStyle(e).backgroundColor,pay:!!document.querySelector('[data-cid="bbva"] .fi-pay')};});
  T(lang+' tras pagar aparece el aviso de 44 px con check',!!d&&d.h>=44&&d.svg>0&&!d.pay&&d.t===(lang?'Payment done!':'¡Pago listo!'),d);
  T(lang+' sin errores ni desborde',!p.errs.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.errs);
  await c.close();}
 await b.close();console.log(`t165: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})();
