// t148: las listas del mes se ven de lo más reciente a lo más antiguo, también justo después de cambiar una fecha. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:900},{c:'Plin',m:0}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));
const f=(c,d)=>({c,m:10,f:d?d+'-nov':'',k:'Necesidad',src:'liq:0',_d:10});
const M=S['2026'][10];
M.fij=[f('Compra',25),f('Fibra',30),f('Telefono',30),f('Libros',22),f('Sin fecha',0),f('Luz',3)];
M.ing=[f('Extra',5),f('Sueldo',15)];
M.bbva=[f('Cafe',2),f('Cine',20)];
M.hor=[Object.assign(f('Helado',4),{t:'ant'}),Object.assign(f('Torta',18),{t:'ant'})];
M.aho=[{c:'Fondo',m:20,f:'6-nov'},{c:'Fondo',m:30,f:'21-nov'}];
(async()=>{const b=await chromium.launch();
 for(const w of [390,1366]){const c=await b.newContext({viewport:{width:w,height:900}});await c.clock.setFixedTime(new Date('2026-11-30T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg:{onb:1,ahoV:3}}),K]);
  const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(U+'#noviembre');await p.waitForSelector('[data-cid=fij] .mvn');
  const nom=s=>p.$$eval(`[data-cid=${s}] .mvl .mvn`,a=>a.map(x=>x.textContent));
  const eq=async(n,s,e)=>{const r=await nom(s);T(w+' '+n,r.join()===e.join(),r);};
  await eq('gastos fijos: reciente arriba, mismo día lo último, sin fecha al final','fij',['Telefono','Fibra','Compra','Libros','Luz','Sin fecha']);
  await eq('ingresos','ing',['Sueldo','Extra']);await eq('tarjeta','bbva',['Cine','Cafe']);
  T(w+' antojos',(await p.$$eval('[data-cid=ant] .ann',a=>a.map(x=>x.textContent))).join()==='Torta,Helado');
  T(w+' movimientos de ahorro',(await p.$$eval('.movl .aml-c',a=>a.map(x=>x.textContent))).join('|')==='Fondo · 21-nov|Fondo · 6-nov');
  // Editar la fecha: la fila se reubica al momento y solo ella cambia
  await p.click('[data-cid=fij] .mvr:has-text("Compra")');await p.waitForSelector('#sheet');
  if(!await p.isVisible('#sday'))await p.locator('#sheet summary:has-text("detalles"):visible').click();await p.fill('#sday','1');await p.locator('#sheet [data-s=save]:visible').click();await p.waitForTimeout(400);
  await eq('tras cambiar la fecha se reubica','fij',['Telefono','Fibra','Libros','Luz','Compra','Sin fecha']);
  const g=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).S['2026'][10].fij.map(r=>r.c+' '+r.f),K);
  T(w+' no se pierde ni se duplica nada',g.length===6&&g.includes('Compra 1-nov'),g);
  // Desde la lista ordenada, tocar y borrar actúan sobre la fila correcta
  await p.click('[data-cid=fij] .mvr:has-text("Libros")');await p.waitForSelector('#sheet');
  T(w+' editar abre la fila tocada',await p.inputValue('#sd')==='Libros');await p.click('[data-s=del-mov]');await p.waitForTimeout(400);await eq('borrar quita la fila tocada','fij',['Telefono','Fibra','Luz','Compra','Sin fecha']);
  T(w+' sin errores',!errs.length,errs);await c.close();}
 await b.close();console.log(`t148: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
