// t156: CSP sin 'unsafe-inline' en scripts (4 dic. 2026) ni en bloques <style> (ADR-047). Recorre pantallas, ventanas y botones con la CSP real (wrap-repo la lleva
// en la cabecera) y falla si la app viola su propia política; un script inyectado en la página ya no se ejecuta. Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');const csp=require('./csp.js');
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8');
const demo=JSON.parse(fs.readFileSync(__dirname+'/demo.json','utf8'));const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
// Las tres páginas y el esqueleto de pruebas tienen huellas al día y nada de 'unsafe-inline' en scripts
for(const f of ['../index.html','../inicio/index.html','../legal.html','wrap-repo.html']){const e=csp.revisar(fs.readFileSync(__dirname+'/'+f,'utf8'));T(f+': CSP con huellas al día',!e.length,e);}
(async()=>{
 const b=await chromium.launch();
 for(const [w,q] of [[1280,''],[390,'?tabs=on']]){
  const c=await b.newContext({viewport:{width:w,height:900},hasTouch:w<700,isMobile:w<700});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127.0.0.1:8765/'))return r.continue();if(/chart/i.test(u))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await c.addInitScript(([d,k])=>{window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.effectiveDirective+' '+(e.blockedURI||'')+' '+(e.sourceFile||'')+':'+(e.lineNumber||'')));
   if(sessionStorage.getItem('__s'))return;sessionStorage.setItem('__s','1');localStorage.setItem(k,d);localStorage.setItem(k+'-instalar','1');},[JSON.stringify({v:1,S:demo.S,cfg:Object.assign({},demo.cfg,{onb:1})}),K]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',d=>d.dismiss());
  const viol=new Set(),mira=async donde=>{(await p.evaluate(()=>window.__csp.splice(0))).forEach(v=>viol.add(v+' @'+donde));};
  const clic=async s=>{const l=p.locator(s).first();if(await l.count()){await l.click({timeout:1500,force:true}).catch(()=>{});await p.waitForTimeout(200);}};
  for(const h of ['#noviembre','#resumen','#ajustes','#capturar','#diciembre']){
   await p.goto(U+q+h);await p.waitForTimeout(700);
   for(let y=0;y<9000;y+=900){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(30);}await mira(h);
   T(w+' '+h+': la app arrancó',await p.locator('#app').count()===1&&(await p.locator('#app').innerText()).length>50);
   for(const s of ['#fab','.caplink','[data-act="rep"]','[data-act="cuad"]','[data-act="hist"]','#bq']){await clic(s);await mira(h+' '+s);await p.keyboard.press('Escape');await p.waitForTimeout(100);}
   for(const bt of await p.locator('#app [data-act]').evaluateAll(a=>[...new Set(a.map(x=>x.dataset.act))])){if(/del|rm|quitar|borr|salir|bk-|load|push|wipe/i.test(bt))continue;await clic('#app [data-act="'+bt+'"]');await mira(h+' act:'+bt);await p.keyboard.press('Escape');await p.waitForTimeout(80);}
  }
  T(w+' la app no viola su propia CSP',viol.size===0,[...viol].slice(0,8));
  // Un script inyectado (lo que haría un ataque XSS) ya no se ejecuta
  const inj=await p.evaluate(async()=>{window.__inl=0;const s=document.createElement('script');s.textContent='window.__inl=1';document.body.appendChild(s);
   const d=document.createElement('div');d.innerHTML='<img src="data:," onerror="window.__inl=2">';document.body.appendChild(d);await new Promise(r=>setTimeout(r,300));return{v:window.__inl,n:window.__csp.length};});
  T(w+' un script o un onerror inyectado no corre',inj.v===0&&inj.n>=1,inj);
  // Un bloque <style> inyectado no se aplica (style-src-elem con huellas, ADR-047); un style="…" sí, porque la app los arma por cientos
  const est=await p.evaluate(async()=>{const d=document.createElement('div');d.id='__e';d.textContent='x';document.body.appendChild(d);
   const h=document.createElement('div');h.innerHTML='<style>#__e{width:123px!important}</style><i id="__a" style="width:77px;display:block">y</i>';document.body.appendChild(h);
   await new Promise(r=>setTimeout(r,200));return{blq:getComputedStyle(d).width==='123px',attr:getComputedStyle(document.getElementById('__a')).width==='77px'};});
  T(w+' un <style> inyectado no se aplica',!est.blq,est);T(w+' un style="…" sigue funcionando',est.attr,est);
  T(w+' sin errores de JavaScript',!p.errs.length,[...new Set(p.errs)].slice(0,4));await c.close();}
 console.log(`t156: ${ok} bien, ${bad} mal`);await b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
