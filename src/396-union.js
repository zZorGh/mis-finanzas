
/* ---------- Unión por id (12 dic. 2026, ADR-048) ----------
   Dos dispositivos que editaron por su lado se unen solos si no tocaron lo mismo: se compara, fila a fila, lo de aquí, lo de la cuenta
   y la última versión que ambos conocían (la «base», con la huella de cada fila). Se une dentro de un sobre estrecho; fuera de él
   (misma fila cambiada en los dos lados, ajustes cambiados en los dos, cuentas distintas, filas sin id, base que no es la versión
   conocida) todo sigue como antes: sale «Resolver». Antes de aplicar se guarda una copia de lo de aquí. */
const BKEY=KEY+'-base';/* empieza con KEY: se borra al cerrar sesión */
const hFila=s=>idLegacy(s).slice(1)+idLegacy(s.length+'|'+s).slice(1);
/* Forma canónica: 16 columnas y la columna 16 con sus claves en orden y sin `_d` (lo que la fila movió de su cuenta se calcula al cargar las filas antiguas: no es una edición) */
const canon=r=>{const c=r.slice(0,16);while(c.length<16)c.push('');if(typeof c[15]==='string'&&c[15]){try{const o=JSON.parse(c[15]),n={};Object.keys(o).sort().forEach(k=>{if(k!=='_d')n[k]=o[k];});c[15]=JSON.stringify(n);}catch(e){}}return c;};
const hRow=r=>hFila(JSON.stringify(canon(r)));
const hEstr=r=>{const c=canon(r);c[5]=0;return hRow(c);};/* una cuenta de liquidez sin su monto: el monto se une por diferencia */
const normCfg=t=>{try{const o=JSON.parse(t);if(!isObj(o))return String(t||'');delete o.tarjetasD;delete o.idV;return JSON.stringify(o);}catch(e){return String(t||'');}};
/* Filas de la nube → mapa clave → fila. Un movimiento se reconoce por su id; una cuenta, por su posición; lo demás, por mes y tipo */
function claveFilas(rows){
  const mp=new Map(),orden=[],cont={};let mal=false;
  rows.forEach(r=>{
    const y=String(r[0]),mo=r[1],ap=String(r[3]||'');let k;
    if(ap.charAt(0)==='_')k='a|'+y+'|'+mo+'|'+ap;
    else if(ap==='Apuntes'||ap===APART.liq){const g=ap+'|'+y+'|'+mo;cont[g]=(cont[g]||0)+1;k=(ap==='Apuntes'?'e|':'q|')+y+'|'+mo+'|'+cont[g];}
    else{let id='';try{id=JSON.parse(r[15]).id||'';}catch(e){}if(!id||typeof id!=='string'){mal=true;return;}k='m|'+id;}
    if(mp.has(k)){mal=true;return;}
    mp.set(k,r);orden.push(k);
  });
  return {mp,orden,mal};
}
const ADOS=r=>String(r[0])+'|'+r[1];
function guardaBase(rows,conf,stamp){
  try{
    const cl=claveFilas(rows);if(cl.mal||!stamp){localStorage.removeItem(BKEY);return;}
    const h={},v={};cl.orden.forEach(k=>{const r=cl.mp.get(k);if(k[0]==='q'){h[k]=hEstr(r);v[k]=+r[5]||0;}else h[k]=hRow(r);});
    const c={};(conf||[]).forEach(x=>{if(Array.isArray(x))c[x[0]]=x[1];});
    localStorage.setItem(BKEY,JSON.stringify({stamp,h,v,cfg:normCfg(c.cfg),lay:c.layout||''}));
  }catch(e){try{localStorage.removeItem(BKEY);}catch(x){}}
}
function leeBase(){try{const b=JSON.parse(localStorage.getItem(BKEY)||'null');return b&&isObj(b.h)&&isObj(b.v)&&b.stamp?b:null;}catch(e){return null;}}
/* L = filas de aquí, R = filas de la cuenta. Devuelve {ok:true,rows} o {ok:false,razon} */
function unirFilas(base,L,R){
  const a=claveFilas(L),b=claveFilas(R),no=razon=>({ok:false,razon});
  if(a.mal||b.mal)return no('sinid');
  const qs=c=>c.orden.filter(k=>k[0]==='q').sort().join(',');
  if(qs(a)!==qs(b))return no('cuentas');
  const auxCambio=k=>{const x=k.split('|'),ka='a|'+x[1]+'|'+x[2]+'|_Liq',h0=base.h[ka],l=a.mp.get(ka),r=b.mp.get(ka);return (l?hRow(l):undefined)!==h0||(r?hRow(r):undefined)!==h0;};
  const out=[];
  for(const k of b.orden){
    const r=b.mp.get(k),l=a.mp.get(k),h0=base.h[k];
    if(k[0]==='q'){
      if(!l)return no('cuentas');
      const sb=h0,sl=hEstr(l),sr=hEstr(r);
      if(sl!==sb&&sr!==sb&&sl!==sr)return no('cuenta');
      const ab=+base.v[k]||0,al=+l[5]||0,ar=+r[5]||0,cl=Math.abs(al-ab)>=.005,cr=Math.abs(ar-ab)>=.005;
      const fila=(sl!==sb?l:r).slice();
      if(cl&&cr){if(auxCambio(k))return no('saldo');fila[5]=Math.round((al+ar-ab)*100)/100;}
      else fila[5]=cl?al:ar;
      out.push(fila);continue;
    }
    if(!l){if(h0===undefined)out.push(r);else if(hRow(r)===h0)continue;else return no('borrada');continue;}
    const hl=hRow(l),hr=hRow(r);
    if(hl===hr){out.push(r);continue;}
    if(h0===undefined)return no('idrepetido');
    if(hl===h0){out.push(r);continue;}
    if(hr===h0){out.push(l);continue;}
    return no('misma');
  }
  for(const k of a.orden){
    if(b.mp.has(k))continue;const l=a.mp.get(k),h0=base.h[k];
    if(k[0]==='q')return no('cuentas');
    if(h0===undefined){out.push(l);continue;}
    if(hRow(l)===h0)continue;
    return no('borrada');
  }
  return {ok:true,rows:out};
}
/* Ajustes y disposición: se toma el lado que cambió; si cambiaron los dos, no se une */
function unirTexto(base,l,r,norm){
  const bl=norm?norm(l):l,br=norm?norm(r):r;
  if(bl===br)return {ok:true,t:l};
  if(bl===base)return {ok:true,t:r};
  if(br===base)return {ok:true,t:l};
  return {ok:false};
}
async function unirSolo(){
  if(sync.uniendo||!backend||backend.name!=='sb'||sync.state!=='conflict'||(sync.unidos||0)>=3)return false;
  sync.uniendo=true;
  try{
    const base=leeBase();if(!base||base.stamp!==sync.stamp)return false;
    if(ocupado()||(ent&&ent.edit)){sync.uneReintento=(sync.uneReintento||0)+1;if(sync.uneReintento<=6)setTimeout(unirSolo,15000);return false;}
    const rev=sync.rev||0,d=await backend.read(),R=(d.reg||[]).filter(Array.isArray);
    if(!R.length||!d.stamp||d.stamp===sync.stamp||(sync.rev||0)!==rev||sync.state!=='conflict'||authLocked||tabClash)return false;
    const c={};(d.conf||[]).forEach(x=>{if(Array.isArray(x))c[x[0]]=x[1];});
    const L=toRows(true),cl=unirTexto(base.cfg,JSON.stringify(cfg),c.cfg||'',normCfg),ly=unirTexto(base.lay,JSON.stringify(LAY),c.layout||'');
    if(!cl.ok||!ly.ok)return false;
    const m=unirFilas(base,L,R);if(!m.ok)return false;
    const pre=copiaDe('unir',S,cfg,LAY);if(!guardaCopia(pre))return false;
    const conf=[['cfg',normCfgSinD(cl.t)],['layout',ly.t],['guardado',d.stamp]];
    clearTimeout(sync.timer);applyRemote(m.rows,conf);
    guardaBase(R,d.conf||[],d.stamp);
    sync.stamp=d.stamp;sync.dirty=true;sync.autoOnly=false;sync.tried=[];sync.solos=0;sync.again=false;sync.unidos=(sync.unidos||0)+1;sync.uneReintento=0;sync.state='dirty';
    fresco.d=null;lastUndo=null;localSave();persistSync();render();updateChip();
    toast('Se unieron los cambios de tus dos dispositivos.');
    sync.uniendo=false;await pushNow(false);return true;
  }catch(e){/* sin red o lectura lenta: se reintenta unas veces; si no, queda «Resolver» */sync.uneReintento=(sync.uneReintento||0)+1;if(sync.uneReintento<=4)setTimeout(unirSolo,20000);return false;}
  finally{sync.uniendo=false;}
}
/* El mirror de tarjetas extra se recalcula al guardar: se quita para que no resucite filas que el otro lado borró */
function normCfgSinD(t){try{const o=JSON.parse(t);if(isObj(o)){delete o.tarjetasD;return JSON.stringify(o);}}catch(e){}return t;}
