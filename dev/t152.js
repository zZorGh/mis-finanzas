// t152: los apuntes pasan solos al mes nuevo tal como los dejó la persona; desde ahí son de ese mes. Datos inventados.
const {chromium}=require('playwright');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const base=()=>{const S={};for(const y of ['2025','2026','2027'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:100}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[{a:0,b:0,d:0,s:0,p:0}],nota:''}));return S;};
const ap=(m,filas,nota)=>{m.eur=filas.map(([a,b,d,s])=>({a,b,d,s,p:0}));m.nota=nota;};
(async()=>{const b=await chromium.launch();
 const abre=async(S,fecha,h)=>{const c=await b.newContext({viewport:{width:1366,height:900}});await c.clock.setFixedTime(new Date(fecha+'T12:00:00-05:00'));
  await c.route('**/*',r=>r.request().url().startsWith('http://127')?r.continue():r.abort());
  await c.addInitScript(([d,k])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg:{onb:1,ahoV:3}}),K]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+h);await p.waitForSelector('[data-cid="eur"]');await p.waitForTimeout(500);return p;};
 const mes=(p,y,i)=>p.evaluate(([k,y,i])=>{const m=JSON.parse(localStorage.getItem(k)).S[y][i];return{f:m.eur.filter(r=>r.a||r.b||r.d||r.s).map(r=>[r.a,r.b,r.d,r.s].join('/')).join(' '),n:m.nota||'',ap:!!m.ap};},[K,y,i]);
 const pantalla=p=>p.evaluate(()=>({f:[...document.querySelectorAll('[data-cid="eur"] .rw.reur:not(.lb)')].map(r=>[...r.querySelectorAll('input')].map(x=>x.value||'0').join('/')).filter(x=>x!=='0/0/0/0').join(' '),n:(document.getElementById('nota')||{}).value||''}));
 // 1. Diciembre arranca con lo que quedó en noviembre, y se ve en pantalla
 {const S=base();ap(S['2026'][10],[[120,80,40,40],[10,0,5,5]],'Prestamo a Juan');
  const p=await abre(S,'2026-12-02','#diciembre');const d=await mes(p,'2026',11),v=await pantalla(p);
  T('diciembre trae los apuntes de noviembre',d.f==='120/80/40/40 10/0/5/5'&&d.n==='Prestamo a Juan'&&d.ap,d);
  T('y se ven en la tarjeta Apuntes',v.f==='120/80/40/40 10/0/5/5'&&v.n==='Prestamo a Juan',v);
  // 2. Cambiar diciembre no toca noviembre
  await p.fill('#eur-0-a','150');await p.locator('#eur-0-a').dispatchEvent('change');await p.fill('#nota','Juan ya pagó la mitad');await p.locator('#nota').dispatchEvent('input');await p.locator('#nota').dispatchEvent('change');await p.waitForTimeout(400);
  const n=await mes(p,'2026',10),d2=await mes(p,'2026',11);
  T('cambiar diciembre no toca noviembre',n.f==='120/80/40/40 10/0/5/5'&&n.n==='Prestamo a Juan',n);
  T('diciembre guarda su propia versión',/^150\//.test(d2.f)&&d2.n==='Juan ya pagó la mitad',d2);
  // 3. Borrar todo en diciembre: al recargar no vuelve
  await p.evaluate(()=>{});const filas=await p.locator('[data-cid="eur"] [data-del="eur"]').count();for(let i=0;i<filas;i++){await p.locator('[data-cid="eur"] [data-del="eur"]').first().click();await p.waitForTimeout(150);}
  await p.fill('#nota','');await p.locator('#nota').dispatchEvent('input');await p.locator('#nota').dispatchEvent('change');await p.waitForTimeout(300);
  await p.reload();await p.waitForSelector('[data-cid="eur"]');await p.waitForTimeout(500);const d3=await mes(p,'2026',11);
  T('si los borras todos, al volver a abrir no regresan',d3.f===''&&d3.n===''&&d3.ap,d3);
  T('los meses futuros no se tocan',(await mes(p,'2027',0)).f===''&&!(await mes(p,'2027',0)).ap);
  T('sin errores',!p.errs.length,p.errs);await p.context().close();}
 // 4. Lo que dejaste vacío también pasa así al mes siguiente
 {const S=base();ap(S['2026'][10],[[1,1,1,1]],'x');S['2026'][11].ap=1;S['2026'][11].eur=[{a:0,b:0,d:0,s:0,p:0}];S['2026'][11].nota='';
  const p=await abre(S,'2027-01-05','#enero');const e=await mes(p,'2027',0);T('enero sigue a diciembre (vacío), no a noviembre',e.f===''&&e.n===''&&e.ap,e);await p.context().close();}
 // 5. Meses saltados: todos los que nadie tocó reciben lo último que dejaste
 {const S=base();ap(S['2026'][11],[[5,6,7,8]],'Ahorro para viaje');
  const p=await abre(S,'2027-03-10','#marzo');const r=[];for(const i of [0,1,2])r.push(await mes(p,'2027',i));
  T('enero, febrero y marzo traen lo de diciembre',r.every(x=>x.f==='5/6/7/8'&&x.n==='Ahorro para viaje'&&x.ap),r);
  T('abril (futuro) no',(await mes(p,'2027',3)).f==='');await p.context().close();}
 // 6. Una versión editada en un mes intermedio es la que sigue
 {const S=base();ap(S['2026'][11],[[5,6,7,8]],'v1');S['2026'][11].ap=1;S['2027'][0].ap=1;ap(S['2027'][0],[[9,9,9,9]],'v2');
  const p=await abre(S,'2027-02-03','#febrero');const f=await mes(p,'2027',1);T('febrero sigue a enero (su versión), no a diciembre',f.f==='9/9/9/9'&&f.n==='v2',f);await p.context().close();}
 // 7. No rellena meses anteriores a diciembre de 2026
 {const S=base();ap(S['2026'][8],[[3,3,3,3]],'septiembre');
  const p=await abre(S,'2026-12-02','#diciembre');const o=await mes(p,'2026',9),nv=await mes(p,'2026',10),d=await mes(p,'2026',11);
  T('octubre y noviembre (antes de diciembre de 2026) quedan como estaban',o.f===''&&nv.f===''&&!o.ap&&!nv.ap,[o,nv]);
  T('diciembre sí trae lo último que hubo (septiembre)',d.f==='3/3/3/3'&&d.n==='septiembre',d);await p.context().close();}
 // 8. Sin apuntes en ningún mes no se inventa nada
 {const S=base();const p=await abre(S,'2026-12-02','#diciembre');const d=await mes(p,'2026',11);T('sin apuntes previos, diciembre queda vacío',d.f===''&&d.n===''&&!d.ap,d);await p.context().close();}
 await b.close();console.log(`t152: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
