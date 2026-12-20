/* ---------- Tarjetas: orden, tamaño y configuración ---------- */
const LKEY=KEY+'-layout';
const DEFW={resumen:{rf:7,rk:5,r1:8,r2:4,r3:4,r4:4,ins:4,dga:12,r6:7,r7:5,r5:12,mg:12,rm:12,ra:12},mes:{mk:12,cie:12,tcm:12,mc1:4,mc2:4,mc3:4,hm1:8,ing:4,pre:7,dg:5,sem:12,ant:12,eur:4,fij:4,hor:4,bbva:4,bcp:4,oh:4,c4:4,c5:4,c6:4,c7:4,c8:4,aho:7,inv:5}};
const TYPES={r1:['bar','line'],r2:['line','bar'],r3:['bar','line'],r4:['doughnut','pie'],r5:['line','bar'],r7:['line','bar'],mc1:['doughnut','pie'],mc2:['bar','line'],mc3:['bar','doughnut']};
const TNAME={bar:'Barras',line:'Líneas',doughnut:'Dona',pie:'Torta'};
const CNAME={ins:'En resumen',mg:'Metas de ahorro',rk:'Indicadores',r1:'Ingreso, gastado y ahorrado',r2:'Ahorro e inversión sobre el ingreso',r3:'Gastos cotidianos por mes',r4:'En qué se fue el año',r6:'A dónde fue tu ingreso',r7:'Capital acumulado',r5:'Año contra año',rf:'Fondo de emergencia',rm:'Meses',ra:'Ajustes',mk:'Indicadores',mc1:'Distribución del mes',mc2:'Contra el mes anterior',mc3:'Saldo por cuenta',tcm:'Tipo de cambio del mes',hm1:'Gasto por día',ing:'Ingresos',liq:'Liquidez',pre:'Presupuesto',eur:'Apuntes',fij:'Gastos fijos',hor:'Gastos cotidianos',bbva:'BBVA',bcp:'BCP',oh:'oh!',aho:'Ahorros',inv:'Inversiones'};
const WOPT=[[3,'1/4 de ancho'],[4,'1/3 de ancho'],[6,'1/2 de ancho'],[8,'2/3 de ancho'],[9,'3/4 de ancho'],[12,'Ancho completo']];
const HOPT=[[0,'Automático'],[160,'Compacto'],[240,'Normal'],[340,'Alto'],[460,'Muy alto']];
/* El diseño también llega de un respaldo o de la nube: se valida como los datos (ids simples, ancho numérico, moneda conocida). */
function saneLay(x){
  const out={};if(!isObj(x))return out;
  Object.keys(x).forEach(g=>{const v=x[g];if(g==='__proto__'||!isObj(v)){if(g!=='__proto__'&&!isObj(v))out[g]=(typeof v==='number'||typeof v==='boolean')?v:undefined;if(out[g]===undefined)delete out[g];return;}
    const o=Object.assign({},v);o.order=Array.isArray(v.order)?v.order.filter(s=>typeof s==='string'&&/^[a-z0-9_-]{1,24}$/i.test(s)):[];
    const c={};if(isObj(v.c))Object.keys(v.c).forEach(id=>{if(!/^[a-z0-9_-]{1,24}$/i.test(id)||!isObj(v.c[id]))return;const e=Object.assign({},v.c[id]);
      if('cur' in e&&e.cur!=='S/'&&e.cur!=='$'&&e.cur!=='€')delete e.cur;if('w' in e&&!(Number.isInteger(+e.w)&&+e.w>=1&&+e.w<=12))delete e.w;else if('w' in e)e.w=+e.w;
      if('ty' in e&&(typeof e.ty!=='string'||!/^[a-z0-9_-]{1,24}$/i.test(e.ty)))delete e.ty;c[id]=e;});
    o.c=c;out[g]=o;});
  return out;
}
let LAY={};try{LAY=saneLay(JSON.parse(localStorage.getItem(LKEY)));}catch(e){LAY={};}
const localLay=()=>{try{localStorage.setItem(LKEY,JSON.stringify(LAY));}catch(e){}};
const saveLay=()=>{localLay();queueSync();};
const grp=()=>(view==='resumen'||view==='ajustes')?'resumen':'mes';
const PM=()=>({k:'q',rows:[['Necesidades','var(--c-fij)','need','max'],['Deseos','var(--c-hor)','want','max'],['Ahorro e inversión','var(--c-aho)','ai','min']]});
const SECS=['ing','liq','fij','hor','bbva','bcp','oh','c4','c5','c6','c7','c8','aho','inv'];
const L=()=>LAY[grp()]||(LAY[grp()]={order:[],c:{}});
const cs=id=>L().c[id]||(L().c[id]={});
const cwid=id=>(L().c[id]||{}).w||DEFW[grp()][id]||12;
const ctype=(id,def)=>{const t=(L().c[id]||{}).ty;return (TYPES[id]||[]).indexOf(t)>=0?t:def;};
let edit=false,vistaC=null;
/* Vista compacta de «Personalizar»: cada tarjeta se reduce a su título con su ancho real, para ver y ordenar todo el tablero junto. En escritorio viene encendida; no se guarda. */
const compacta=()=>edit&&(vistaC===null?innerWidth>=900:vistaC);

/* Con pocos datos faltan tarjetas: cada fila se reparte para no dejar huecos. El ancho que la persona eligió se respeta y no se guarda nada. */
function anchosPoco(cards){
  const W={},libre=c=>!(L().c[c.dataset.cid]||{}).w;let fila=[],s=0;
  const cierra=()=>{const f=fila.filter(libre);let r=12-s;if(r>0&&f.length){const t=f.reduce((a,c)=>a+W[c.dataset.cid],0),falta=r;f.forEach((c,i)=>{const x=i===f.length-1?r:Math.round(falta*W[c.dataset.cid]/t);W[c.dataset.cid]+=x;r-=x;});}fila=[];s=0;};
  cards.forEach(c=>{const id=c.dataset.cid,l=L().c[id]||{};if(l.hide||l.del)return;const w=cwid(id);if(s+w>12)cierra();W[id]=w;fila.push(c);s+=w;});cierra();
  return W;
}
/* El orden se guarda desde las tarjetas que hay en pantalla; las que ese mes no existen (cierre, semana, antojos, tarjetas extra)
   conservan su lugar junto a la que les precedía, así no saltan al final cuando aparecen en otro mes. */
function ordenGuarda(board){
  const hoy=[].slice.call(board.querySelectorAll('.bcard')).map(x=>x.dataset.cid),prev=L().order||[],res=hoy.slice();
  prev.forEach((id,i)=>{if(res.indexOf(id)>=0)return;let k=i-1;while(k>=0&&res.indexOf(prev[k])<0)k--;res.splice(k>=0?res.indexOf(prev[k])+1:0,0,id);});
  L().order=res;
}
function applyLayout(){
  const board=document.getElementById('board');if(!board)return;
  const l=L(),cards=[].slice.call(board.querySelectorAll('.bcard')),order=l.order||[];
  const idx=c=>{const i=order.indexOf(c.dataset.cid);if(c.dataset.cid==='lg'&&i<0&&order.indexOf('rm')>=0)return order.indexOf('rm')-.5;return i<0?1e6+cards.indexOf(c):i;};
  const orden=cards.slice().sort((a,b)=>idx(a)-idx(b)),W=board.hasAttribute('data-poco')?anchosPoco(orden):{};orden.forEach(c=>board.appendChild(c));
  cards.forEach(c=>{
    const id=c.dataset.cid,s=l.c[id]||{},w=W[id]||cwid(id);
    if(s.del){c.remove();return;}
    c.style.setProperty('--w',w);c.classList.toggle('w-s',w<6);
    c.hidden=!!s.hide;
    if(s.h){c.dataset.h='1';c.style.setProperty('--bh',s.h+'px');}else{delete c.dataset.h;c.style.removeProperty('--bh');}
    if(s.t){const t=c.querySelector('.fold-t')||c.querySelector('.ttl');if(t)t.textContent=s.t;}
    if(edit){
      [].slice.call(c.children).forEach(ch=>{ch.inert=true;});
      const tb=document.createElement('div');tb.className='ctb';
      tb.innerHTML=`<button type="button" class="gh" data-drag="1" aria-label="Mover ${esc(CNAME[id]||id)}" title="Arrastra para mover, o usa las flechas del teclado">⠿</button><button type="button" data-cfgcard="${id}" aria-label="Configurar ${esc(CNAME[id]||id)}" title="Configurar">⚙</button>`;
      c.appendChild(tb);
      if(compacta()){const w2=cwid(id),o2=WOPT.find(z=>z[0]===w2),tl=document.createElement('div');tl.className='tl';tl.inert=true;c.classList.add('tile');
        tl.innerHTML='<span class="tl-n">'+esc(s.t||CNAME[id]||((c.querySelector('.ttl')||{}).textContent||'').trim()||id)+'</span><span class="tl-w">'+(o2?o2[1]:w2+'/12 de ancho')+'</span>';c.appendChild(tl);}
      const rz=document.createElement('div');rz.className='rz';rz.dataset.rz='1';rz.title='Arrastra para cambiar el tamaño';c.appendChild(rz);
    }
  });
  board.classList.toggle('editing',edit);board.classList.toggle('compacto',compacta());
}
function editBar(){
  const hid=Object.keys(L().c).filter(k=>L().c[k].hide&&!L().c[k].del),gone=Object.keys(L().c).filter(k=>L().c[k].del);
  return `<div class="ebar"><div style="min-width:0"><b>Modo personalizar</b><div class="ms ebar-c">Arrastra ⠿ para mover y toca ⚙ para configurar cada tarjeta.</div><div class="ms ebar-l">Arrastra con ⠿, tira de la esquina para cambiar el tamaño o abre ⚙ para configurar cada tarjeta. Aplica a ${view==='resumen'?'el resumen':'todos los meses'}.</div><div class="ms ebar-l">Con el teclado: enfoca ⠿ y usa las flechas. También puedes moverla desde ⚙.</div>${hid.length?`<div class="chips"><span class="ms">Ocultas:</span>${hid.map(k=>`<span class="chip">${esc(CNAME[k]||k)}<button type="button" data-show="${k}" aria-label="Mostrar ${esc(CNAME[k]||k)}">+</button></span>`).join('')}</div>`:''}${gone.length?`<div class="chips"><span class="ms">Eliminadas:</span>${gone.map(k=>`<span class="chip">${esc(CNAME[k]||k)}<button type="button" data-undel="${k}" aria-label="Recuperar ${esc(CNAME[k]||k)}">↺</button></span>`).join('')}</div>`:''}</div><div class="pills"><button class="b" id="lvista" type="button" aria-pressed="${compacta()}">${compacta()?'Ver con contenido':'Vista compacta'}</button><button class="b" id="lreset" type="button">Restablecer diseño</button><button class="b p" id="ldone" type="button">Listo</button></div></div>`;
}
function closePanel(){const p=document.getElementById('cpanel');if(p)p.remove();}
function openPanel(id,btn){
  closePanel();
  const s=cs(id),c=btn.closest('.bcard'),ttl=c&&c.querySelector('.ttl'),tys=TYPES[id],w=cwid(id);
  const wo=WOPT.some(o=>o[0]===w)?WOPT:WOPT.concat([[w,w+'/12 de ancho']]);
  const ho=(!s.h||HOPT.some(o=>o[0]===s.h))?HOPT:HOPT.concat([[s.h,s.h+' px']]);
  const p=document.createElement('div');p.id='cpanel';p.className='cpanel';p.dataset.id=id;p.setAttribute('role','dialog');p.setAttribute('aria-label','Configurar tarjeta');
  p.innerHTML=`<div class="cph"><b>${esc(CNAME[id]||id)}</b><button type="button" data-pc="close" aria-label="Cerrar">×</button></div>
  <label>Ancho<select data-pf="w">${wo.map(o=>`<option value="${o[0]}"${o[0]===w?' selected':''}>${o[1]}</option>`).join('')}</select></label>
  <label>Alto<select data-pf="h">${ho.map(o=>`<option value="${o[0]}"${o[0]===(s.h||0)?' selected':''}>${o[1]}</option>`).join('')}</select></label>
  ${ttl?`<label>Título<input type="text" data-pf="t" value="${esc(s.t||origText(ttl))}"></label>`:''}
  ${SECS.indexOf(id)>=0?`<label>Moneda<select data-pf="cur">${['S/','€','$'].map(c=>`<option value="${c}"${curOf(id)===c?' selected':''}>${c}</option>`).join('')}</select></label><div class="ms">Los indicadores se convierten a soles con el tipo de cambio de Ajustes.</div>`:''}
  ${tys?`<label>Tipo de gráfico<select data-pf="ty">${tys.map(t=>`<option value="${t}"${ctype(id,tys[0])===t?' selected':''}>${TNAME[t]}</option>`).join('')}</select></label>`:''}
  <div class="cpm"><button class="b" type="button" data-pc="prev">↑ Mover antes</button><button class="b" type="button" data-pc="next">Mover después ↓</button></div>
  <div class="cpb"><button class="b" type="button" data-pc="hide">Ocultar</button><button class="b" type="button" data-pc="reset">Restablecer</button><button class="b" type="button" data-pc="del">Eliminar</button></div><div class="ms">Eliminar quita la tarjeta del tablero. Tus datos no se borran y puedes recuperarla arriba, en Eliminadas.</div>`;
  document.body.appendChild(p);
  const r=btn.getBoundingClientRect(),pw=Math.min(268,innerWidth-16);
  p.style.width=pw+'px';p.style.left=Math.max(8,Math.min(r.right-pw,innerWidth-pw-8))+'px';
  p.style.top=Math.max(8,Math.min(r.bottom+6,innerHeight-p.offsetHeight-8))+'px';
}
function seguir(e,onMove,onEnd){
  const mv=ev=>{if(ev.pointerId===e.pointerId)onMove(ev);};
  const parar=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);};
  const up=ev=>{if(ev.pointerId!==e.pointerId)return;parar();onEnd(ev.type==='pointercancel');};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  return parar;
}
/* Mover tarjetas: avisos, animación y destino */
function decir(x){let a=document.getElementById('vivo');if(!a){a=document.createElement('div');a.id='vivo';a.className='sr';a.setAttribute('role','status');document.body.appendChild(a);}a.textContent='';setTimeout(()=>{a.textContent=x;},30);}
const visibles=board=>[].slice.call(board.querySelectorAll('.bcard')).filter(x=>!x.hidden);
/* Mueve en el DOM y anima lo que se corre, para que se vea adónde va cada tarjeta */
function flip(board,fn){
  const v=visibles(board),a=new Map(v.map(x=>[x,x.getBoundingClientRect()]));
  fn();
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!v[0]||!v[0].animate)return;
  v.forEach(x=>{const p=a.get(x),n=x.getBoundingClientRect(),dx=p.left-n.left,dy=p.top-n.top;if(Math.abs(dx)>1||Math.abs(dy)>1)x.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:170,easing:'ease-out'});});
}
function posTxt(c,board){const v=visibles(board);return T(CNAME[c.dataset.cid]||c.dataset.cid)+'. '+T('Posición '+(v.indexOf(c)+1)+' de '+v.length);}
/* Un paso antes o después (teclado y botones de ⚙): lo mismo que arrastrar, sin arrastrar */
function moveCard(c,dir){
  const board=document.getElementById('board');if(!board||!c)return false;
  const v=visibles(board),i=v.indexOf(c),j=i+dir;
  if(i<0)return false;
  if(j<0||j>=v.length){decir(T(dir<0?'Ya es la primera':'Ya es la última'));return false;}
  flip(board,()=>{if(dir<0)board.insertBefore(c,v[j]);else board.insertBefore(c,v[j].nextSibling);});
  ordenGuarda(board);saveLay();decir(posTxt(c,board));
  return true;
}
function startDrag(e,c,board){
  const id=c.dataset.cid,gh=document.createElement('div'),ds=document.createElement('div');
  gh.className='dghost';gh.textContent=T(CNAME[id]||id);gh.setAttribute('aria-hidden','true');ds.className='dropslot';ds.hidden=true;ds.setAttribute('aria-hidden','true');
  document.body.appendChild(gh);document.body.appendChild(ds);c.classList.add('dragging');document.body.classList.add('arrastrando');
  let px=e.clientX,py=e.clientY,raf=0,dest=null,llave='',slot=null,fin=false,parar=()=>{};
  const clave=a=>a.map(x=>x.dataset.cid).join();
  const poner=()=>{gh.style.transform='translate('+(px+14)+'px,'+(py+14)+'px)';};
  /* El cuadro punteado se ve donde la tarjeta quedará de verdad: se la pone ahí un instante, se mide y se devuelve (la cuadrícula acomoda por orden y ancho, no por vecindad) */
  const pinta=()=>{
    if(!slot){ds.hidden=true;return;}
    const hh=(document.getElementById('hdr')||{}).offsetHeight||0,top=Math.max(slot.y-scrollY,hh+4),bot=slot.y+slot.h-scrollY;
    if(bot-top<10||top>innerHeight){ds.hidden=true;return;}
    ds.hidden=false;ds.style.left=slot.x+'px';ds.style.top=top+'px';ds.style.width=slot.w+'px';ds.style.height=(bot-top)+'px';
  };
  const calcula=()=>{
    const r0=c.getBoundingClientRect();let best=null,bd=Infinity;
    if(!(px>=r0.left&&px<=r0.right&&py>=r0.top&&py<=r0.bottom))board.querySelectorAll('.bcard').forEach(o=>{if(o===c||o.hidden)return;const r=o.getBoundingClientRect(),dx=Math.max(r.left-px,0,px-r.right),dy=Math.max(r.top-py,0,py-r.bottom),d=dx*dx+dy*dy;if(d<bd){bd=d;best=o;}});
    if(!best){dest=null;slot=null;llave='';pinta();return;}
    const rc=best.getBoundingClientRect(),ancha=rc.width>=board.getBoundingClientRect().width*.9,antes=ancha?py<rc.top+rc.height/2:px<rc.left+rc.width/2;
    if(antes&&best.previousElementSibling===c||!antes&&best.nextElementSibling===c){dest=null;slot=null;llave='';pinta();return;}
    const k=best.dataset.cid+(antes?'<':'>');
    if(k===llave&&dest){pinta();return;}
    llave=k;dest={best,antes};
    const sig=c.nextSibling,y0=scrollY;
    if(antes)board.insertBefore(c,best);else board.insertBefore(c,best.nextSibling);
    const lr=c.getBoundingClientRect();slot={x:lr.left,y:lr.top+scrollY,w:lr.width,h:lr.height};
    if(sig)board.insertBefore(c,sig);else board.appendChild(c);
    if(scrollY!==y0)scrollTo(0,y0);
    pinta();
  };
  /* Cerca del borde, la pantalla sigue desplazándose aunque el puntero esté quieto; más rápido cuanto más cerca */
  const bucle=()=>{const z=Math.max(90,((document.getElementById('hdr')||{}).offsetHeight||0)+40);let v=0;if(py<z)v=-Math.ceil((z-py)/z*20);else if(py>innerHeight-90)v=Math.ceil((py-(innerHeight-90))/90*20);if(v){scrollBy(0,v);calcula();}else pinta();raf=requestAnimationFrame(bucle);};
  const termina=cancelado=>{
    if(fin)return;fin=true;parar();removeEventListener('keydown',tecla,true);cancelAnimationFrame(raf);gh.remove();ds.remove();c.classList.remove('dragging');document.body.classList.remove('arrastrando');
    if(cancelado||!dest){if(cancelado)decir(T('Movimiento cancelado'));return;}
    const antes=dest.antes,best=dest.best;
    flip(board,()=>{if(antes)board.insertBefore(c,best);else board.insertBefore(c,best.nextSibling);});
    ordenGuarda(board);saveLay();decir(posTxt(c,board));
    c.classList.add('aterrizo');setTimeout(()=>c.classList.remove('aterrizo'),900);
  };
  const tecla=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();termina(true);}};
  addEventListener('keydown',tecla,true);
  poner();raf=requestAnimationFrame(bucle);
  parar=seguir(e,ev=>{px=ev.clientX;py=ev.clientY;poner();calcula();},termina);
}
function startResize(e,c,board){
  const id=c.dataset.cid,w0=cwid(id),h0=c.getBoundingClientRect().height,colW=(board.getBoundingClientRect().width+16)/12,lb=document.createElement('div'),tile=c.classList.contains('tile');
  lb.className='rzlabel';lb.setAttribute('aria-hidden','true');document.body.appendChild(lb);
  const poner=(x,y)=>{const w=cwid(id),o=WOPT.find(z=>z[0]===w),h=cs(id).h;lb.textContent=T(o?o[1]:w+'/12 de ancho')+(h&&!tile?' · '+h+' px':'');lb.style.transform='translate('+(x+14)+'px,'+(y+14)+'px)';};
  poner(e.clientX,e.clientY);
  seguir(e,ev=>{
    if(innerWidth>680){const w=Math.max(2,Math.min(12,Math.round(w0+(ev.clientX-e.clientX)/colW)));cs(id).w=w;c.style.setProperty('--w',w);c.classList.toggle('w-s',w<6);
      const tw=c.querySelector('.tl-w');if(tw){const o=WOPT.find(z=>z[0]===w);tw.textContent=T(o?o[1]:w+'/12 de ancho');}}
    const dy=ev.clientY-e.clientY;
    /* En la vista compacta el alto no cuenta: solo el ancho; el alto guardado no se toca */
    if(!tile&&(Math.abs(dy)>12||cs(id).h)){const h=Math.max(120,Math.min(900,Math.round(h0+dy)));cs(id).h=h;c.dataset.h='1';c.style.setProperty('--bh',h+'px');}
    poner(ev.clientX,ev.clientY);
  },()=>{lb.remove();saveLay();});
}
