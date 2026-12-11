// t168: cuenta de ahorro en dólares (11 dic. 2026). El monto grande va en la moneda principal de la cuenta aunque tenga algo en soles,
// y al depositar o ajustar una cuenta en dólares el formulario arranca en dólares (antes arrancaba en soles y mezclaba monedas). Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const R=(c,m,f,cur)=>({c,m,f,k:'',src:'',card:'',cur:cur||'',t:''});
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 const d=S['2026'][11];d.tc={'$':3.5};d.aho=[R('Global66',200,'1-dic','$'),R('Global66',140,'2-dic'),R('Efectiva',50,'1-dic'),R('Solo dolares',100,'1-dic','$')];return S;};
(async()=>{const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:430,height:1000},isMobile:true,hasTouch:true});await c.clock.setFixedTime(new Date('2026-12-09T12:00:00-05:00'));
 await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
 await c.addInitScript(([d,k])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3,monedas:['$']}}),K]);
 const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.goto(U+'?tabs=on#diciembre');await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);await p.click('[data-mtab="aho"]');await p.waitForTimeout(400);
 const big=n=>p.evaluate(nm=>{const a=[...document.querySelectorAll('.aacct')].find(x=>x.querySelector('.aa-n')&&x.querySelector('.aa-n').textContent.trim()===nm);return a?{v:a.querySelector('.aa-v').textContent.replace(/\s+/g,' ').trim(),fx:(a.querySelector('.aa-fx')||{}).textContent||''}:null;},n);
 const g=await big('Global66'),e=await big('Efectiva'),s=await big('Solo dolares');
 T('mixta con más dólares: el monto grande va en dólares (200 + 140/3.5 = $240.00)',g&&g.v==='$ 240.00',g);
 T('mixta: debajo sale el valor en soles, el desglose y el cambio',g&&/≈ S\/ 840\.00/.test(g.fx)&&/\$ 200\.00 \+ S\/ 140\.00/.test(g.fx)&&/1 \$ = S\/ 3\.5/.test(g.fx),g);
 T('cuenta en soles sigue en soles',e&&e.v==='S/ 50.00'&&e.fx==='',e);
 T('cuenta solo en dólares igual que antes',s&&s.v==='$ 100.00'&&/≈ S\/ 350\.00/.test(s.fx),s);
 /* Depositar en la cuenta en dólares: el formulario arranca en dólares */
 const abre=async(nm,act)=>{await p.evaluate(([n,a])=>{const x=[...document.querySelectorAll('.aacct')].find(y=>y.querySelector('.aa-n').textContent.trim()===n);x.querySelector('[data-act="'+a+'"]').click();},[nm,act]);await p.waitForTimeout(400);};
 const cur=()=>p.evaluate(()=>document.getElementById('scur').textContent.trim());
 await abre('Global66','adep');
 T('depositar en Global66: el monto arranca en $',(await cur())==='$',await cur());
 await p.fill('#sa','10');await p.click('[data-s="save"]');await p.waitForTimeout(500);
 const filas=await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k));return d.S['2026'][11].aho.filter(r=>r.c==='Global66').map(r=>[r.m,r.cur||'S/']);},K);
 T('el depósito se guardó en dólares (no entró soles nuevos)',JSON.stringify(filas)==='[[200,"$"],[140,"S/"],[10,"$"]]',filas);
 const g2=await big('Global66');T('el saldo grande subió a $ 250.00',g2&&g2.v==='$ 250.00',g2);
 /* Cambiar la moneda a mano se respeta */
 await abre('Global66','adep');await p.click('#scur');await p.waitForTimeout(200);
 T('se puede cambiar a soles a mano y se queda',(await cur())==='S/',await cur());
 await p.fill('#sa','35');await p.click('[data-s="save"]');await p.waitForTimeout(500);
 const f2=await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k));return d.S['2026'][11].aho.filter(r=>r.c==='Global66').pop();},K);
 T('lo escrito en soles se guarda en soles',f2&&f2.m===35&&!f2.cur,f2);
 /* Ajustar saldo en dólares */
 await abre('Global66','aadj');
 T('ajustar saldo en Global66: arranca en $',(await cur())==='$',await cur());
 await p.click('[data-s="close"]');await p.waitForTimeout(300);
 /* Cuenta en soles: arranca en soles */
 await abre('Efectiva','adep');
 T('depositar en una cuenta en soles: arranca en S/',(await cur())==='S/',await cur());
 T('sin errores de JavaScript',p.errs.length===0,p.errs);
 await b.close();console.log(bad?'t168: '+bad+' FALLAS de '+(ok+bad):'t168 bien · '+ok+' comprobaciones');process.exit(bad?1:0);})();
