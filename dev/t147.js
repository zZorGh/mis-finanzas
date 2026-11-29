// t147: Resumen con pocos datos (uno o dos meses): solo tarjetas que dicen algo, sin huecos, y nada cambia con más meses. Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');const K='mis-finanzas-prototipo-v1',U='http://127.0.0.1:8765/wrap-repo.html';
const chart=fs.readFileSync(__dirname+'/node_modules/chart.js/dist/chart.umd.js','utf8');
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
const base=()=>{const S={};for(const y of ['2025','2026'])S[y]=Array.from({length:12},()=>({liq:[{c:'Yape',m:0},{c:'Plin',m:0}],ing:[],fij:[],hor:[],bbva:[],bcp:[],oh:[],aho:[],inv:[],eur:[]}));return S;};
const mes=(m,x)=>{if(x.ing)m.ing.push({c:'Sueldo',m:x.ing,f:'15'});if(x.fij)m.fij.push({c:'Alquiler',m:x.fij,f:'16',k:'Necesidad'});if(x.hor)m.hor.push({c:'Taxi',m:x.hor,f:'18',k:'Deseo'});if(x.aho)m.aho.push({c:'Fondo',m:x.aho,f:'20'});if(x.inv)m.inv.push({c:'Bolsa',m:x.inv,f:'20'});};
const uno=()=>{const S=base();S['2026'][10].liq[0].m=482;S['2026'][10].lb={x:1};mes(S['2026'][10],{hor:18});return S;};
const semana=()=>{const S=uno();mes(S['2026'][10],{ing:1800,fij:600});return S;};
const dos=()=>{const S=semana();mes(S['2026'][9],{ing:1800,fij:600,hor:200,aho:300});return S;};
const tres=()=>{const S=dos();mes(S['2026'][8],{ing:1800,hor:90});return S;};
const enero=()=>{const S=base();for(let i=0;i<12;i++)mes(S['2025'][i],{ing:1500,fij:500,hor:200,aho:150});mes(S['2026'][10],{ing:1500,hor:40});return S;};
(async()=>{const b=await chromium.launch();
 const abre=async(S,x)=>{x=x||{};const w=x.w||390,mob=w<700,c=await b.newContext({viewport:{width:w,height:844},hasTouch:mob,isMobile:mob});await c.clock.setFixedTime(new Date('2026-11-22T12:00:00-05:00'));
  await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://127'))return r.continue();if(u.includes('hart'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chart});return r.abort();});
  await c.addInitScript(([d,k,l,lay])=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');localStorage.setItem(k+'-instalar','1');if(l)localStorage.setItem('cuadra-lang',l);if(lay)localStorage.setItem(k+'-layout',lay);localStorage.setItem(k,d);},[JSON.stringify({v:1,S,cfg:Object.assign({onb:1,ahoV:3},x.cfg)}),K,x.lang||'',x.lay?JSON.stringify(x.lay):'']);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(U+'?tabs=on#resumen');await p.waitForSelector('#board');await p.waitForTimeout(500);return p;};
 const W=p=>p.waitForTimeout(350),txt=p=>p.evaluate(()=>document.getElementById('app').innerText);
 const ids=p=>p.evaluate(()=>[...document.querySelectorAll('#board .bcard')].map(x=>x.dataset.cid));
 const lay=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-layout')||'{}'),K);
 // Cada fila del tablero llega de borde a borde
 const huecos=p=>p.evaluate(()=>{const B=document.getElementById('board').getBoundingClientRect(),f={};[...document.querySelectorAll('#board .bcard')].filter(c=>c.offsetParent).forEach(c=>{const r=c.getBoundingClientRect(),k=Math.round(r.top);(f[k]=f[k]||[]).push(r);});return Object.values(f).filter(a=>Math.abs(Math.max(...a.map(r=>r.right))-B.right)>2||Math.abs(Math.min(...a.map(r=>r.left))-B.left)>2).length;});
 const casos={uno:[uno,['rf','rk','ins','dga','lg','rm','ra'],1],semana:[semana,['rf','rk','ins','dga','r6','lg','rm','ra'],1],dos:[dos,['rf','rk','r1','r2','r3','r4','ins','dga','r6','r7','rm','ra'],2]};
 for(const n in casos)for(const w of [360,390,768,1100,1366]){const p=await abre(casos[n][0](),{w}),i=await ids(p);
  T(n+' '+w+' tarjetas que dicen algo',i.join()===casos[n][1].join(),i);
  T(n+' '+w+' solo los meses con datos a la vista',await p.locator('.mcard:visible').count()===casos[n][2]);
  T(n+' '+w+' sin cifras en cero ni «Sin datos»',await p.evaluate(()=>![...document.querySelectorAll('.kpi .kv')].some(x=>/\s0\.00$|Sin datos/.test(x.textContent)))&&await p.locator('.kpi').count()>0);
  if(w>=1100)T(n+' '+w+' filas sin huecos',await huecos(p)===0,await huecos(p));
  T(n+' '+w+' sin desborde ni errores',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&!p.errs.length,p.errs);await p.context().close();}
 // Encabezado, textos y meses
 let p=await abre(uno());{const t=await txt(p);T('sin ahorro se ve lo disponible',/Tienes disponible\s+S\/ 482\.00/.test(t)&&!/Tienes ahorrado/.test(t)&&!/0% de S\/ 0/.test(t));
  T('dice qué vendrá y cuándo',/Más adelante verás aquí/.test(t)&&/Con un segundo mes/.test(t)&&/Con un ingreso/.test(t)&&/Con un ahorro o una inversión/.test(t));
  T('no habla de barras que no están',!/Toca una barra/.test(t)&&/Toca la tarjeta de un mes/.test(t));T('el mes con gasto y sin ingreso no dice «Sin movimientos»',/Gastado S\/ 18\.00/.test(t)&&!/Sin movimientos/.test(t));}
 {const s=p.locator('.mas-m summary');T('los otros meses se abren con el teclado y miden 44 px',/11 meses/.test(await s.innerText())&&(await s.boundingBox()).height>=44);await s.focus();await p.keyboard.press('Enter');await W(p);T('y se ven los doce',await p.locator('.mcard:visible').count()===12);}
 {const q=await abre(dos(),{w:1366}),r=await q.evaluate(()=>[...document.querySelectorAll('.kpi')].map(k=>[k.querySelector('.kl').textContent,k.style.getPropertyValue('--kc')]));T('cada indicador lleva su color, no el de su posición',r.find(x=>/Ingreso/.test(x[0]))[1]==='var(--c-ing)'&&r.find(x=>/Gastado/.test(x[0]))[1]==='var(--c-gas)'&&r.find(x=>/neto/.test(x[0]))[1]==='var(--c-aho)',r);await q.context().close();}
 // Personalizar: ahí se ven todas y el orden queda completo
 await p.click('#ed');await W(p);{const i=await ids(p);T('al personalizar salen todas',['r1','r2','r3','r4','r5','r6','r7'].every(x=>i.includes(x))&&!i.includes('lg'),i);}
 await p.click('#ldone');await W(p);T('al terminar vuelve lo corto y no se guardó nada',!(await ids(p)).includes('r1')&&!Object.keys((((await lay(p)).resumen)||{}).c||{}).length,await lay(p));await p.context().close();
 // Orden y anchos guardados
 p=await abre(semana(),{w:1366,lay:{resumen:{order:['dga','rf','rk','r1','r2','r3','r4','ins','r6','r7','r5','rm','ra'],c:{r6:{w:6},dga:{hide:true}}}}});
 {const r=await p.evaluate(()=>({o:[...document.querySelectorAll('#board .bcard')].map(x=>x.dataset.cid),w:document.querySelector('[data-cid=r6]').style.getPropertyValue('--w'),h:document.querySelector('[data-cid=dga]').hidden}));T('respeta el orden, el ancho y lo oculto por la persona',r.o[0]==='dga'&&r.w==='6'&&r.h,r);T('«Más adelante» va antes de los meses aunque haya un orden guardado',r.o.indexOf('lg')===r.o.indexOf('rm')-1&&r.o.indexOf('ra')>r.o.indexOf('rm'),r.o);}await p.context().close();
 // Umbrales
 p=await abre(tres(),{w:1366});{const i=await ids(p);T('con tres meses, el Resumen de siempre',['r1','r2','r3','r4','r5','r6','r7'].every(x=>i.includes(x))&&!i.includes('lg')&&await p.locator('.mcard').count()===12&&await p.locator('.mas-m').count()===0&&await p.locator('.kpi').count()===4,i);}await p.context().close();
 p=await abre(enero(),{w:1366});{const i=await ids(p),t=await txt(p);T('año nuevo de quien ya la usa: conserva su ahorro y el año contra año',i.includes('r5')&&/Tienes ahorrado/.test(t)&&!/Con otro año|Con un ahorro/.test(t)&&await huecos(p)===0,[i,await huecos(p),t]);}await p.context().close();
 p=await abre(enero(),{w:390});await p.selectOption('#yr','2025');await W(p);T('el año lleno no cambia',await p.locator('.mcard').count()===12&&await p.locator('[data-poco]').count()===0);await p.context().close();
 p=await abre((()=>{const S=base();mes(S['2025'][3],{ing:100});return S;})());{const t=await txt(p);T('año sin nada: un solo aviso, sin gráficos vacíos',(t.match(/Todavía no hay datos/g)||[]).length===1&&await p.locator('#app canvas').count()===0&&!/Más adelante/.test(t));}
 await p.selectOption('#yr','2025');await W(p);T('año pasado con un mes y sin saldos: no habla de lo disponible',!/Tienes disponible/.test(await txt(p))&&await p.locator('.mcard:visible').count()===1);await p.context().close();
 p=await abre((()=>{const S=base();S['2026'][10].aho.push({c:'Fondo',m:50,f:'20'},{c:'Fondo',m:-50,f:'21'});return S;})());T('ahorro que entró y salió: siempre queda algún indicador',await p.locator('.kpi').count()>0&&!p.errs.length);await p.context().close();
 // Registrar y deshacer en vivo
 p=await abre(uno());await p.evaluate(()=>{location.hash='#resumen';});await p.locator('#fab:visible,[data-act="new"]:visible').first().click();await p.waitForSelector('#sheet');await p.click('#stype [data-g=ing]');await W(p);await p.fill('#sa','900');await p.fill('#sd','Sueldo');await p.locator('#sheet [data-src="liq:0"]:visible').first().click();await W(p);await p.locator('#sheet [data-s=save]:visible').click();await W(p);
 T('con el primer ingreso aparece «A dónde fue tu ingreso»',(await ids(p)).includes('r6')&&!/Con un ingreso/.test(await txt(p)));await p.locator('#toast [data-undo]').click();await W(p);T('y al deshacer se va',!(await ids(p)).includes('r6'));await p.context().close();
 // Inglés
 for(const c of [uno,semana,dos]){p=await abre(c(),{lang:'en'});const t=await txt(p);T('inglés',!/Más adelante|Con un|Con otro|Ingreso|Gastado|Toca|meses|Tienes|Sin datos|Suma|Cómo|Ver los/.test(t),t.match(/[^\n]*(Más adelante|Con un|Con otro|Ingreso|Gastado|Toca|meses|Tienes|Sin datos|Suma|Cómo|Ver los)[^\n]*/g));await p.context().close();}
 await b.close();console.log(`t147: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
