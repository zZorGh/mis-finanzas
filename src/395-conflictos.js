
/* ---------- Conflictos reales: este equipo y la cuenta cambiaron cada uno por su lado ----------
   Se ven las diferencias, la persona elige un lado y lo descartado queda como copia en este equipo (no en el historial de la
   cuenta: allí solo cabe una versión por día y tipo). Si no se tocó lo mismo, antes de llegar aquí se une sola (396-union.js, ADR-048). */
const DKEY=KEY+'-descartado';/* empieza con KEY: se borra al cerrar sesión */
function copiasDesc(){try{const a=JSON.parse(localStorage.getItem(DKEY)||'[]');return Array.isArray(a)?a.filter(x=>isObj(x)&&isObj(x.S)&&isObj(x.cfg)):[];}catch(e){return [];}}
/* Se guardan las 3 últimas; si no caben, al menos la nueva. false = no se pudo y no se descarta nada */
function guardaCopia(x){const t=copiasDesc(),u=t.filter(q=>q.lado==='unir'),m=t.filter(q=>q.lado!=='unir');/* la copia de antes de una unión tiene su propio lugar: no desplaza las tres que eligió la persona */
  const a=x.lado==='unir'?[x].concat(m.slice(0,3)):[x].concat(m).slice(0,3).concat(u);while(a.length){try{localStorage.setItem(DKEY,JSON.stringify(a));return true;}catch(e){a.pop();}}return false;}
const copiaDe=(lado,s,c,l)=>({v:1,t:Date.now(),lado,S:s,cfg:c,LAY:l});
const archivoCopia=x=>saveFile('mis-finanzas-copia-descartada-'+BK()+'.json',JSON.stringify({v:1,fecha:BK(),S:x.S,cfg:x.cfg,LAY:x.LAY},null,1));
const LADOS={equipo:'Lo que había en este equipo',cuenta:'Lo que había en tu cuenta',antes:'Lo de antes de recuperar una copia',unir:'Lo de este equipo antes de unir los cambios'};
function copiasHtml(){
  const a=copiasDesc();if(!a.length)return '';
  return '<div class="dcop"><b>Copias de lo descartado</b>'+a.map((x,i)=>'<div class="dc1"><span class="ms"><span>'+(LADOS[x.lado]||LADOS.equipo)+'</span> · <span data-notr>'+esc(new Date(+x.t||0).toLocaleString(LANG==='en'?'en-US':'es-PE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'America/Lima'}))+'</span></span><span class="qa"><button class="b" type="button" data-dcopia="rec" data-i="'+i+'">Recuperar</button><button class="b" type="button" data-dcopia="des" data-i="'+i+'">Descargar</button></span></div>').join('')+'</div>';
}
/* Recuperar intercambia: lo de ahora pasa a ser la copia, así también se puede volver atrás */
function recuperaCopia(i){
  const a=copiasDesc(),x=a[i];if(!x||!confirm(T('Se reemplaza lo que ves ahora por esa copia. Lo de ahora quedará guardado como copia. ¿Seguir?')))return;
  const texto=JSON.stringify({v:1,S:x.S,cfg:x.cfg,LAY:x.LAY});a[i]=copiaDe('antes',S,cfg,LAY);
  try{localStorage.setItem(DKEY,JSON.stringify(a));}catch(e){toast('No hay espacio en este equipo para guardar la copia.');return;}
  restoreFrom(texto);
}

/* Lo que dice la cuenta, sin aplicarlo */
function leeCuenta(d){
  const conf={};(d.conf||[]).forEach(r=>{conf[r[0]]=r[1];});
  let c=cfg,l=LAY;try{if(conf.cfg)c=saneCfg(JSON.parse(conf.cfg));if(conf.layout)l=saneLay(JSON.parse(conf.layout));}catch(e){}
  const ys=fromRows(d.reg.filter(Array.isArray));
  Object.keys(S).forEach(y=>{if(!ys[y])ys[y]=Array.from({length:12},blank);});
  return {S:saneS(ys),cfg:c,LAY:l,stamp:d.stamp||conf.guardado||''};
}
const SECN_C={ing:'Ingreso',fij:'Gasto fijo',hor:'Cotidiano',aho:'Ahorro',inv:'Inversión'};
function movsDe(s){
  const out=[];
  Object.keys(s).sort().forEach(y=>s[y].forEach((m,mi)=>ID_SECS.forEach(sec=>{if(sec==='liq')return;(m[sec]||[]).forEach(r=>{
    if(!String(r.c||'').trim()&&!+r.m)return;
    out.push({id:r.id||'',y,mi,sec,r,sig:JSON.stringify([y,mi,sec,String(r.c||'').trim(),+r.m||0,r.cur||'',String(r.f||''),r.src||'',r.card||'',r.k||'',r.t||'',r.v===undefined?'':r.v])});
  });})));
  return out;
}
/* Primero se emparejan los idénticos (aunque no tengan id, de versiones anteriores); lo que queda, por id: eso es «distinto» */
function difMovs(aqui,alla){
  const libres=new Map();alla.forEach(x=>{if(!libres.has(x.sig))libres.set(x.sig,[]);libres.get(x.sig).push(x);});
  const usados=new Set(),resto=aqui.filter(x=>{const l=libres.get(x.sig);if(l&&l.length){usados.add(l.shift());return false;}return true;});
  const porId=new Map();alla.forEach(x=>{if(!usados.has(x)&&x.id)porId.set(x.id,x);});
  const soloAqui=[],distintos=[];
  resto.forEach(x=>{const o=x.id&&porId.get(x.id);if(o){distintos.push([x,o]);porId.delete(x.id);usados.add(o);}else soloAqui.push(x);});
  return {soloAqui,soloCuenta:alla.filter(x=>!usados.has(x)),distintos};
}
const movMonto=x=>(x.r.cur||curOf(x.sec))+' '+num2(+x.r.m||0);
const movLinea=x=>'<span data-notr>'+esc((x.r.f||(x.mi+1))+(String(x.y)!==String(now.getFullYear())?' '+x.y:'')+' · '+(String(x.r.c||'').trim()||'—'))+'</span> · <span>'+(SECN_C[x.sec]||esc(BANKN[x.sec]||x.sec))+'</span> <b data-notr>'+esc(movMonto(x))+'</b>';
function listaDif(titulo,filas){
  if(!filas.length)return '';
  return '<div class="cfg1"><h3>'+titulo+' ('+filas.length+')</h3><ul>'+filas.slice(0,8).map(f=>'<li>'+f+'</li>').join('')+'</ul>'+(filas.length>8?'<div class="ms">y '+(filas.length-8)+' más</div>':'')+'</div>';
}
function saldosDif(otro){
  const y=String(now.getFullYear()),i=now.getMonth(),a=((S[y]||[])[i]||{}).liq||[],b=((otro[y]||[])[i]||{}).liq||[],out=[];
  for(let j=0;j<Math.max(a.length,b.length);j++){const p=a[j]||{},q=b[j]||{};if(Math.abs((+p.m||0)-(+q.m||0))<.005)continue;
    out.push('<span data-notr>'+esc(p.c||q.c||'—')+'</span>: <span>en este equipo</span> <b data-notr>'+esc(fmtC('liq',+p.m||0))+'</b> · <span>en tu cuenta</span> <b data-notr>'+esc(fmtC('liq',+q.m||0))+'</b>');}
  return out;
}

async function openConflicto(aviso){
  closeSheet();closePanel();sheetFrom=document.activeElement;
  const bg=document.createElement('div');bg.id='sheetbg';bg.className='sheetbg';
  const sh=document.createElement('div');sh.id='sheet';sh.className='sheet conf';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label','Cambios en dos lugares');
  sh.innerHTML='<div class="sh-h"><b>Cambios en dos lugares</b><button type="button" data-s="close" aria-label="Cerrar">×</button></div><div id="cf-cuerpo"><div class="ms" role="status">Leyendo tu cuenta…</div></div>';
  document.body.append(bg,sh);sh.querySelector('button').focus();bg.addEventListener('click',closeSheet);
  const cuerpo=sh.querySelector('#cf-cuerpo');let otro=null,datos=null,hecho=false,sinCopia=null;
  sh.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.s==='close'){closeSheet();return;}
    if(b.dataset.cf==='otra'){openConflicto();return;}
    if(b.dataset.cf==='bajar'&&sinCopia){archivoCopia(sinCopia);return;}
    const lado=b.dataset.cf;if((lado!=='equipo'&&lado!=='cuenta')||!otro||hecho)return;
    hecho=true;sh.querySelectorAll('[data-cf]').forEach(x=>{x.disabled=true;});
    /* Antes de descartar nada, la copia del otro lado tiene que estar guardada */
    const falla=x=>{sinCopia=x;cuerpo.innerHTML='<div class="ms err" role="alert">No hay espacio en este equipo para guardar la copia, así que no se descartó nada.</div><div class="qa"><button class="b" type="button" data-cf="bajar">Descargar esa copia</button></div>';};
    if(lado==='cuenta'){
      let actual;try{actual=await backend.stamp();}catch(x){hecho=false;sh.querySelectorAll('[data-cf]').forEach(z=>{z.disabled=false;});toast('No pude leer tu cuenta. Revisa tu conexión.');return;}
      if(!sh.isConnected)return;
      if(actual!==null&&actual!==otro.stamp){openConflicto('Tu cuenta cambió mientras mirabas. Revisa otra vez.');return;}
      const mia=copiaDe('equipo',S,cfg,LAY);if(!guardaCopia(mia)){falla(mia);return;}
      closeSheet();sync.solos=0;adoptaNube(datos,false);toast('Listo. Lo de este equipo quedó como copia en Ajustes.');
    }else{
      const suya=copiaDe('cuenta',otro.S,otro.cfg,otro.LAY);if(!guardaCopia(suya)){falla(suya);return;}
      closeSheet();
      /* Escritura condicional sobre la versión que se mostró: si cambió otra vez, vuelve a salir el conflicto */
      sync.stamp=otro.stamp;sync.tried=[];sync.solos=0;sync.autoOnly=false;sync.dirty=true;sync.state='dirty';persistSync();updateChip();
      await pushNow(false);
      if(sync.state==='saved')toast('Listo. Lo de tu cuenta quedó como copia en Ajustes.');else if(sync.state==='conflict')openConflicto('Tu cuenta cambió mientras mirabas. Revisa otra vez.');
    }
  });
  try{datos=await backend.read();if(!datos.reg.length)throw new Error('vacía');idsAsegura();otro=leeCuenta(datos);}
  catch(e){if(sh.isConnected)cuerpo.innerHTML='<div class="ms err" role="alert">No pude leer tu cuenta. Revisa tu conexión.</div><div class="qa"><button class="b" type="button" data-cf="otra">Reintentar</button></div>';return;}
  if(!sh.isConnected)return;
  const d=difMovs(movsDe(S),movsDe(otro.S));
  const listas=listaDif('Solo en este equipo',d.soloAqui.map(movLinea))+listaDif('Solo en tu cuenta',d.soloCuenta.map(movLinea))
    +listaDif('Distintos',d.distintos.map(p=>movLinea(p[0])+' · <span>en tu cuenta</span> <b data-notr>'+esc(movMonto(p[1]))+'</b>'))+listaDif('Saldos de hoy',saldosDif(otro.S));
  cuerpo.innerHTML=(aviso?'<div class="ms err" role="alert">'+aviso+'</div>':'')
    +'<p class="ms">Elige con qué quedarte. Lo que descartes se guarda como copia en este equipo.</p>'
    +(listas||'<p class="ms">Los movimientos y los saldos de hoy son iguales; cambian ajustes u otros datos.</p>')
    +'<p class="ms">Un movimiento puede estar en un solo lado porque se anotó allí o porque se borró en el otro. Los ajustes salen del lado que elijas.</p>'
    +'<div class="cfbt"><button class="b p" type="button" data-cf="equipo">Quedarme con lo de este equipo</button><button class="b p" type="button" data-cf="cuenta">Quedarme con lo de mi cuenta</button><button class="b" type="button" data-s="close">Decidir después</button></div>';
}

/* Aviso fijo mientras haya conflicto: en el celular el indicador es solo un punto */
function avisoConflicto(){
  const hay=!!(backend&&backend.name==='sb'&&sync.state==='conflict');let b=document.getElementById('confbar');
  document.body.classList.toggle('hayconf',hay);
  if(!hay){if(b)b.remove();return;}
  if(b)return;
  b=document.createElement('div');b.id='confbar';b.className='confbar';b.setAttribute('role','alert');
  b.innerHTML='<span><b>Cambios en dos lugares.</b> Nada de aquí se sube hasta que elijas.</span><button class="b" type="button">Resolver</button>';
  b.querySelector('button').addEventListener('click',()=>openConflicto());
  document.body.appendChild(b);
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dcopia]');if(!b)return;const i=+b.dataset.i,x=copiasDesc()[i];if(!x)return;if(b.dataset.dcopia==='rec')recuperaCopia(i);else archivoCopia(x);});
