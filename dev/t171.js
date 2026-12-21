// t171: «La tira» (ADR-050): en celular el total y las cuentas van juntos; con animaciones, el gasto recién anotado sale impreso con su sello. Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8');
const demo=JSON.parse(fs.readFileSync(__dirname+'/demo.json','utf8'));const K='mis-finanzas-prototipo-v1';
let ok=0,bad=0;const T=(n,c)=>{c?ok++:(bad++,console.log('FALLA',n));};
(async()=>{
 const b=await chromium.launch();
 const abre=async(motion,skin,w)=>{
  const c=await b.newContext({viewport:{width:w,height:844},isMobile:w<500,hasTouch:w<500,reducedMotion:motion});
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127.0.0.1:8765'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await c.addInitScript(([d,k,s])=>{if(sessionStorage.getItem('__s'))return;sessionStorage.setItem('__s','1');localStorage.setItem(k,d);localStorage.setItem(k+'-skin',s);localStorage.setItem(k+'-instalar','1');},[JSON.stringify({v:1,S:demo.S,cfg:Object.assign({},demo.cfg,{onb:1,tcAuto:false})}),K,skin]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/wrap-repo.html?tabs=on#noviembre');await p.waitForSelector('.hero.with-liq');await p.waitForTimeout(400);return p;};
 const caja=(p,s)=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom};},s);
 const gasta=async p=>{await p.locator('#fab,.caplink').filter({visible:true}).first().click();await p.fill('#sa','18');await p.fill('#sd','X-taxi');await p.click('#ssrc [data-src="liq:0"]');await p.click('#sheet .sact button.p');};
 const total=p=>p.locator('#hL').innerText();
 for(const w of [390,1366]){
  const p=await abre('no-preference','cuadre',w);
  await p.waitForTimeout(2500);
  if(w<900){const t=await caja(p,'.tnum'),l=await caja(p,'.hero .liq'),h=await caja(p,'.hbud');
   T('celular: las cuentas van justo bajo el total y antes del presupuesto',Math.abs(l.top-t.bottom)<2&&h.top>l.bottom-1);
   for(const a of [375,360]){await p.setViewportSize({width:a,height:844});T(a+': «Mover», «Cuadrar» y «Editar» van en una fila',await p.evaluate(()=>{const b=[...document.querySelectorAll('.hero .liq-bt button')];return b.length>=2&&b.every(x=>Math.abs(x.getBoundingClientRect().top-b[0].getBoundingClientRect().top)<2)&&document.documentElement.scrollWidth<=innerWidth;}));}
   await p.setViewportSize({width:w,height:844});}
  T(w+': el contador se retira y el total queda visible',await p.locator('.odo').count()===0&&await p.locator('#hL').evaluate(e=>getComputedStyle(e).opacity)==='1');
  const antes=await total(p);await gasta(p);await p.waitForTimeout(150);
  T(w+': el total final está de inmediato',(await total(p))!==antes&&/760\.00/.test(await total(p)));
  T(w+': línea impresa fuera de la lista de cuentas',await p.locator('.tira-linea').count()===1&&/X-taxi/.test(await p.locator('.tira-linea').innerText())&&await p.locator('.liq-list .tira-linea').count()===0);
  T(w+': sello Anotado',(await p.locator('.tira-sello').innerText()).toLowerCase()==='anotado');
  await p.waitForTimeout(2800);
  T(w+': después no queda contador',await p.locator('.odo').count()===0);
  T(w+': sin errores',p.errs.length===0);await p.context().close();
 }
 for(const [motion,skin,n] of [['reduce','cuadre','reducir movimiento'],['no-preference','escalon','Escalón']]){
  const p=await abre(motion,skin,390);await gasta(p);await p.waitForTimeout(300);
  T(n+': sin adornos',await p.locator('.odo,.tira-linea,.tira-sello').count()===0&&/760\.00/.test(await total(p)));await p.context().close();
 }
 await b.close();console.log(ok+' ok, '+bad+' fallas');process.exit(bad?1:0);
})();
