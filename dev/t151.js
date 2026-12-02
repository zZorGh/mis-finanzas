// t151: «Personalizar»: un clic ya no sube la pantalla ni navega; las tarjetas se mueven con arrastre fluido, con teclado y desde ⚙; el orden no pierde
// las tarjetas que ese mes no existen; y hay una flecha para volver arriba. Cuenta de ejemplo (demo.json).
const {chromium}=require('playwright');const fs=require('fs');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8'),demo=fs.readFileSync(__dirname+'/demo.json','utf8');
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
(async()=>{const b=await chromium.launch();
 const abre=async(h,x)=>{x=x||{};const w=x.w||1366,m=w<700,c=await b.newContext({viewport:{width:w,height:x.h||800},hasTouch:m,isMobile:m});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await c.addInitScript(([d,k,l,lay])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);if(lay)localStorage.setItem(k+'-layout',lay);localStorage.setItem(k,d);},[demo,K,x.lang||'',x.lay||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on'+h);await p.waitForSelector('#board');await p.waitForTimeout(700);return p;};
 const sy=p=>p.evaluate(()=>Math.round(scrollY));
 // 1. Un clic en el mes no sube la pantalla (antes subía el alto del encabezado cada vez), tampoco sin Personalizar
 for(const w of [390,1366]){const p=await abre('#noviembre',{w});await p.evaluate(()=>scrollTo(0,1400));await p.waitForTimeout(300);const y0=await sy(p);
  const bb=await p.locator('#board .bcard[data-cid="'+(w<700?'ing':'fij')+'"]').boundingBox();const cl=bb&&bb.y>0&&bb.y<700;
  await p.mouse.click(cl?bb.x+bb.width/2:200,cl?bb.y+8:300);await p.waitForTimeout(300);
  T(w+' un clic en el mes no mueve la pantalla',(await sy(p))===y0||Math.abs((await sy(p))-y0)<2,[y0,await sy(p)]);
  T(w+' pero las pestañas del mes siguen funcionando',w>=700||await p.evaluate(()=>{const t=document.querySelector('#mtabs [data-mtab="mov"]');if(!t)return false;t.click();return document.getElementById('app').dataset.mtab==='mov';}));await p.context().close();}
 // 2. En «Personalizar», un clic en cualquier tarjeta no navega, no abre nada ni mueve la pantalla
 for(const [h,w] of [['#resumen',1366],['#noviembre',1366],['#noviembre',390],['#resumen',390]]){
  const p=await abre(h,{w});await p.click('#ed');await p.waitForTimeout(500);
  const ids=await p.evaluate(()=>[...document.querySelectorAll('#board .bcard')].filter(c=>c.offsetParent).map(c=>c.dataset.cid));const mal=[];
  for(const id of ids){const loc=p.locator('#board .bcard[data-cid="'+id+'"]');await loc.scrollIntoViewIfNeeded();await p.waitForTimeout(80);const bb=await loc.boundingBox();if(!bb)continue;
   const a={y:await sy(p),h:await p.evaluate(()=>location.hash)};await p.mouse.click(bb.x+bb.width/2,bb.y+Math.min(bb.height-10,bb.height/2));await p.waitForTimeout(220);
   const d={y:await sy(p),h:await p.evaluate(()=>location.hash),s:await p.evaluate(()=>!!document.getElementById('sheet')||!!document.getElementById('cpanel'))};
   if(d.y!==a.y||d.h!==a.h||d.s)mal.push([id,a,d]);}
  T('Personalizar '+h+' '+w+': ningún clic en las tarjetas navega, abre algo o sube la pantalla ('+ids.length+')',!mal.length,mal.slice(0,3));
  T('Personalizar '+h+' '+w+': el contenido de las tarjetas no se puede tabular',await p.evaluate(()=>![...document.querySelectorAll('#board .bcard')].some(c=>[...c.children].some(ch=>!ch.classList.contains('ctb')&&!ch.classList.contains('rz')&&!ch.inert))));
  T('Personalizar '+h+' '+w+': mover y configurar siguen a mano',await p.locator('#board .bcard .ctb [data-drag]').count()>=5&&await p.locator('#board .bcard .ctb [data-cfgcard]').count()>=5);
  await p.click('#ldone');await p.waitForTimeout(300);
  T('al terminar, las tarjetas vuelven a responder',await p.evaluate(()=>![...document.querySelectorAll('#board .bcard')].some(c=>[...c.children].some(ch=>ch.inert))));
  T('sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t151: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
