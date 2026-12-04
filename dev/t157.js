// t157: pantalla de acceso y alta con la piel Cuadre (4 dic. 2026): ficha de bordes rectos con sombra dura y fondo cuadriculado;
// correo y contraseña con el borde de la app (antes salían con el borde hundido del navegador) en los tres estilos. Datos inventados.
const {chromium}=require('playwright');const fs=require('fs');
const stub=eval(fs.readFileSync(__dirname+'/t73.js','utf8').match(/const stub=(`[\s\S]*?`);/)[1]);
let ok=0,bad=0;const T=(n,c,x)=>{c?ok++:(bad++,console.log('FALLA',n,x===undefined?'':JSON.stringify(x)));};
(async()=>{const b=await chromium.launch();
 for(const [skin,theme,w,ses] of [['cuadre','light',1366],['cuadre','dark',390],['cuadre','light',390,1],['escalon','light',390],['original','dark',1366]]){
  const c=await b.newContext({viewport:{width:w,height:860},isMobile:w<500,hasTouch:w<500});
  await c.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765')?r.continue():r.abort());
  await c.addInitScript(s=>{(0,eval)(s);},stub+(ses?`window.__sess={user:{id:'u1',email:'a@b.pe'}};`:''));
  await c.addInitScript(([k,t])=>{localStorage.setItem('mis-finanzas-prototipo-v1-skin',k);localStorage.setItem('mis-finanzas-prototipo-v1-tema',t);},[skin,theme]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://127.0.0.1:8765/wrap-repo.html');await p.waitForSelector('.authbox');await p.waitForTimeout(400);
  const n=`${skin} ${theme} ${w}${ses?' alta':''}`;
  const s=await p.evaluate(()=>{const bx=document.querySelector('.authbg .authbox'),cs=getComputedStyle(bx),bg=getComputedStyle(document.querySelector('.authbg')),pb=document.querySelector('.authbox .b.p');
   const ins=[...document.querySelectorAll('.authbox input[type=email],.authbox input[type=password]')].map(i=>getComputedStyle(i).borderTopStyle);
   return{r:parseFloat(cs.borderTopLeftRadius),sh:cs.boxShadow,grid:bg.backgroundImage,ins,pbs:pb?getComputedStyle(pb).boxShadow:'',over:document.documentElement.scrollWidth>innerWidth};});
  if(skin==='cuadre'){
   T(n+': ficha de bordes rectos',s.r<=4,s.r);
   T(n+': sombra dura (sin difuminar)',/6px 6px 0px/.test(s.sh),s.sh);
   T(n+': fondo cuadriculado',/linear-gradient/.test(s.grid),s.grid);
   T(n+': botón principal con sombra dura',/3px 3px 0px/.test(s.pbs),s.pbs);
  }else T(n+': los otros estilos conservan su forma',s.r>4&&!/6px 6px 0px/.test(s.sh),s);
  if(!ses)T(n+': correo y contraseña con borde de la app',s.ins.length===2&&s.ins.every(x=>x==='solid'),s.ins);
  T(n+': sin desborde ni errores',!s.over&&!errs.length,errs);await c.close();}
 await b.close();console.log(`t157: ${ok} bien, ${bad} mal`);process.exit(bad?1:0);})().catch(e=>{console.log(e);process.exit(1)});
