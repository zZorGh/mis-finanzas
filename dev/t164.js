// t164: compras en cuotas (9 dic. 2026). La deuda cuenta la compra entera; al «Por pagar» solo entra la cuota de cada periodo;
// la ficha «En curso» trae la siguiente y lo que aún no llega a un estado de cuenta se ve aparte. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const C=(c,m,f,x)=>Object.assign({c,m,f,k:'',src:'',card:'',cur:'',t:''},x);
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:3000}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 const a=S['2026'];a[9].bbva=[C('Laptop',1200,'5-oct',{cuo:12})];
 a[10].copen={bbva:1200};a[10].bbva=[C('Mochila',50,'8-nov'),C('Silla',600,'25-nov',{cuo:3})];return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(w,lang)=>{const c=await b.newContext({viewport:{width:w,height:900},isMobile:w<500,hasTouch:w<500});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k,l])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3,corteDia:{bbva:20},pagoDia:{bbva:15},credito:{bbva:5000}}}),K,lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on#noviembre');await p.waitForSelector('#app',{state:'attached'});await p.waitForTimeout(600);return p;};
 const txt=(p,s)=>p.evaluate(x=>{const e=[...document.querySelectorAll(x)].find(n=>n.getClientRects().length);return e?e.textContent.replace(/\s+/g,' ').trim():null;},s);
 {const p=await abre(1280);
  const cual=async cls=>await txt(p,'[data-cid="bbva"] .fich'+cls+' .fi-m');
  T('por pagar = cuotas 1 y 2 de la laptop + la mochila (1,200 → 200 + 50)',(await cual('.fi-pagar'))==='S/ 250.00',await cual('.fi-pagar'));
  T('en curso = cuota 3 de la laptop + cuota 1 de la silla',(await cual('.fi-curso'))==='S/ 300.00',await cual('.fi-curso'));
  T('más adelante en cuotas = lo que falta por facturar',(await txt(p,'[data-cid="bbva"] .fi-fut'))==='Más adelante, en cuotas S/ 1,300.00',await txt(p,'[data-cid="bbva"] .fi-fut'));
  T('debes la compra entera (1,200 + 600 + 50)',(await txt(p,'#cd-bbva'))==='S/ 1,850.00',await txt(p,'#cd-bbva'));
  T('y la línea disponible baja por todo',(await txt(p,'#ca-bbva'))==='S/ 3,150.00',await txt(p,'#ca-bbva'));
  const q=await p.evaluate(()=>[...document.querySelectorAll('[data-cid="bbva"] .cuo li')].map(l=>l.textContent.replace(/\s+/g,' ').trim()));
  T('hay dos compras en cuotas con su avance',q.length===2&&/Laptop.*S\/ 100\.00 al mes.*Cuota 2 de 12.*Te faltan S\/ 1,000\.00 \(10 cuotas\)/.test(q.join('|'))&&/Silla.*S\/ 200\.00 al mes.*Empieza en tu próximo estado de cuenta/.test(q.join('|')),q);
  const det=await p.evaluate(()=>{const d=document.querySelector('[data-cid="bbva"] .fi-pagar details.ciclo');if(d)d.open=true;return d?[...d.querySelectorAll('li')].map(l=>l.textContent.replace(/\s+/g,' ').trim()):null;});
  T('el detalle del periodo cerrado nombra la cuota',!!det&&det.some(x=>/Laptop · cuota 2 de 12/.test(x)&&/S\/ 100\.00/.test(x))&&det.some(x=>/Mochila/.test(x)),det);
  T('sin errores',!p.errs.length,p.errs);await p.context().close();}
 // formulario en celular
 {const p=await abre(390);await p.click('[data-mtab="tar"]');await p.waitForTimeout(300);
  await p.click('#fab');await p.waitForSelector('#sheet');if(await p.locator('#sheet[data-mode="ask"]:not([data-quick])').count())await p.click('#sheet [data-s="manual"]');await p.waitForTimeout(300);await p.click('#sheet [data-g="tarjeta"]');await p.waitForTimeout(150);
  await p.click('#sheet [data-t="compra"]').catch(()=>{});await p.waitForTimeout(150);
  T('al elegir compra aparece «¿En cuántas cuotas?»',await p.evaluate(()=>{const w=document.getElementById('scuow');return !!w&&!w.hidden;}));
  await p.fill('#sa','900');await p.fill('#sd','Televisor');await p.click('#sheet [data-cuo="6"]');await p.waitForTimeout(150);
  const h=await p.innerText('#scuoh');T('explica la cuota',/6 cuotas de S\/ 150\.00/.test(h)&&/Debes la compra entera/.test(h),h);
  await p.click('#sheet [data-cuo="otro"]');await p.fill('#scuon','10');await p.waitForTimeout(150);
  T('«Otro» deja escribir el número',(await p.innerText('#scuoh')).includes('10 cuotas de S/ 90.00'),await p.innerText('#scuoh'));
  await p.click('#sheet [data-s="save"]');await p.waitForTimeout(500);
  const fila=await p.evaluate(k=>{const m=JSON.parse(localStorage.getItem(k)).S['2026'][10];return(m.bbva||[]).find(r=>r.c==='Televisor');},K);
  T('la fila guarda el total y las cuotas',!!fila&&fila.m===900&&fila.cuo===10,fila);
  T('el «Debes» sube por el total',(await txt(p,'#cd-bbva'))==='S/ 2,750.00',await txt(p,'#cd-bbva'));
  // editar conserva las cuotas
  await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-cid="bbva"] [data-edit]')].find(x=>/Televisor/.test(x.textContent));if(b)b.click();});await p.waitForSelector('#sheet');await p.waitForTimeout(250);
  T('al editar se ve el número de cuotas',await p.evaluate(()=>{const c=document.querySelector('#scuon');return !!c&&!c.hidden&&c.value==='10';}));
  T('sin errores',!p.errs.length,p.errs);await p.context().close();}
 // celular: sin desborde, toques de 44 px
 {const p=await abre(390);await p.click('[data-mtab="tar"]').catch(()=>{});await p.waitForTimeout(300);
  const r=await p.evaluate(()=>({de:document.documentElement.scrollWidth-innerWidth,cuo:!!document.querySelector('[data-cid="bbva"] .cuo')}));
  T('celular: sin desborde y con el bloque de cuotas',r.de<=0&&r.cuo,r);T('celular sin errores',!p.errs.length,p.errs);await p.context().close();}
 // inglés
 {const p=await abre(1280,'en');
  const t=await txt(p,'[data-cid="bbva"] .cuo');T('inglés: bloque de cuotas',/Installment purchases/.test(t)&&/a month/.test(t)&&/Installment 2 of 12/.test(t)&&/10 installments/.test(t)&&!/Compras en cuotas|Cuota \d/.test(t),t);
  T('inglés: más adelante',/Later, in installments/.test(await txt(p,'[data-cid="bbva"] .fi-fut')||''),await txt(p,'[data-cid="bbva"] .fi-fut'));
  T('inglés sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t164: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})();
