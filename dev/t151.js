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
 // 3. Arrastrar de verdad (con el ratón): se ve dónde caerá, el orden NO cambia hasta soltar, y al soltar cambia una sola vez, se guarda y sobrevive a recargar
 {const p=await abre('#noviembre');await p.click('#ed');await p.waitForTimeout(400);
  const ord=()=>p.evaluate(()=>[...document.querySelectorAll('#board .bcard')].filter(c=>!c.hidden).map(c=>c.dataset.cid));
  const o0=await ord();const grip=p.locator('#board .bcard[data-cid="hor"] [data-drag]');await grip.scrollIntoViewIfNeeded();const g=await grip.boundingBox();
  await p.mouse.move(g.x+16,g.y+16);await p.mouse.down();
  const d=await p.locator('#board .bcard[data-cid="ing"]').boundingBox();
  await p.mouse.move(d.x+d.width/2,d.y+d.height/2,{steps:10});await p.mouse.move(d.x+d.width*.15,d.y+d.height/2,{steps:6});await p.waitForTimeout(300);
  T('al arrastrar aparece el fantasma con el nombre y la tarjeta queda como hueco',await p.evaluate(()=>{const f=document.querySelector('.dghost');return !!f&&/Gastos cotidianos|hor/i.test(f.textContent)&&!!document.querySelector('.bcard.dragging[data-cid="hor"]');}));
  T('se ve un cuadro punteado con el destino',await p.locator('.dropslot:not([hidden])').count()===1);
  T('mientras se arrastra el orden NO cambia (la cuadrícula no se mueve bajo el puntero)',(await ord()).join()===o0.join());
  let cambios=0;const obs=p.evaluate(()=>{window.__c=0;new MutationObserver(r=>{window.__c+=r.length;}).observe(document.getElementById('board'),{childList:true});});await obs;
  await p.mouse.up();await p.waitForTimeout(500);
  const o1=await ord();T('al soltar cambia de lugar',o1.indexOf('hor')<o1.indexOf('ing')&&o1.join()!==o0.join(),[o0.slice(3,8),o1.slice(3,8)]);
  T('y se movió una sola vez',await p.evaluate(()=>window.__c)<=2,await p.evaluate(()=>window.__c));
  T('al soltar se quita el fantasma, el cuadro y el hueco',await p.evaluate(()=>!document.querySelector('.dghost')&&!document.querySelector('.dropslot')&&!document.querySelector('.bcard.dragging')&&!document.body.classList.contains('arrastrando')));
  const lay=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-layout')).mes.order,K);T('el orden queda guardado completo',lay.join()===o1.join(),lay);
  T('lo dice a quien usa lector de pantalla',/Posición \d+ de \d+/.test(await p.locator('#vivo').innerText()),await p.locator('#vivo').innerText());
  await p.click('#ldone');await p.reload();await p.waitForSelector('#board');await p.waitForTimeout(600);
  const o2=await ord();T('y se conserva al recargar',o2.indexOf('hor')<o2.indexOf('ing'),o2.slice(3,8));await p.context().close();}
 // 3b. Escape cancela y no mueve nada; pointercancel tampoco
 for(const como of ['Escape','pointercancel']){const p=await abre('#noviembre');await p.click('#ed');await p.waitForTimeout(400);
  const ord=()=>p.evaluate(()=>[...document.querySelectorAll('#board .bcard')].filter(c=>!c.hidden).map(c=>c.dataset.cid).join());
  const o0=await ord();const grip=p.locator('#board .bcard[data-cid="hor"] [data-drag]');await grip.scrollIntoViewIfNeeded();const g=await grip.boundingBox();
  await p.mouse.move(g.x+16,g.y+16);await p.mouse.down();const d=await p.locator('#board .bcard[data-cid="ing"]').boundingBox();await p.mouse.move(d.x+d.width*.15,d.y+d.height/2,{steps:10});await p.waitForTimeout(250);
  T(como+': había un destino a la vista',await p.locator('.dropslot:not([hidden])').count()===1);
  if(como==='Escape')await p.keyboard.press('Escape');else await p.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true})));
  await p.waitForTimeout(300);T(como+': no se movió nada',(await ord())===o0);
  T(como+': se limpió el fantasma y el cuadro',await p.evaluate(()=>!document.querySelector('.dghost')&&!document.querySelector('.dropslot')&&!document.querySelector('.bcard.dragging')));
  await p.mouse.up();await p.waitForTimeout(200);T(como+': soltar después tampoco mueve',(await ord())===o0);
  T(como+': no se guardó un orden nuevo',await p.evaluate(k=>{const L=JSON.parse(localStorage.getItem(k+'-layout')||'{}');return !(L.mes&&L.mes.order&&L.mes.order.length);},K));await p.context().close();}
 // 3c. Cae donde el cuadro decía, con anchos mezclados (tercios, 7+5, ancho completo), en mes y Resumen, a 1366 y 1920
 for(const [h,w,alto,casos] of [['#noviembre',1366,1100,[['sem','fij',.2],['hor','pre',.8],['ing','pre',.2],['mk','bbva',.8],['eur','mc2',.2]]],['#noviembre',1920,1080,[['sem','fij',.2],['hor','pre',.8],['aho','mc2',.8]]],['#resumen',1366,1100,[['dga','r2',.2],['r5','r1',.8],['r7','rk',.2],['r4','rf',.8]]],['#resumen',1920,1080,[['dga','r2',.2],['r7','r1',.8]]]]){
  const p=await abre(h,{w,h:alto});await p.click('#ed');await p.waitForTimeout(500);await p.evaluate(()=>{const b=document.getElementById('board');scrollTo(0,b.getBoundingClientRect().top+scrollY-80);});await p.waitForTimeout(200);
  for(const [a,t2,lado] of casos){
   const rect=id=>p.locator('#board .bcard[data-cid="'+id+'"]').boundingBox();const ra=await rect(a),rt=await rect(t2);if(!ra||!rt){T(h+' '+w+': '+a+' → '+t2+' (no está a la vista)',false,[ra,rt]);continue;}
   const grip=p.locator('#board .bcard[data-cid="'+a+'"] [data-drag]');const g=await grip.boundingBox();const ancha=rt.width>=w*.8;
   const tx=ancha?rt.x+rt.width/2:rt.x+rt.width*lado,ty=ancha?rt.y+rt.height*lado:rt.y+rt.height/2;
   await p.mouse.move(g.x+16,g.y+16);await p.mouse.down();await p.mouse.move(tx,ty,{steps:8});await p.waitForTimeout(200);
   const sl=await p.locator('.dropslot:not([hidden])').boundingBox().catch(()=>null);
   await p.mouse.up();await p.waitForTimeout(450);const rf=await rect(a);
   T(h+' '+w+': '+a+' → '+t2+' cae donde decía el cuadro',!!sl&&Math.abs(sl.x-rf.x)<=3&&Math.abs(sl.y-rf.y)<=3&&Math.abs(sl.width-rf.width)<=3&&Math.abs(sl.height-rf.height)<=3,{sl,rf});}
  await p.context().close();}
 // 5. Teclado: el asa se mueve con las flechas, el foco no se pierde y se avisa; en el límite lo dice
 {const p=await abre('#noviembre');await p.click('#ed');await p.waitForTimeout(400);
  const ord=()=>p.evaluate(()=>[...document.querySelectorAll('#board .bcard')].filter(c=>!c.hidden).map(c=>c.dataset.cid));
  const o0=await ord(),i0=o0.indexOf('hor');await p.locator('#board .bcard[data-cid="hor"] [data-drag]').focus();await p.keyboard.press('ArrowUp');await p.waitForTimeout(250);
  const o1=await ord();T('flecha arriba mueve la tarjeta un lugar antes',o1.indexOf('hor')===i0-1,[i0,o1.indexOf('hor')]);
  T('el foco sigue en su asa',await p.evaluate(()=>document.activeElement&&document.activeElement.matches('[data-drag]')&&document.activeElement.closest('.bcard').dataset.cid==='hor'));
  T('se anuncia la posición',new RegExp('Posición '+(i0)+' de '+o1.length).test(await p.locator('#vivo').innerText()),await p.locator('#vivo').innerText());
  await p.keyboard.press('ArrowDown');await p.waitForTimeout(250);T('flecha abajo la devuelve',(await ord()).indexOf('hor')===i0);
  await p.locator('#board .bcard').first().locator('[data-drag]').focus();await p.keyboard.press('ArrowUp');await p.waitForTimeout(250);
  T('en la primera dice que ya es la primera',/Ya es la primera/.test(await p.locator('#vivo').innerText()));
  T('lo mismo vale con ArrowLeft/ArrowRight',await (async()=>{await p.locator('#board .bcard[data-cid="fij"] [data-drag]').focus();const a=(await ord()).indexOf('fij');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(200);return (await ord()).indexOf('fij')===a-1;})());
  await p.context().close();}
 // 6. Desde ⚙ también se puede mover (celular, sin arrastrar)
 for(const w of [1366,390]){const p=await abre('#noviembre',{w});await p.click('#ed');await p.waitForTimeout(400);
  const ord=()=>p.evaluate(()=>[...document.querySelectorAll('#board .bcard')].filter(c=>!c.hidden).map(c=>c.dataset.cid));
  const id=w<700?'dg':'hor',o0=await ord(),i0=o0.indexOf(id);const gear=p.locator('#board .bcard[data-cid="'+id+'"] [data-cfgcard]');await gear.scrollIntoViewIfNeeded();await gear.click();await p.waitForSelector('#cpanel');
  T(w+' ⚙ ofrece mover antes y después',await p.locator('#cpanel [data-pc="prev"]').count()===1&&await p.locator('#cpanel [data-pc="next"]').count()===1);
  await p.locator('#cpanel [data-pc="prev"]').click();await p.waitForTimeout(250);
  T(w+' «Mover antes» mueve la tarjeta y deja el panel abierto',(await ord()).indexOf(id)===i0-1&&await p.locator('#cpanel').count()===1,[i0,(await ord()).indexOf(id)]);
  await p.locator('#cpanel [data-pc="next"]').click();await p.waitForTimeout(250);T(w+' «Mover después» la devuelve',(await ord()).indexOf(id)===i0);
  const lay=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-layout')).mes.order.length,K);T(w+' y queda guardado',lay>=o0.length,lay);
  await p.context().close();}
 // 7. Cambiar el tamaño muestra cuánto va quedando
 {const p=await abre('#noviembre');await p.click('#ed');await p.waitForTimeout(400);
  const rz=p.locator('#board .bcard[data-cid="fij"] .rz');await rz.scrollIntoViewIfNeeded();const g=await rz.boundingBox();
  await p.mouse.move(g.x+14,g.y+14);await p.mouse.down();await p.mouse.move(g.x+160,g.y+14,{steps:8});await p.waitForTimeout(200);
  const et=await p.evaluate(()=>{const l=document.querySelector('.rzlabel');return l?l.textContent:null;});T('al cambiar el tamaño sale una etiqueta con el ancho',/ancho/i.test(et||''),et);
  await p.mouse.up();await p.waitForTimeout(200);T('y desaparece al soltar',await p.locator('.rzlabel').count()===0);
  T('el ancho se guardó',await p.evaluate(k=>{const L=JSON.parse(localStorage.getItem(k+'-layout'));return !!(L.mes&&L.mes.c&&L.mes.c.fij&&L.mes.c.fij.w);},K));await p.context().close();}
 // 8. El orden no pierde tarjetas que ese mes no existen
 {const lay=JSON.stringify({mes:{order:['mk','pre','zz_otro_mes','dg','sem','ing','fij','hor'],c:{}}});
  const p=await abre('#noviembre',{lay});await p.click('#ed');await p.waitForTimeout(400);
  const grip=p.locator('#board .bcard[data-cid="hor"] [data-drag]');await grip.scrollIntoViewIfNeeded();await grip.focus();await p.keyboard.press('ArrowUp');await p.waitForTimeout(250);
  const ord=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-layout')).mes.order,K);
  T('una tarjeta de otro mes conserva su lugar al reordenar',ord.indexOf('zz_otro_mes')===ord.indexOf('pre')+1,ord.slice(0,6));await p.context().close();}
 // 9. La barra de herramientas cabe en una tarjeta angosta y en el celular
 for(const w of [1366,390]){const p=await abre('#noviembre',{w});await p.click('#ed');await p.waitForTimeout(400);
  const mal=await p.evaluate(()=>[...document.querySelectorAll('#board .bcard')].filter(c=>c.offsetParent).filter(c=>{const t=c.querySelector('.ctb'),r=c.getBoundingClientRect(),b=t.getBoundingClientRect(),h=c.querySelector('.ttl');let tapa=false;if(h){const g=document.createRange();g.selectNodeContents(h);tapa=[...g.getClientRects()].some(q=>q.width>0&&q.right>b.left+1&&q.left<b.right&&q.top<b.bottom&&q.bottom>b.top);}return b.right>r.right+1||b.left<r.left||tapa;}).map(c=>c.dataset.cid));
  T(w+' los botones de cada tarjeta caben y no tapan el título',!mal.length,mal);
  T(w+' el asa mide al menos 32 px',(await p.locator('#board .bcard .ctb [data-drag]').first().boundingBox()).width>=32);await p.context().close();}
 // 10. Inglés
 {const p=await abre('#noviembre',{lang:'en'});await p.click('#ed');await p.waitForTimeout(400);
  T('inglés: la barra explica el teclado',/With the keyboard: focus/.test(await p.locator('.ebar').innerText()),await p.locator('.ebar').innerText());
  await p.locator('#board .bcard[data-cid="hor"] [data-drag]').focus();await p.keyboard.press('ArrowUp');await p.waitForTimeout(250);
  T('inglés: se anuncia «Position N of M»',/Position \d+ of \d+/.test(await p.locator('#vivo').innerText()),await p.locator('#vivo').innerText());
  await p.locator('#board .bcard[data-cid="hor"] [data-cfgcard]').click();await p.waitForSelector('#cpanel');
  T('inglés: botones de mover',/Move earlier/.test(await p.locator('#cpanel').innerText())&&/Move later/.test(await p.locator('#cpanel').innerText()),await p.locator('#cpanel').innerText());await p.context().close();}
 // 11. Flecha para volver arriba
 for(const [h,w] of [['#noviembre',1366],['#resumen',1366],['#noviembre',390],['#ajustes',390]]){
  const p=await abre(h,{w});await p.evaluate(()=>{const x=document.getElementById('toast');if(x)x.hidden=true;});const v=()=>p.evaluate(()=>{const b=document.getElementById('totop');return !!b&&!b.hidden&&getComputedStyle(b).display!=='none'&&getComputedStyle(b).opacity!=='0';});
  T(h+' '+w+': arriba del todo no se ve',!(await v()));
  await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(250);T(h+' '+w+': al bajar aparece',await v());
  const bb=await p.locator('#totop').boundingBox();T(h+' '+w+': mide al menos 44 px y está dentro de la pantalla',bb.width>=44&&bb.height>=44&&bb.x+bb.width<=w&&bb.y+bb.height<=(await p.evaluate(()=>innerHeight)),bb);
  if(w<700){const bn=await p.locator('#bnav').boundingBox();T(h+' '+w+': queda por encima de la barra de abajo',!bn||bb.y+bb.height<=bn.y,[bb,bn]);}
  T(h+' '+w+': es un botón con nombre',await p.locator('#totop').getAttribute('aria-label')==='Volver arriba'&&await p.evaluate(()=>document.getElementById('totop').parentElement===document.body));
  await p.locator('#totop').click();await p.waitForTimeout(1100);
  T(h+' '+w+': al tocarla sube al inicio y se esconde',(await sy(p))===0&&!(await v()),[await sy(p),await v()]);
  T(h+' '+w+': deja el foco en el contenido',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='app'));
  T('sin errores',!p.errs.length,p.errs);await p.context().close();}
 for(const [w,esperado] of [[390,false],[1366,true]]){const p=await abre('#noviembre',{w});await p.evaluate(()=>{const x=document.getElementById('toast');x.hidden=false;});await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(250);
  T(w+': con un aviso a la vista, la flecha '+(esperado?'sigue (no estorba)':'se aparta'),(await p.evaluate(()=>getComputedStyle(document.getElementById('totop')).opacity!=='0'))===esperado);await p.context().close();}
 {const p=await abre('#noviembre');await p.emulateMedia({reducedMotion:'reduce'});await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(250);await p.locator('#totop').click();await p.waitForTimeout(120);T('con movimiento reducido sube de golpe',(await sy(p))===0,await sy(p));await p.context().close();}
 {const p=await abre('#noviembre');await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(250);
  await p.click('#th');await p.waitForTimeout(500);await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(250);
  T('sobrevive a redibujar la pantalla (cambiar de tema)',await p.evaluate(()=>{const b=document.getElementById('totop');return !!b&&!b.hidden;}));
  await p.locator('#fab:visible,.caplink:visible,[data-act="new"]:visible').first().click();await p.waitForSelector('#sheet');await p.waitForTimeout(250);
  T('con un diálogo abierto no estorba',await p.evaluate(()=>{const b=document.getElementById('totop');return b.hidden||getComputedStyle(b).opacity==='0';}));
  await p.keyboard.press('Escape');await p.context().close();}
 {const p=await abre('#noviembre',{lang:'en'});await p.evaluate(()=>scrollTo(0,900));await p.waitForTimeout(300);
  T('inglés: «Back to top»',await p.locator('#totop').getAttribute('aria-label')==='Back to top',await p.locator('#totop').getAttribute('aria-label'));await p.context().close();}
 // 12. Vista compacta: ver todo el tablero junto
 {const p=await abre('#noviembre');await p.click('#ed');await p.waitForTimeout(500);
  T('en escritorio la vista compacta viene encendida',await p.evaluate(()=>document.querySelector('#board').classList.contains('compacto')&&document.querySelectorAll('#board .bcard.tile').length>=10));
  T('cada tarjeta muestra su título y su ancho',await p.evaluate(()=>[...document.querySelectorAll('#board .bcard.tile:not([hidden])')].every(c=>{const n=c.querySelector('.tl-n'),w=c.querySelector('.tl-w');return n&&n.textContent.trim().length>1&&w&&/ancho/i.test(w.textContent);})));
  T('el botón dice cómo salir y está marcado',/Ver con contenido/.test(await p.locator('#lvista').innerText())&&await p.locator('#lvista').getAttribute('aria-pressed')==='true');
  const filas=()=>p.evaluate(()=>{const cs=[...document.querySelectorAll('#board .bcard')].filter(c=>!c.hidden),tops=[...new Set(cs.map(c=>Math.round(c.getBoundingClientRect().top+scrollY)))].sort((a,b)=>a-b);return tops.map(y=>cs.filter(c=>Math.abs(c.getBoundingClientRect().top+scrollY-y)<4).map(c=>c.dataset.cid).join('+')).join(' | ');});
  const fc=await filas();
  const alto=await p.evaluate(()=>document.querySelector('#board').getBoundingClientRect().height);
  await p.click('#lvista');await p.waitForTimeout(700);
  T('«Ver con contenido» muestra las tarjetas completas',await p.evaluate(()=>!document.querySelector('#board').classList.contains('compacto')&&document.querySelectorAll('#board .bcard.tile').length===0&&document.querySelector('#board .bcard .cb').offsetHeight>40));
  const ff=await filas();
  T('las mismas tarjetas comparten fila en las dos vistas (tablero por defecto)',fc===ff,[fc,ff]);
  T('la vista compacta ocupa mucho menos alto',alto<(await p.evaluate(()=>document.querySelector('#board').getBoundingClientRect().height))*.5,alto);
  T('al salir de la compacta los gráficos se dibujan',await p.evaluate(()=>[...document.querySelectorAll('#board canvas')].filter(c=>c.offsetParent).every(c=>c.width>0&&c.height>0)));
  await p.click('#lvista');await p.waitForTimeout(500);T('y se puede volver a la compacta',await p.evaluate(()=>document.querySelector('#board').classList.contains('compacto')));
  T('sin errores en la vista compacta',!p.errs.length,p.errs);await p.context().close();}
 {const lay=JSON.stringify({mes:{order:[],c:{fij:{w:8},hor:{w:4},ing:{w:6},bbva:{w:3,h:300}}}});
  const p=await abre('#noviembre',{lay});await p.click('#ed');await p.waitForTimeout(500);
  const filas=()=>p.evaluate(()=>{const cs=[...document.querySelectorAll('#board .bcard')].filter(c=>!c.hidden),tops=[...new Set(cs.map(c=>Math.round(c.getBoundingClientRect().top+scrollY)))].sort((a,b)=>a-b);return tops.map(y=>cs.filter(c=>Math.abs(c.getBoundingClientRect().top+scrollY-y)<4).map(c=>c.dataset.cid).join('+')).join(' | ');});
  const fc=await filas();await p.click('#lvista');await p.waitForTimeout(700);const ff=await filas();
  T('con anchos personalizados también comparten fila igual en las dos vistas',fc===ff,[fc,ff]);
  await p.click('#lvista');await p.waitForTimeout(500);
  // cambiar el tamaño en la vista compacta: solo el ancho; el alto guardado no se toca
  await p.evaluate(()=>{const b=document.getElementById('board');scrollTo(0,b.getBoundingClientRect().top+scrollY-80);});await p.waitForTimeout(200);
  const rz=p.locator('#board .bcard[data-cid="bbva"] .rz');const g=await rz.boundingBox();
  await p.mouse.move(g.x+14,g.y+14);await p.mouse.down();await p.mouse.move(g.x+170,g.y+60,{steps:8});await p.waitForTimeout(150);
  const et=await p.evaluate(()=>{const l=document.querySelector('.rzlabel');return l?l.textContent:'';});T('en la compacta la etiqueta de tamaño habla solo del ancho',/ancho/.test(et)&&!/px/.test(et),et);
  await p.mouse.up();await p.waitForTimeout(200);
  const gd=await p.evaluate(k=>{const c=JSON.parse(localStorage.getItem(k+'-layout')).mes.c.bbva;return c;},K);
  T('cambia el ancho y el alto guardado (300) queda igual',gd.w>3&&gd.h===300,gd);
  T('el título de la tarjeta muestra el ancho nuevo',await p.evaluate(()=>/ancho/.test(document.querySelector('#board .bcard[data-cid="bbva"] .tl-w').textContent)));
  await p.click('#lvista');await p.waitForTimeout(600);
  T('al salir de la compacta la tarjeta recupera su alto guardado',await p.evaluate(()=>Math.round(document.querySelector('#board .bcard[data-cid="bbva"]').getBoundingClientRect().height)===300),await p.evaluate(()=>document.querySelector('#board .bcard[data-cid="bbva"]').getBoundingClientRect().height));
  await p.context().close();}
 {const p=await abre('#noviembre',{w:390});await p.click('#ed');await p.waitForTimeout(500);
  T('en el celular la vista compacta viene apagada (como ya se probó), pero se puede encender',await p.evaluate(()=>!document.querySelector('#board').classList.contains('compacto'))&&/Vista compacta/.test(await p.locator('#lvista').innerText()));
  await p.click('#lvista');await p.waitForTimeout(500);T('encendida en el celular',await p.evaluate(()=>document.querySelector('#board').classList.contains('compacto')&&document.documentElement.scrollWidth<=innerWidth));await p.context().close();}
 {const p=await abre('#noviembre',{lang:'en'});await p.click('#ed');await p.waitForTimeout(500);
  T('inglés: botón y anchos',/Show content/.test(await p.locator('#lvista').innerText())&&/wid/i.test(await p.locator('#board .bcard.tile .tl-w').first().innerText()),[await p.locator('#lvista').innerText(),await p.locator('#board .bcard.tile .tl-w').first().innerText()]);
  await p.click('#lvista');await p.waitForTimeout(500);T('inglés: «Compact view»',/Compact view/.test(await p.locator('#lvista').innerText()),await p.locator('#lvista').innerText());await p.context().close();}
 await b.close();console.log(`t151: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
