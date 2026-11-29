// t144: buscador de movimientos (todos los meses y años, totales por tipo, abrir y borrar de otro año, celular, inglés). Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8'),demo=JSON.parse(fs.readFileSync(__dirname+'/demo.json','utf8'));
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const vacio=()=>({liq:[{c:'Yape',m:500},{c:'Plin',m:50}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]});
const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},vacio);
S['2025'][4].hor.push({c:'Farmacia Central',m:30,f:'7-may',k:'Necesidad',src:'liq:0',_d:30});
S['2026'][9].hor.push({c:'FARMACIA',m:10.5,f:'3-oct',k:'Necesidad',src:'liq:1'},{c:'Taxi',m:12,f:'4-oct',k:'Deseo',src:'liq:0'});
S['2026'][9].tc={'$':3.5};S['2026'][10].tc={'$':4};
S['2026'][9].hor.push({c:'Farmacia web',m:10,cur:'$',f:'9-oct',k:'Necesidad'});
S['2026'][10].oh.push({c:'farmacia',m:20,f:'2-nov'});
S['2026'][10].fij.push({c:'Pago oh',m:20,f:'5-nov',card:'oh',src:'liq:0'});
S['2026'][10].ing.push({c:'Sueldo',m:3000,f:'1-nov'});
S['2026'][10].aho.push({c:'Ahorro farmacia',m:100,f:'6-nov'},{c:'Ahorro farmacia',m:-40,f:'7-nov'},{c:'Ahorro farmacia',m:5,f:'8-nov',t:'aj'});
S['2026'][10].hor.push({c:'<img src=x onerror="window.__xss=1">',m:1,f:'9-nov'},{c:'',m:0});
S['2026'][11].hor.push({c:'Futuro',m:9,f:'20-dic'});
for(let i=0;i<120;i++)S['2025'][1].hor.push({c:'Chicle',m:1,f:(i%28+1)+'-feb',k:'Deseo'});
S['2025'][6].ing.push({c:'Prueba ingreso',m:200,f:'2-jul',src:'liq:0',_d:-200});S['2025'][6].fij.push({c:'Prueba fijo',m:25,f:'4-jul',k:'Necesidad',src:'liq:1',_d:25},{c:'Pago oh!',m:40,f:'9-jul',k:'Pago tarjeta',card:'oh',src:'liq:0',_d:40});
S['2025'][6].hor.push({c:'Prueba antojo',m:8,f:'5-jul',k:'Deseo',t:'ant',v:1,src:'liq:0',_d:8});S['2025'][6].oh.push({c:'Prueba compra',m:60,f:'6-jul'});S['2025'][6].inv.push({c:'Prueba inversion',m:70,f:'7-jul'});
S['2025'][6].aho.push({c:'Prueba cuenta',m:150,f:'8-jul',k:'',src:'liq:0',_d:150},{c:'Prueba cuenta',m:-30,f:'10-jul',k:'',src:'liq:0',_d:-30});
(async()=>{const b=await chromium.launch();
 const abre=async x=>{x=x||{};const mob=(x.w||1366)<700,c=await b.newContext({viewport:{width:x.w||1366,height:x.h||768},hasTouch:mob,isMobile:mob});
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await c.addInitScript(([d,k,l])=>{if(localStorage.getItem(k))return;localStorage.setItem(k,d);localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);},[JSON.stringify({v:1,S,cfg:Object.assign({},demo.cfg,{onb:1,ahoV:3,rec:[],tcAuto:false,monedas:['$','€'],catGrupo:{}})}),K,x.lang||'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+(x.tabs?'?tabs=on':'')+(x.hash||'#noviembre'));await p.waitForSelector('#app .card');await p.waitForTimeout(400);return p;};
 const W=p=>p.waitForTimeout(250),guardado=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),K);
 const busca=async(p,q)=>{await p.fill('#bqi',q);await W(p);return p.evaluate(()=>({n:document.querySelectorAll('[data-bq]').length,cab:document.querySelector('.bqcab').innerText.replace(/\s+/g,' '),filas:[...document.querySelectorAll('[data-bq]')].map(x=>x.innerText.replace(/\s+/g,' '))}));};
 let p=await abre();
 await p.click('#bq');await W(p);
 T('el botón abre el buscador con el cursor listo',await p.evaluate(()=>document.activeElement.id==='bqi'));
 let r=await busca(p,'');T('sin escribir: últimos movimientos, sin los futuros',/Tus últimos movimientos/.test(r.cab)&&r.n===15&&!r.filas.some(x=>/Futuro/.test(x)),r);
 T('una fila vacía no sale',!r.filas.some(x=>/Sin descripción/.test(x)));
 r=await busca(p,'farmacia');
 T('encuentra todos los meses y años',r.n===7&&/7 movimientos/.test(r.cab),r);
 T('gastos: cada uno al cambio de su mes (30 + 10.50 + 10×3.5)',/Gastos S\/ 75\.50/.test(r.cab),r.cab);
 T('compras con tarjeta aparte',/Compras con tarjeta S\/ 20\.00/.test(r.cab),r.cab);
 T('ahorro neto sin el ajuste',/Ahorro neto S\/ 60\.00/.test(r.cab),r.cab);
 T('lo más reciente primero y el año cuando no es el actual',/nov/.test(r.filas[0])&&/2025/.test(r.filas[6]),r.filas);
 r=await busca(p,'FÁRMACIA central');T('sin importar mayúsculas ni tildes; todas las palabras',r.n===1,r);
 r=await busca(p,'farmacia octubre');T('concepto y mes',r.n===2,r);
 r=await busca(p,'farmacia plin');T('concepto y cuenta',r.n===1&&/10\.50/.test(r.filas[0]),r);
 r=await busca(p,'farmacia 2025');T('concepto y año',r.n===1,r);
 r=await busca(p,'10.50');T('monto exacto',r.n===1,r);r=await busca(p,'10');T('monto entero',r.n===2&&/S\/ 45\.50/.test(r.cab),r);
 r=await busca(p,'pago tarjeta oh 2026');T('pago de tarjeta aparte de los gastos',r.n===1&&/Pagos de tarjeta S\/ 20\.00/.test(r.cab)&&!/Gastos/.test(r.cab),r);
 r=await busca(p,'compra tarjeta 2026');T('compra con tarjeta',r.n===1,r);
 r=await busca(p,'zzz');T('sin resultados lo dice',r.n===0&&/Sin resultados/.test(r.cab));
 r=await busca(p,'onerror');T('el HTML se muestra como texto',r.n===1&&/<img/.test(r.filas[0])&&!(await p.evaluate(()=>window.__xss||document.querySelectorAll('.busq img').length)),r);
 r=await busca(p,'chicle');T('muchos: 50 y «Ver más», total de todos',r.n===50&&/120 movimientos/.test(r.cab)&&/120\.00/.test(r.cab),r.cab);
 await p.click('.bqmas');await W(p);T('«Ver más» agrega y lleva el foco',await p.locator('[data-bq]').count()===100&&await p.evaluate(()=>[...document.querySelectorAll('[data-bq]')].indexOf(document.activeElement)===50));
 await p.click('.bqmas');await W(p);T('y al final desaparece',await p.locator('[data-bq]').count()===120&&!(await p.locator('.bqmas').isVisible()));
 await p.keyboard.press('Escape');await W(p);T('Esc cierra y devuelve el foco',!(await p.locator('#sheet').count())&&await p.evaluate(()=>document.activeElement.id==='bq'));
 await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('b');await W(p);T('tecla B, con lo último buscado',await p.inputValue('#bqi')==='chicle');
 // Editar y borrar un movimiento de otro año sin salir del mes
 await busca(p,'farmacia central');await p.keyboard.press('Enter');await W(p);await p.keyboard.press('Enter');await p.waitForTimeout(400);
 T('abre ese movimiento, con su año y mes',await p.inputValue('#sa')==='30'&&await p.inputValue('#syr')==='2025'&&await p.inputValue('#smo')==='4');
 await p.fill('#sa','33');await p.locator('#sheet [data-s=save]:visible').first().click();await p.waitForTimeout(600);
 let g=await guardado(p);T('se guarda donde estaba',g.S['2025'][4].hor.length===1&&g.S['2025'][4].hor[0].m===33&&!g.S['2026'][4].hor.some(x=>x.c)&&g.S['2025'][4].liq[0].m===497,[g.S['2025'][4].hor,g.S['2025'][4].liq]);
 T('la pantalla sigue en su mes',await p.evaluate(()=>location.hash==='#noviembre'&&document.getElementById('yr').value==='2026'));
 await p.click('#bq');await busca(p,'farmacia central');await p.locator('[data-bq]').first().click();await p.waitForTimeout(400);await p.locator('#sheet [data-s=del-mov]').click();await p.waitForTimeout(600);
 g=await guardado(p);T('se borra solo ese',!g.S['2025'][4].hor.some(x=>x.c)&&g.S['2026'][9].hor.length===3&&g.S['2025'][4].liq[0].m===530,[g.S['2025'][4].hor,g.S['2025'][4].liq]);
 // De otro año y de cada tipo: guardar sin cambios no toca ni la fila ni los saldos; borrar y deshacer, tampoco
 const jul=async()=>{const m=(await guardado(p)).S['2025'][6],o={};for(const s of ['ing','fij','hor','oh','inv','aho'])o[s]=m[s].filter(x=>x.c).map(x=>{const y=Object.assign({},x);delete y.id;return JSON.stringify(Object.keys(y).sort().filter(k=>y[k]!=='').map(k=>[k,y[k]]));}).sort();o.liq=m.liq.map(x=>[x.c,x.m]);return JSON.stringify(o);};
 for(const [q,mm] of [['prueba ingreso','200'],['prueba fijo','25'],['pago de tarjeta julio 2025','40'],['prueba antojo','8'],['prueba compra','60'],['prueba inversion','70'],['deposito prueba','150'],['retiro prueba','30']]){
  const antes=await jul();await p.click('#bq');r=await busca(p,q);const una=r.n===1;await p.locator('[data-bq]').first().click();await p.waitForTimeout(300);const v=await p.inputValue('#sa');
  await p.locator('#sheet [data-s=save]:visible').first().click();await p.waitForTimeout(400);const des=await jul();T('guardar sin cambios: '+q,una&&v===mm&&des===antes,[r.n,v,antes,des]);await p.evaluate(()=>{const s=document.getElementById('sheet');if(s)document.querySelector('#sheet [data-s=close]').click();});
  const a2=await jul();await p.click('#bq');await busca(p,q);await p.locator('[data-bq]').first().click();await p.waitForTimeout(300);await p.locator('#sheet [data-s=del-mov]').click();await p.waitForTimeout(300);const bo=await jul();
  await p.locator('#toast button').first().click();await p.waitForTimeout(400);const de=await jul();T('borrar y deshacer: '+q,bo!==a2&&de===a2,[a2,bo,de]);}
 await p.click('#bq');r=await busca(p,'ajuste ahorro');T('el ajuste de ahorro sale',r.n===1,r);await p.locator('[data-bq]').first().click();await p.waitForTimeout(400);
 T('un ajuste no se edita: abre su mes',!(await p.locator('#sheet').count())&&await p.evaluate(()=>location.hash)==='#noviembre');
 T('sin errores',!p.errs.length,p.errs);await p.context().close();
 // Encabezado en una fila a 1340 px con la marca de guardado, en los dos idiomas
 for(const lang of ['es','en']){p=await abre({w:1340,h:650,lang});const m=await p.evaluate(l=>{const s=document.getElementById('syn'),h=document.getElementById('hdr');s.hidden=false;s.textContent=l==='en'?'Saved 10:58 PM':'Guardado 10:58 p. m.';const a=h.offsetHeight;return {alto:a,des:document.documentElement.scrollWidth-innerWidth,tops:new Set([...h.querySelectorAll('.ctl>button,.ctl>a,.ctl>select')].filter(x=>x.offsetWidth).map(x=>Math.round((x.getBoundingClientRect().top+x.offsetHeight/2)/4))).size};},lang);
  T('encabezado en una fila a 1340 ('+lang+')',m.alto<=80&&m.des<=0&&m.tops===1,m);await p.context().close();}
 p=await abre({lang:'en'});await p.click('#bq');r=await busca(p,'october pharmacy');T('en inglés: sin resultados',r.n===0&&/No results/.test(r.cab),r);
 r=await busca(p,'farmacia october');T('en inglés encuentra por mes',r.n===2&&/2 transactions/.test(r.cab)&&/Expenses/.test(r.cab),r);
 r=await busca(p,'farmacia');T('sin español suelto',!/Compra|Depósito|Retiro|Ajuste|movimientos|Necesidades|Cotidiano/.test(r.cab+r.filas.join()+await p.evaluate(()=>document.querySelector('.busq').innerText)),r);await p.context().close();
 // Celular
 p=await abre({w:360,h:640,tabs:1});T('en celular no está en el encabezado',!(await p.locator('#bq').isVisible()));
 await p.click('#mtabs [data-mtab=mov]');await W(p);T('está arriba de Movimientos y a la vista',await p.locator('.busqb').isVisible()&&(await p.locator('.busqb').boundingBox()).y<420);
 await p.click('#mtabs [data-mtab=resumen]');await W(p);T('en la pestaña Resumen no',!(await p.locator('.busqb').isVisible()));
 await p.click('#mtabs [data-mtab=mov]');await W(p);await p.click('.busqb');await W(p);r=await busca(p,'farmacia');
 T('cabe a 360 px',r.n===7&&await p.evaluate(()=>{const s=document.getElementById('sheet');return s.scrollWidth<=s.clientWidth&&document.documentElement.scrollWidth<=innerWidth;}));
 T('las filas miden 44 px o más',await p.evaluate(()=>[...document.querySelectorAll('[data-bq]')].every(x=>x.offsetHeight>=44)));T('sin errores en celular',!p.errs.length);await p.context().close();
 p=await abre({w:360,h:640,hash:'#resumen'});await p.click('#app [data-act=buscar]');await W(p);T('también desde el Resumen del año',await p.locator('#bqi').isVisible());
 await p.context().close();await b.close();console.log('Total',ok+bad,'ok',ok,'fallas',bad);process.exit(bad?1:0);
})().catch(e=>{console.log('ERROR',e.message);process.exit(1);});
