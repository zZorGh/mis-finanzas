// t154: al abrir una ventana, un aviso solo informativo que ya estaba a la vista se cierra (en celular tapaba el título del registro);
// los avisos con «Deshacer» se quedan y los que salen con la ventana abierta se ven. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const datos=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:500},{c:'Plin',m:80}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
 S['2026'][9].copen={bbva:120};S['2026'][9].lb={x:1};return S;};
(async()=>{const b=await chromium.launch();
 const abre=async w=>{const c=await b.newContext({viewport:{width:w,height:w<700?844:900},hasTouch:w<700,isMobile:w<700});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');localStorage.setItem(k,d);},[JSON.stringify({v:1,S:datos(),cfg:{onb:1,ahoV:3}}),K]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on#noviembre');await p.waitForSelector('.hero');await p.waitForTimeout(500);return p;};
 const visible=p=>p.evaluate(()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:'';});
 const nuevo=p=>p.locator('#fab:visible,.caplink:visible').first().click();
 for(const w of [390,1366]){
  const p=await abre(w);
  T(w+' al abrir sale el aviso de la deuda traída',/Traje del mes anterior/.test(await visible(p)),await visible(p));
  if(w<900)T(w+' el aviso automático va arriba y no tapa las cuentas',await p.evaluate(()=>{const t=document.getElementById('toast').getBoundingClientRect(),l=document.querySelector('.liq-list').getBoundingClientRect();return t.top<80&&t.bottom<=l.top;}));
  await nuevo(p);await p.waitForSelector('#sheet');await p.waitForTimeout(250);
  T(w+' al abrir el registro, el aviso informativo se cierra',await visible(p)==='',await visible(p));
  await p.fill('#sa','12');await p.fill('#sd','Taxi');await p.locator('#sheet [data-src="liq:0"]:visible').first().click();await p.locator('#sheet [data-s=save]:visible').click();await p.waitForTimeout(400);
  T(w+' guardar muestra «Deshacer»',/Deshacer/.test(await visible(p)),await visible(p));
  if(w<900)T(w+' el de «Deshacer» sigue abajo, a la mano',await p.evaluate(()=>document.getElementById('toast').getBoundingClientRect().top>422));
  await nuevo(p);await p.waitForSelector('#sheet');await p.waitForTimeout(250);
  T(w+' con «Deshacer» el aviso se queda al abrir otra ventana',/Deshacer/.test(await visible(p)),await visible(p));
  await p.keyboard.press('Escape');await p.waitForTimeout(200);
  T(w+' sin errores',!p.errs.length,p.errs);await p.context().close();}
 await b.close();console.log(`t154: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
