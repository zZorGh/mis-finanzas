/* ---------- Detalle de un mes ---------- */
const inp=(s,i,k,v,t,ph)=>`<input id="${s}-${i}-${k}" data-s="${s}" data-i="${i}" data-k="${k}" type="${t}" ${t==='number'?'step="0.01" inputmode="decimal" value="'+esc(v?v:'')+'"':'value="'+esc(v)+'"'} placeholder="${esc(ph)}" aria-label="${esc(ph==='0.00'?'Monto':ph)}">`;
const catSel=(s,i,g)=>`<select class="f" id="${s}-${i}-k" data-s="${s}" data-i="${i}" data-k="k" aria-label="Grupo">${GRUPOS3.map(x=>`<option value="${GNOM[x[0]]}"${x[0]===g?' selected':''}>${x[1]}</option>`).join('')}</select>`;
const del=(s,i)=>`<button type="button" class="x" data-del="${s}" data-i="${i}" aria-label="Quitar fila">×</button>`;
const TPL={ing:'1fr 58px 90px 44px',gas:'1fr 88px 112px 58px 44px',aho:'1fr 90px 58px 44px',bnk:'1fr 100px 44px'};
const EDITABLE=['ing','fij','hor','aho','inv'];
const act=(s,i)=>`<div class="rwx">${EDITABLE.indexOf(s)>=0?`<button type="button" class="x ed-row" data-edit="${s}" data-i="${i}" aria-label="Editar fila" title="Editar"><svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>`:''}<button type="button" class="x" data-del="${s}" data-i="${i}" aria-label="Quitar fila">×</button></div>`;
const HEAD={ing:['Concepto','Fecha','Monto',''],gas:['Concepto','Monto','Grupo','Fecha',''],aho:['Cuenta','Saldo','Fecha',''],bnk:['Concepto','Monto','']};
const mInp=(s,i,r,ph)=>{const v=inp(s,i,'m',r.m,'number',ph||'0.00');return (r.cur&&r.cur!==curOf(s))?`<span class="mwrap"><b class="curb" aria-hidden="true">${r.cur}</b>${v}</span>`:v;};
function rowsHtml(m,s,t){return m[s].map((r,i)=>{
  if(s==='liq'&&liqOculta(r))return'';
  let c='';
  if(t==='ing')c=inp(s,i,'c',r.c,'text','Concepto')+inp(s,i,'f',r.f,'text','Fecha')+mInp(s,i,r);
  else if(t==='gas')c=inp(s,i,'c',r.c,'text','Concepto')+mInp(s,i,r)+catSel(s,i,grupoDe(s,r))+inp(s,i,'f',r.f,'text','Fecha');
  else if(t==='aho')c=inp(s,i,'c',r.c,'text','Cuenta')+mInp(s,i,r)+inp(s,i,'f',r.f,'text','Fecha');
  else c=inp(s,i,'c',r.c,'text','Concepto')+(s==='liq'?`<span class="liq-mro${+r.m<0?' neg':''}" id="${s}-${i}-m">${fmtC('liq',+r.m||0)}</span>`:mInp(s,i,r));
  return `<div class="rw${t==='bnk'?'':' r'+t}" style="grid-template-columns:${TPL[t]}">${c}${act(s,i)}</div>`;}).join('');}
const FOLDK=KEY+'-fold';let FOLD={};try{FOLD=JSON.parse(localStorage.getItem(FOLDK))||{};}catch(e){FOLD={};}
const isFold=s=>false;
function secHead(s,title,extra,solid){return `<div class="sh${solid?' solid':''}"><i></i><h2 class="ttl"><span class="fold-t">${title}</span></h2>${extra||''}</div>`;}
const ADDL={ing:'+ Agregar ingreso',fij:'+ Agregar gasto fijo',hor:'+ Agregar gasto cotidiano',inv:'+ Agregar inversión',bbva:'+ Agregar consumo',bcp:'+ Agregar consumo',oh:'+ Agregar consumo',c4:'+ Agregar consumo',c5:'+ Agregar consumo',c6:'+ Agregar consumo',c7:'+ Agregar consumo',c8:'+ Agregar consumo'};
const EMPTYTXT={ing:'Todavía no registras ingresos este mes.',fij:'Sin gastos fijos este mes. En «Cierre de mes» puedes cargar tus recurrentes.',hor:'Sin gastos cotidianos este mes.',inv:'Sin inversiones este mes.'};
/* Las listas del mes se ven de lo más reciente a lo más antiguo. Solo cambia el orden en pantalla: m[s] no se toca (la posición
   identifica la fila al editar y borrar). Mismo día: arriba lo último registrado. Sin fecha: al final. */
const porFecha=(a,b)=>(parseInt(b.r.f,10)||0)-(parseInt(a.r.f,10)||0)||b.i-a.i;
/* «Te queda» del mes = lo que tienes hoy en tus cuentas más lo que aún no salió de ellas: ingresos, gastos, ahorro e inversión que no nombran una cuenta
   («No descontar», una inversión, un ingreso sin cuenta). Lo que sí nombra una cuenta ya está en su saldo. Equivale a: lo que traías al empezar el mes + ingresos − gastos, ahorro e inversión.
   Con todo ligado a cuentas es igual a «Tienes disponible». No toca dv().res: reportes, presupuesto 50/30/20 y gráficos siguen con el flujo del mes. */
function quedaMes(m){
  const suelto=a=>(a||[]).filter(r=>r&&!r.src),u=Object.assign({},m,{ing:suelto(m.ing),fij:suelto(m.fij),hor:suelto(m.hor),aho:suelto(m.aho),inv:suelto(invFlowRows(m.inv))});
  return Math.round((sum(m.liq)+solesOf(u,'ing')-solesOf(u,'fij')-solesOf(u,'hor')-ahoFlow(u)-solesOf(u,'inv'))*100)/100;
}
function mvList(m,s){
  const rows=(m[s]||[]).map((r,i)=>({r,i})).filter(x=>((x.r.c||'').trim())||+x.r.m).sort(porFecha);
  if(!rows.length)return `<div class="mv-empty">${EMPTYTXT[s]||'Sin consumos este mes.'}</div>`;
  const out=s==='fij'||s==='hor';
  return '<ul class="mvl">'+rows.map(({r,i})=>{
    const v=+r.m||0,cu=r.cur||curOf(s),l=liqRef(m,r.src);
    const meta=[r.f?esc(r.f.replace('-',' ')):'',r.card?'Pago de '+BANKN[r.card]:((s==='fij'||s==='hor')?kNom(s,r):(r.k?esc(r.k):'')),l?esc((l.c||'').trim()):'',s==='hor'&&r.t==='ant'?'Antojo'+(r.v===1?' · Valió la pena':r.v===0?' · No valió la pena':''):'',cuotaDe(r)?cuotaDe(r)+' cuotas de '+cu+' '+num2(Math.round(v/cuotaDe(r)*100)/100):''].filter(Boolean).join(' · ');
    const sg=out?(v>=0?'−':'+'):(v<0?'−':(s==='ing'&&v>0?'+':''));
    if(s==='inv'&&invKind(r)!=='dep'){const aj=invKind(r)==='aj',mx=[r.f?esc(r.f.replace('-',' ')):'',aj?'Cambio de valor':'Retiro',l?esc((l.c||'').trim()):''].filter(Boolean).join(' · ');
      return `<li class="mvx"><span class="mvr"><span class="mvc"><span class="mvn">${esc(invName(r))}</span><span class="mvd">${mx}</span></span><span class="mvm">${v>0?'+':v<0?'−':''}${cu} ${num2(Math.abs(v))}</span></span><button type="button" class="x" data-del="inv" data-i="${i}" aria-label="Quitar movimiento" title="Quitar">×</button></li>`;}
    return `<li><button type="button" class="mvr" data-edit="${s}" data-i="${i}"><span class="sr">Editar: </span><span class="mvc"><span class="mvn">${out?'<i class="gd" style="background:'+GCOL[GLAB[grupoDe(s,r)]?grupoDe(s,r):'want']+'"></i>':s==='ing'?'<i class="gd" style="background:var(--h-ing)"></i>':''}${esc((r.c||'').trim()||'Sin descripción')}</span>${meta?`<span class="mvd">${meta}</span>`:''}</span><span class="mvm">${sg}${cu} ${num2(Math.abs(v))}</span></button></li>`;}).join('')+'</ul>';
}
/* Resumen del ingreso del mes (solo escritorio, en el hueco de la tarjeta Ingresos): a dónde se fue cada sol que entró. */
function ingSumInner(m){
  const D=dv(m);if(!(D.ing>0))return'<div class="ms">Cuando registres un ingreso verás aquí a dónde se fue.</div>';
  const ai=D.aho+D.inv,disp=Math.max(0,D.res),w=v=>Math.max(0,Math.min(100,v/D.ing*100)),p=v=>Math.round(w(v))+'%';
  const row=(c,l,v)=>'<li><span><i style="background:'+c+'"></i>'+l+'</span><b>'+fmt(v)+'</b><span class="dgp">'+p(v)+'</span></li>';
  return '<div class="k">Del ingreso del mes</div><div class="pbar" aria-hidden="true"><span style="width:'+w(D.fij)+'%;background:var(--c-fij)"></span><span style="width:'+w(D.hor)+'%;background:var(--c-hor)"></span><span style="width:'+w(ai)+'%;background:var(--c-aho)"></span></div><ul>'
    +row('var(--c-fij)','Gastos fijos',D.fij)+row('var(--c-hor)','Gastos cotidianos',D.hor)+row('var(--c-aho)','Ahorro e inversión',ai)+row('var(--line,#ccc)','Disponible',disp)+'</ul>'
    +(D.res<0?'<div class="ms ingneg">Gastaste más de lo que ingresó este mes.</div>':'');
}
/* Ficha-resumen de Ingresos, Gastos fijos y Gastos cotidianos (9 dic. 2026): total grande, comparación con el mes pasado y reparto por grupo.
   Va fuera de .sbody para que se vea aunque la tarjeta esté plegada; el «Total» de abajo se oculta (la ficha lo repite). */
const GCOL={need:'var(--c-fij)',want:'var(--c-hor)',ai:'var(--c-aho)'};
function fichaMesInner(m,s){
  const cur=solesOf(m,s),pv=view>0?(S[year]&&S[year][view-1]):(S[year-1]&&S[year-1][11]),prev=pv?solesOf(pv,s):0;
  const n=(m[s]||[]).filter(r=>r&&(((r.c||'').trim())||+r.m)).length;
  const fx={};(m[s]||[]).forEach(r=>{if(r&&r.cur&&r.cur!==curOf(s)&&+r.m)fx[r.cur]=(fx[r.cur]||0)+(+r.m);});
  const inc=Object.keys(fx).map(c=>c+' '+num2(fx[c])).join(', ');
  let chip='';
  if(cur>0&&prev>0){const p=Math.round((cur-prev)/prev*100),up=p>0;
    chip=p===0?'<span class="fi-chip">'+(Math.abs(cur-prev)<0.005?'Igual que el mes pasado':'Casi igual que el mes pasado')+'</span>':'<span class="fi-chip '+(((s==='ing')===up)?'ok':'bad')+(up?' up':' dn')+'">'+Math.abs(p)+(up?'% más que el mes pasado':'% menos que el mes pasado')+'</span>';}
  let bar='',leg='';
  if(s!=='ing'&&cur>0){const g={need:0,want:0,ai:0};
    (m[s]||[]).forEach(r=>{if(!r)return;const v=(+r.m||0)*rateC(rowCur(s,r),m);if(v>0){const k=GLAB[grupoDe(s,r)]?grupoDe(s,r):'want';g[k]+=v;}});
    const ks=['need','want','ai'].filter(k=>g[k]>0),gs=g.need+g.want+g.ai;
    bar='<div class="fi-bar fi-stack" aria-hidden="true">'+ks.map(k=>'<i style="width:'+(g[k]/gs*100).toFixed(1)+'%;background:'+GCOL[k]+'"></i>').join('')+'</div>';
    leg='<div class="fi-leg">'+ks.map(k=>'<span><b style="background:'+GCOL[k]+'"></b><span>'+GLAB[k]+'</span> <span>'+Math.round(g[k]/gs*100)+'%</span></span>').join('')+'</div>';}
  return '<div class="fich"><div class="fi-h"><span class="fi-k">Este mes</span>'+chip+'</div><span class="fi-m">'+esc(fmtC(s,sumIn(m,s)))+'</span>'
    +(curOf(s)!=='S/'?'<div class="fi-s">≈ '+esc(fmt(solesOf(m,s)))+'</div>':'')+(inc?'<div class="fi-s">incluye '+esc(inc)+'</div>':'')+bar+leg
    +'<div class="fi-f"><span>'+(n===1?'1 movimiento':n+' movimientos')+'</span></div></div>';
}
function sec(m,s,title,hue,t,cls,solid){
  if(s==='aho')return ahoCard(m);
  if(s==='inv')return invCard(m,title,hue,cls);
  if(['ing','fij','hor'].indexOf(s)>=0)return `<section class="card bcard ${cls||''}" data-cid="${s}" style="--h:var(--${hue})">${secHead(s,title,(s==='fij'||s==='hor')?qh(s):'')}<div class="mvs" id="mvs-${s}">${fichaMesInner(m,s)}</div><div class="sbody"${isFold(s)?' hidden':''}>${mvList(m,s)}<button type="button" class="b add" data-new="${s}">${ADDL[s]}</button>${s==='ing'?'<div class="ingsum" id="ingsum">'+ingSumInner(m)+'</div>':''}</div><div class="tot"><span>Total</span><span id="t-${s}">S/ 0.00</span></div></section>`;
  return `<section class="card bcard ${cls||''}" data-cid="${s}" style="--h:var(--${hue})"><div class="sh${solid?' solid':''}"><i></i><span class="ttl">${title}</span></div><div class="tb"><div class="rw lb${t==='bnk'?'':' r'+t}" style="grid-template-columns:${TPL[t]}">${HEAD[t].map(h=>`<span>${h}</span>`).join('')}</div>${rowsHtml(m,s,t)}</div><button type="button" class="b add" data-add="${s}">+ Agregar fila</button><div class="tot"><span>Total</span><span id="t-${s}">S/ 0.00</span></div></section>`;
}
function tasaHtml(a,corto){
  const tz=tasaOf(a.c),k=esc(a.c);
  if(!tz)return `<button type="button" class="aa-tb" data-act="atasa" data-acct="${k}">${corto?'+ Agregar TREA o TEA':'+ Agregar TREA o TEA para ver cuánto ganas'}</button>`;
  const mes=ahoGana(a.v,tz,30),anio=ahoGana(a.v,tz,360);
  return `<button type="button" class="aa-tb on" data-act="atasa" data-acct="${k}" title="Cambiar la tasa"><b>${esc(tz.t)} ${num2(tz.v)}%</b> · ganas ≈ ${fmt(mes)} al mes · ${fmt(anio)} al año <svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>`;
}
/* Lo que la cuenta tiene en otra moneda y el cambio con que se valora */
/* Cuenta en una sola moneda extranjera: el monto grande va en su moneda y debajo su valor en soles con el cambio del mes.
   Con varias monedas, el grande va en soles y debajo el desglose. */
const ahoSola=a=>{const ks=Object.keys((a&&a.n)||{}).filter(c=>Math.abs(a.n[c])>=.005);return ks.length===1&&ks[0]!=='S/'?ks[0]:'';};
/* Moneda principal de la cuenta: la que más pesa en soles. Si es extranjera, el monto grande va en ella (aunque quede algo en soles) */
const ahoPrinc=(a,m)=>{const ks=Object.keys((a&&a.n)||{}).filter(c=>Math.abs(a.n[c])>=.005);if(!ks.length)return'S/';let b=ks[0],bv=-1;ks.forEach(c=>{const v=Math.abs(a.n[c])*(c==='S/'?1:ahoTc(c,m));if(v>bv){bv=v;b=c;}});return b;};
const ahoVal=(a,m)=>{const c=ahoPrinc(a,m);if(c==='S/'||!(+a.v>0||+a.v<0))return fmt(a.v);return c+' '+num2(a.v/ahoTc(c,m));};
function ahoFx(a,m){
  const ex=Object.keys(a.n||{}).filter(c=>c!=='S/'&&Math.abs(a.n[c])>=.005);if(!ex.length)return'';
  const tasa=ex.map(c=>'1 '+c+' = S/ '+tc3(ahoTc(c,m))).join(' · ');
  if(ahoSola(a))return '<div class="ms aa-fx">≈ '+fmt(a.v)+' · '+tasa+'</div>';
  if(ahoPrinc(a,m)!=='S/')return '<div class="ms aa-fx">≈ '+fmt(a.v)+' · '+Object.keys(a.n).filter(c=>Math.abs(a.n[c])>=.005).map(c=>c+' '+num2(a.n[c])).join(' + ')+' · '+tasa+'</div>';
  return '<div class="ms aa-fx">'+Object.keys(a.n).filter(c=>Math.abs(a.n[c])>=.005).map(c=>c+' '+num2(a.n[c])).join(' + ')+' · '+tasa+'</div>';
}
/* Piezas de la ficha de una cuenta: lo que se movió en el mes (en soles) y qué parte es del total.
   Las metas no van por cuenta, así que la barra muestra el peso de cada una, no un avance. */
function aaChip(rows,nombre,a,m,seccion,nombreDe){
  const v=Math.round(rows.filter(r=>+r.m&&nombreDe(r).toLowerCase()===nombre).reduce((s,r)=>s+(+r.m||0)*ahoTc(rowCur(seccion,r),m),0)*100)/100;
  return Math.abs(v)<.005?'':`<span class="aa-chip${v<0?' neg':''}">En el mes: ${v>0?'+':'−'}${fmt(Math.abs(v))}</span>`;
}
function aaParte(a,list,deQue){
  const pos=list.filter(x=>x.v>=.005),tot=pos.reduce((s,x)=>s+x.v,0);if(pos.length<2||!(a.v>=.005))return'';
  const p=Math.max(1,Math.round(a.v/tot*100));
  return `<div class="fi-bar" aria-hidden="true"><i style="width:${p}%"></i></div><div class="aa-sh">${p}% ${deQue}</div>`;
}
/* Los movimientos del mes quedan plegados, como las compras de las tarjetas */
const plegado=(id,n,cuerpo)=>`<details class="movl cmovs"${abre(id)}><summary>${n===1?'Ver 1 movimiento':'Ver '+n+' movimientos'}</summary>${cuerpo}</details>`;
function ahoCard(m){
  const p=ahoPos(m),y=p?p[0]:year,i=p?p[1]:0,accs=ahoAccts(y,i),ml=m.aho||[];
  const touched={};ml.forEach(r=>{if((r.c||'').trim()||+r.m)touched[ahoName(r).toLowerCase()]=1;});
  const isLeg=a=>/^total ahorrado$/i.test(a.c),list=accs.filter(a=>!isLeg(a)&&!ahoHid(a)&&(Math.abs(a.v)>=.005||touched[a.c.toLowerCase()])),hasLeg=accs.some(a=>isLeg(a)&&Math.abs(a.v)>=.005),bal=ahoBal(y,i)||0;
  let dp=0,rt=0,aj=0;
  ml.forEach(r=>{const v=(+r.m||0)*ahoTc(rowCur('aho',r),m),k=ahoKind(r);if(k==='dep')dp+=v;else if(k==='ret')rt-=v;else if(k==='aj')aj+=v;});
  const parts=[];if(dp)parts.push('depositaste '+fmt(dp));if(rt)parts.push('retiraste '+fmt(rt));if(Math.abs(aj)>=.005)parts.push('ajustaste '+(aj>0?'+':'−')+fmt(Math.abs(aj)));
  let gm=0,ga=0,conT=0;list.forEach(a=>{const tz=tasaOf(a.c);if(tz&&a.v>0){conT++;gm+=ahoGana(a.v,tz,30);ga+=ahoGana(a.v,tz,360);}});
  const gana=conT?`<div class="ms ahogana">Con las tasas que anotaste ganarías ≈ <b>${fmt(gm)}</b> al mes y <b>${fmt(ga)}</b> al año${conT<list.length?' (solo cuentas con tasa)':''}.</div>`:'';
  const sum=parts.length?`<div class="ms ahoflow">En ${MES[i].toLowerCase()} ${parts.join(' y ')}.</div>`:'';
  const accH=list.length?list.map(a=>`<div class="aacct">${aaChip(ml,a.c.toLowerCase(),a,m,'aho',ahoName)}<div class="aa-h"><span class="aa-l"><b class="aa-n" title="${esc(a.c)}">${esc(a.c)}</b><button type="button" class="x aa-ed" data-act="aren" data-acct="${esc(a.c)}" aria-label="Cambiar el nombre de ${esc(a.c)}" title="Cambiar nombre"><svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button><button type="button" class="x aa-ed" data-act="adel" data-acct="${esc(a.c)}" aria-label="Quitar cuenta ${esc(a.c)}" title="Quitar cuenta"><svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/></svg></button></span><b class="aa-v">${ahoVal(a,m)}</b></div>${ahoFx(a,m)}${aaParte(a,list,'de tu ahorro')}<div class="aa-t">${tasaHtml(a,list.findIndex(x=>!tasaOf(x.c))!==list.indexOf(a))}${qh('trea')}</div><div class="aa-t inv-act"><button type="button" class="aa-tb pri" data-act="adep" data-acct="${esc(a.c)}">Depositar</button>${a.v>=.005?`<button type="button" class="aa-tb" data-act="aret" data-acct="${esc(a.c)}">Retirar</button>`:''}<button type="button" class="aa-tb" data-act="aadj" data-acct="${esc(a.c)}">Ajustar saldo</button></div></div>`).join(''):(hasLeg?'<div class="empty ahoempty">Tu saldo viene de meses que solo traían totales. Crea tus cuentas con «+ Nueva cuenta».</div>':'<div class="empty ahoempty">Todavía no tienes cuentas de ahorro. Crea la primera con «+ Nueva cuenta» y tu saldo actual.</div>');
  const led=ml.map((r,i)=>({r,i})).filter(x=>(x.r.c||'').trim()||+x.r.m).sort(porFecha),nm={dep:'Depósito',ret:'Retiro',aj:'Ajuste',tr:'Traspaso'};
  const ledH=led.length?plegado('aho-l',led.length,led.map(({r,i:j})=>{const k=ahoKind(r),v=+r.m||0,cu=rowCur('aho',r);return `<div class="aml"><span class="amt-t ${k}">${nm[k]}</span><span class="aml-c">${esc(ahoName(r))}${r.f?' · '+esc(r.f.replace('-',' ')):''}</span><b class="aml-v${v<0?' neg':''}">${v>0?'+':v<0?'−':''}${cu} ${num2(Math.abs(v))}</b><span class="rwx">${(k==='dep'||k==='ret')?`<button type="button" class="x ed-row" data-edit="aho" data-i="${j}" aria-label="Editar movimiento" title="Editar"><svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>`:''}<button type="button" class="x" data-del="aho" data-i="${j}" aria-label="Quitar movimiento">×</button></span></div>`;}).join('')):'';
  return `<section class="card bcard ahocard" data-cid="aho" style="--h:var(--h-aho)">${secHead('aho','Ahorros')}<div class="sbody"${isFold('aho')?' hidden':''}><div class="ahobody">${sum}${accH}${gana}</div>${ledH}<button type="button" class="b add" data-act="anew">+ Nueva cuenta</button><button type="button" class="b add" data-act="mover">Mover dinero</button></div><div class="tot"><span>Saldo total</span><span id="t-aho">${fmt(bal)}</span></div></section>`;
}
/* Inversiones como Ahorros: cada inversión con su valor acumulado (visible en cualquier mes), para actualizar su valor o retirar.
   Debajo, los movimientos del mes; el pie es el valor total de todas. */
function invCard(m,title,hue,cls){
  const p=ahoPos(m),y=p?p[0]:year,i=p?p[1]:0,accs=invAccts(y,i),ml=m.inv||[];
  const touched={};ml.forEach(r=>{if((r.c||'').trim()||+r.m)touched[invName(r).toLowerCase()]=1;});
  const list=accs.filter(a=>!invHid(a)&&(Math.abs(a.v)>=.005||touched[a.c.toLowerCase()])),tot=Math.round(accs.reduce((s2,a)=>s2+a.v,0)*100)/100;
  let dp=0,rt=0,aj=0;ml.forEach(r=>{const v=(+r.m||0)*ahoTc(rowCur('inv',r),m),k=invKind(r);if(k==='dep')dp+=v;else if(k==='ret')rt-=v;else aj+=v;});
  const parts=[];if(dp>=.005)parts.push('<span>invertiste '+fmt(dp)+'</span>');if(rt>=.005)parts.push('<span>retiraste '+fmt(rt)+'</span>');if(Math.abs(aj)>=.005)parts.push('<span>'+(aj>0?'ganaron ':'perdieron ')+fmt(Math.abs(aj))+'</span>');
  const sum=parts.length?`<div class="ms ahoflow"><span>Este mes</span>: ${parts.join(', ')}</div>`:'';
  const pen='<svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const trash='<svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/></svg>';
  const accH=list.length?`<div class="ms">Tus inversiones</div>`+list.map(a=>{const k=esc(a.c);return `<div class="aacct invacct">${aaChip(ml,a.c.toLowerCase(),a,m,'inv',invName)}<div class="aa-h"><span class="aa-l"><b class="aa-n" title="${k}">${k}</b><button type="button" class="x aa-ed" data-act="iren" data-acct="${k}" aria-label="Cambiar el nombre de ${k}" title="Cambiar nombre">${pen}</button><button type="button" class="x aa-ed" data-act="idel" data-acct="${k}" aria-label="Quitar ${k}" title="Quitar inversión">${trash}</button></span><b class="aa-v${a.v<0?' neg':''}">${ahoVal(a,m)}</b></div>${ahoFx(a,m)}${aaParte(a,list,'de tus inversiones')}<div class="aa-t inv-act"><button type="button" class="aa-tb pri" data-act="iapo" data-acct="${k}">Aportar</button><button type="button" class="aa-tb" data-act="ival" data-acct="${k}">Actualizar valor</button>${a.v>=.005?`<button type="button" class="aa-tb" data-act="iret" data-acct="${k}">Retirar</button>`:''}</div></div>`;}).join(''):'';
  return `<section class="card bcard ${cls||''}" data-cid="inv" style="--h:var(--${hue})">${secHead('inv',title)}<div class="sbody"${isFold('inv')?' hidden':''}><div class="ahobody">${sum}${accH}</div>${ml.some(usedRow)?plegado('inv-l',ml.filter(usedRow).length,mvList(m,'inv')):mvList(m,'inv')}<button type="button" class="b add" data-new="inv">${ADDL.inv}</button></div><div class="tot"><span>Valor total</span><span id="t-inv">${fmt(tot)}</span></div></section>`;
}
/* Estado de cuenta de una tarjeta (solo mes actual, con día de corte): lo que se paga es lo consumido hasta el último corte
   (la deuda de hoy menos lo consumido después del corte; los pagos ya hechos lo reducen solos). Lo posterior va al siguiente periodo.
   Las filas sin día cuentan como del periodo que se cierra. Devuelve null si no hay día de corte. */
function cardStmt(k){
  const cd=+((cfg.corteDia||{})[k])||0;if(!cd)return null;
  const y0=now.getFullYear(),mi=now.getMonth(),t0=new Date(y0,mi,now.getDate()),dim=(y,mo)=>new Date(y,mo+1,0).getDate();
  const cutOf=(y,mo)=>{const p=new Date(y,mo,1);return new Date(p.getFullYear(),p.getMonth(),Math.min(cd,dim(p.getFullYear(),p.getMonth())));};
  let cut=cutOf(y0,mi);if(cut>t0)cut=cutOf(y0,mi-1);
  /* Los dos periodos: el que cerró (después del corte anterior hasta el último) y el que está en curso (hasta el siguiente corte) */
  const prev=cutOf(cut.getFullYear(),cut.getMonth()-1),sig=cutOf(cut.getFullYear(),cut.getMonth()+1);
  const dia=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
  const cerr=[],curso=[],c0=curOf(k),nx={},fu={};
  [[prev.getFullYear(),prev.getMonth()],[cut.getFullYear(),cut.getMonth()],[y0,mi]].filter((p,j,a)=>a.findIndex(q=>q[0]===p[0]&&q[1]===p[1])===j).forEach(([y,mo])=>{
    const m=(S[String(y)]||[])[mo];if(!m)return;
    /* Cada fila va en su moneda (ADR-046): el estado de cuenta de cada moneda se lleva aparte, como en el banco */
    (m[k]||[]).forEach(r=>{const dt=dayDate(y,mo,r.f),v=+r.m||0;if(!v)return;
      if(cuotaDe(r))return;/* las compras en cuotas se reparten abajo, por periodo */
      const cu=rowCur(k,r),x={d:dt,c:String(r.c||'').trim(),v,cu};
      if(dt&&dt>cut){if(v>0){nx[cu]=(nx[cu]||0)+v;curso.push(x);}}
      else if(dt?dt>prev:(y===y0&&mo===mi)||(y===cut.getFullYear()&&mo===cut.getMonth()))cerr.push(x);});});
  /* Compras en cuotas: a cada periodo le toca una sola cuota; lo que aún no llega a un estado de cuenta (fut) no se debe todavía */
  const cutIdx=cut.getFullYear()*12+cut.getMonth();
  cuotasPlanes(k,cutIdx,cd).forEach(p=>{
    const j=p.raw,q=n=>'cuota '+n+' de '+p.n;
    if(j>=1&&j<=p.n)cerr.push({d:j===1?p.dt:cut,c:p.c,q:q(j),v:p.monto(j),cu:p.cu});
    if(j+1>=1&&j+1<=p.n){const v=p.monto(j+1);nx[p.cu]=(nx[p.cu]||0)+v;curso.push({d:(j+1===1&&p.dt)?p.dt:sig,c:p.c,q:q(j+1),v,cu:p.cu});}
    const fact=j<1?0:j>=p.n?p.tot:p.v*j;fu[p.cu]=(fu[p.cu]||0)+Math.max(0,p.tot-fact-p.monto(j+1));});
  /* Lo más nuevo arriba; lo que no tiene día, al final. Del mismo día, primero lo último anotado */
  const orden=(a,b)=>(b.d?+b.d:0)-(a.d?+a.d:0);cerr.reverse().sort(orden);curso.reverse().sort(orden);
  /* Por moneda: lo que toca pagar, lo que va corriendo y lo que llega en cuotas. La moneda de la tarjeta sale en due/next/fut como siempre; las otras, en X. */
  const DX=cardEndingX(String(y0),mi,k),per={},favor={};
  [...new Set([c0,...Object.keys(DX),...Object.keys(nx),...Object.keys(fu)])].forEach(c=>{
    const Dc=DX[c]||0,n0=nx[c]||0,f0=fu[c]||0,due=Math.max(0,Math.round((Dc-n0-f0)*100)/100);
    const next=Math.round(Math.min(Math.max(0,n0),Math.max(0,Dc-f0))*100)/100,fut=Math.round(Math.max(0,Math.min(f0,Math.max(0,Dc)))*100)/100;
    per[c]={due,next,fut};if(c!==c0&&Dc<-.004)favor[c]=-Dc;});
  const X={};Object.keys(per).forEach(c=>{if(c!==c0&&(per[c].due>.004||per[c].next>.004||per[c].fut>.004))X[c]=per[c];});
  const D=cardEnding(String(y0),mi,k),due=per[c0].due,next=per[c0].next,fut=per[c0].fut;
  const pd=+((cfg.pagoDia||{})[k])||0,psig=!!(cfg.pagoSig||{})[k];
  /* La fecha de pago de un corte es el primer día de pago después de él; con «mes siguiente» (pagoSig) siempre cae el mes que sigue al corte */
  const pagoDe=c=>{if(!pd)return null;let f=new Date(c.getFullYear(),c.getMonth(),Math.min(pd,dim(c.getFullYear(),c.getMonth())));
    if(f<=c||psig){const p=new Date(c.getFullYear(),c.getMonth()+1,1);f=new Date(p.getFullYear(),p.getMonth(),Math.min(pd,dim(p.getFullYear(),p.getMonth())));}return f;};
  const dueDate=pagoDe(cut),dl=dueDate?Math.round((dueDate-t0)/864e5):null;
  return{cut,due,next,fut,X,favor,debt:D,dueDate,dl,per:{ini:dia(prev),fin:cut,filas:cerr},curso:{ini:dia(cut),fin:sig,filas:curso,pago:pagoDe(sig)}};
}
/* Detalle de un periodo: sus compras y, si hace falta, una línea con la diferencia para que sume lo que se muestra.
   Lo abierto se recuerda al redibujar la tarjeta. */
const abiertos=new Set();
document.addEventListener('toggle',e=>{const d=e.target,k=d&&d.dataset?d.dataset.abre:'';if(k){if(d.open)abiertos.add(k);else abiertos.delete(k);}},true);
const abre=id=>' data-abre="'+id+'"'+(abiertos.has(id)?' open':'');
const corta=d=>d.getDate()+' '+ABR[d.getMonth()].toLowerCase();
/* Texto de un monto en su moneda: la de la tarjeta (fmtC) o la que traiga la fila (ADR-046) */
const monC=(k,c,v)=>(c||curOf(k))+' '+num2(v);
/* «S/ 2,220.97 + $ 100.00»: la moneda de la tarjeta y, si las hay, las otras con deuda en este periodo (x = {moneda: monto}) */
function sumaMon(k,v,x){
  const cs=Object.keys(x||{}).filter(c=>x[c]>.004);
  if(!cs.length)return fmtC(k,v);
  return (v>.004?fmtC(k,v)+' + ':'')+cs.map(c=>monC(k,c,x[c])).join(' + ');
}
function cicloHTML(k,id,filas,total,totX){
  const c0=curOf(k),tot={};tot[c0]=total;Object.keys(totX||{}).forEach(c=>{tot[c]=totX[c];});
  filas.forEach(x=>{const c=x.cu||c0;if(!(c in tot))tot[c]=0;});
  const difs=Object.keys(tot).map(c=>({c,v:Math.round((tot[c]-filas.filter(x=>(x.cu||c0)===c).reduce((a,x)=>a+x.v,0))*100)/100})).filter(d=>Math.abs(d.v)>=.005);
  if(!filas.length&&!difs.length)return '';
  const li=(f,c,v,cls,cu)=>'<li'+(cls?' class="'+cls+'"':'')+'><span class="cf">'+f+'</span>'+c+'<b data-notr>'+esc(monC(k,cu,v))+'</b></li>';
  const n=filas.filter(x=>x.v>0).length;
  return '<details class="ciclo"'+abre(k+'-'+id)+'><summary>'+(n>1?'Ver '+n+' compras':n===1?'Ver 1 compra':'Ver detalle')+'</summary><ul>'
    +filas.map(x=>li(x.d?corta(x.d):'—',x.c?'<span class="cc"><span data-notr>'+esc(x.c)+'</span>'+(x.q?' · <span>'+x.q+'</span>':'')+'</span>':'<span class="cc">Sin concepto</span>',x.v,'',x.cu)).join('')
    +difs.map(d=>li('',d.v>0?'<span class="cc">Saldo de antes (menos tus pagos)</span>':'<span class="cc">Pagos y abonos</span>',d.v,'cdif',d.c)).join('')
    +'<li class="ctot"><span class="cf"></span><span class="cc">Total del periodo</span><b data-notr>'+esc(sumaMon(k,total,totX))+'</b></li></ul></details>';
}
/* Las dos fichas de la tarjeta: lo que toca pagar (periodo cerrado) y lo que va corriendo (periodo en curso) */
/* Tras pagar la tarjeta por completo, la ficha muestra un instante «¡Pago listo!» (sin ruedita: anotar un pago no tiene espera) */
let pagoOk=null;
const HECHO='<div class="fi-done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/></svg><span>¡Pago listo!</span></div>';
function fichaHTML(k,o){
  return '<div class="fich '+o.cls+'"><div class="fi-h"><b class="fi-k">'+o.titulo+'</b>'+(o.cls.indexOf('fi-pagar')>=0?qh('corte'):'')+''+(o.chip?'<span class="fi-chip">'+o.chip+'</span>':'')+'</div>'
    +'<b class="fi-m" data-notr>'+esc(o.x&&Object.keys(o.x).some(c=>o.x[c]>.004)&&!(o.monto>.004)?sumaMon(k,0,o.x):fmtC(k,o.monto))+'</b>'+((o.x&&o.monto>.004&&Object.keys(o.x).some(c=>o.x[c]>.004))?'<div class="fi-x" data-notr>+ '+esc(sumaMon(k,0,o.x))+'</div>':'')+(o.sub?'<div class="fi-s">'+o.sub+'</div>':'')
    +'<div class="fi-bar" aria-hidden="true"><i style="width:'+o.pct+'%"></i></div>'
    +'<div class="fi-f"><span><span class="sr">Periodo desde </span><span>'+corta(o.ini)+'</span></span><span><span>Corte</span> <span>'+corta(o.fin)+'</span></span></div>'
    +cicloHTML(k,o.id,o.filas,o.monto,o.x)
    +(o.pagar&&o.monto>.004?'<button type="button" class="b p fi-pay" data-act="pagar" data-card="'+k+'">Pagar '+esc(fmtC(k,o.monto))+'</button>':'')
    +(o.pagar?Object.keys(o.pagarX||{}).map(c=>'<button type="button" class="b p fi-pay" data-act="pagar" data-card="'+k+'" data-cur="'+esc(c)+'">Pagar '+esc(monC(k,c,o.pagarX[c]))+'</button>').join(''):'')
    +(!o.pagar&&o.ok?(Date.now()-pagoOk.t<700?HECHO:HECHO.replace('fi-done','fi-done ya')):'')+'</div>';
}
function fichasHTML(k,st){
  const xd=Object.keys(st.X||{}).filter(c=>st.X[c].due>.004),hay=st.due>0.004||xd.length>0,dl=st.dl,t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const cuando=dl===0?'hoy':dl===1?'mañana':dl>0?'en '+dl+' días':dl===-1?'venció hace 1 día':'venció hace '+(-dl)+' días';
  const faltan=Math.round((st.curso.fin-t0)/864e5),largo=Math.round((st.curso.fin-st.curso.ini)/864e5)+1;
  return fichaHTML(k,{id:'p',cls:'fi-pagar'+(!hay?' ok':st.dueDate&&dl<=5?' urg':''),titulo:'Por pagar',pagar:hay,ok:!hay&&!!pagoOk&&pagoOk.k===k&&pagoOk.yr===String(year)&&pagoOk.mo===+view&&Date.now()-pagoOk.t<10000,
      chip:!hay?'Al día':st.dueDate?cuando:'',monto:st.due,x:Object.fromEntries(xd.map(c=>[c,st.X[c].due])),pagarX:Object.fromEntries(xd.map(c=>[c,st.X[c].due])),
      sub:!hay?'Sin saldo por pagar':st.dueDate?'Paga hasta el '+fechaL(st.dueDate):'',pct:100,ini:st.per.ini,fin:st.per.fin,filas:st.per.filas})
    +fichaHTML(k,{id:'c',cls:'fi-curso',titulo:'En curso',chip:faltan<=0?'corta hoy':faltan===1?'corta mañana':'corta en '+faltan+' días',monto:st.next,x:Object.fromEntries(Object.keys(st.X||{}).filter(c=>st.X[c].next>.004).map(c=>[c,st.X[c].next])),
      sub:st.curso.pago?'Se paga el '+fechaL(st.curso.pago):'',pct:Math.max(0,Math.min(100,Math.round((largo-faltan)/largo*100))),ini:st.curso.ini,fin:st.curso.fin,filas:st.curso.filas})
    +(st.fut>0.004||Object.keys(st.X||{}).some(c=>st.X[c].fut>.004)?'<div class="fi-fut"><span>Más adelante, en cuotas</span> <b data-notr>'+esc(sumaMon(k,st.fut,Object.fromEntries(Object.keys(st.X||{}).map(c=>[c,st.X[c].fut]))))+'</b></div>':'')
    +(Object.keys(st.favor||{}).length?'<div class="fi-fav"><span>A favor</span> <b data-notr>'+esc(Object.keys(st.favor).map(c=>monC(k,c,st.favor[c])).join(' + '))+'</b> <span>No baja lo que debes en otra moneda.</span></div>':'');
}
/* Compras en cuotas que siguen vigentes: qué cuota va, cuánto es cada una y cuánto falta */
function cuotasHTML(k){
  const c=corteIdx(k),pl=cuotasPlanes(k,c.idx,c.cd).filter(p=>p.raw<=p.n).sort((a,b)=>(b.dt?+b.dt:0)-(a.dt?+a.dt:0));
  if(!pl.length)return '';
  return '<div class="cuo"><div class="cuo-h"><b>Compras en cuotas</b></div><ul>'+pl.map(p=>{
    const j=Math.max(0,Math.min(p.raw,p.n)),pag=j<1?0:j>=p.n?p.tot:p.v*j,falta=Math.max(0,Math.round((p.tot-pag)*100)/100),quedan=p.n-j;
    const est=j<1?'Empieza en tu próximo estado de cuenta':j>=p.n?'Última cuota':'Cuota '+j+' de '+p.n;
    return '<li><div class="cuo-r"><span class="cuo-n" data-notr>'+esc(p.c)+'</span><span><b data-notr>'+esc(monC(k,p.cu,p.v))+'</b> <span>al mes</span></span></div>'
      +'<div class="cuo-s"><span>'+est+'</span>'+(quedan>0?' · <span>'+(quedan===1?'Te falta '+esc(monC(k,p.cu,falta))+' (1 cuota)':'Te faltan '+esc(monC(k,p.cu,falta))+' ('+quedan+' cuotas)')+'</span>':'')+'</div>'
      +'<div class="fi-bar" aria-hidden="true"><i style="width:'+Math.round(j/p.n*100)+'%"></i></div></li>';}).join('')+'</ul></div>';
}
const stmtNow=(k,y,i)=>(String(y)===String(now.getFullYear())&&+i===now.getMonth())?cardStmt(k):null;
const fechaL=x=>x.getDate()+' de '+MES[x.getMonth()].toLowerCase();
function payInfo(k,i){const o=payInfo0(k,i);o.h+=cuotasHTML(k);return o;}
function payInfo0(k,i){
  const d=+((cfg.pagoDia||{})[k])||0,cd=+((cfg.corteDia||{})[k])||0,debt=cardEnding(year,i,k);
  if(!d&&!cd)return {h:''};
  const curM=year===String(now.getFullYear())&&i===now.getMonth();
  if(!curM)return {h:'<span class="ms">'+(cd&&d?'Día de corte: '+cd+' · Día de pago: '+d+' de cada mes':cd?'Día de corte: '+cd+' de cada mes':'Día de pago: '+d+' de cada mes')+'</span>'};
  const st=cd?cardStmt(k):null;
  if(st)return {h:fichasHTML(k,st),ciclos:true};
  const t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  let y=t0.getFullYear(),mo=t0.getMonth();if(t0.getDate()>Math.min(d,new Date(y,mo+1,0).getDate())){mo++;if(mo>11){mo=0;y++;}}
  const fd=new Date(y,mo,Math.min(d,new Date(y,mo+1,0).getDate())),dl=Math.round((fd-t0)/864e5),fecha=fd.getDate()+' de '+MES[fd.getMonth()].toLowerCase();
  const urg=debt>0&&dl<=5,cuando=dl===0?'hoy':dl===1?'mañana':'en '+dl+' días';
  return {h:'<span class="pdate'+(urg?' urg':'')+'">Fecha de pago: <b>'+fecha+'</b> · '+cuando+'</span>'};
}
/* En palabras, el periodo que sale de los días escritos, para compararlo con el estado de cuenta del banco */
function perTexto(k){
  const cd=+((cfg.corteDia||{})[k])||0,pd=+((cfg.pagoDia||{})[k])||0;if(!cd)return '';
  const a=cd>=31?'<span>Tu periodo va del 1 al último día de cada mes.</span>':'<span>Tu periodo va del '+(cd+1)+' de un mes al '+cd+' del siguiente.</span>';
  return a+(pd?' <span>'+(pd>cd&&!(cfg.pagoSig||{})[k]?'Pagas el '+pd+' de ese mismo mes, después del corte.':'Pagas el '+pd+' del mes que sigue al corte.')+'</span>':'');
}
/* Con fichas, la lista de consumos del mes queda plegada: sirve para editarlos y no repite lo que ya se ve */
function consumosHTML(m,k,plegar){
  const n=(m[k]||[]).filter(usedRow).length;
  if(!plegar||!n)return '<div class="ms">Consumos de este mes (suben tu deuda)</div>'+mvList(m,k);
  return '<details class="cmovs"'+abre(k+'-m')+'><summary>Ver y editar los consumos de este mes ('+n+')</summary>'+mvList(m,k)+'</details>';
}
/* «Por moneda»: solo cuando la tarjeta tiene algo en otra moneda. Un saldo a favor en dólares no baja lo que se debe en soles. */
function cardMon(y,i,k){
  const X=cardEndingX(y,i,k),c0=curOf(k),cs=Object.keys(X).filter(c=>c!==c0&&Math.abs(X[c])>=.005);
  if(!cs.length)return '';
  const deb=[c0].concat(cs.filter(c=>X[c]>0)).map(c=>monC(k,c,Math.max(0,X[c]||0)));
  const fav=cs.filter(c=>X[c]<0).map(c=>monC(k,c,-X[c]));
  return '<span>Por moneda:</span> <b data-notr>'+esc(deb.join(' + '))+'</b>'+(fav.length?' · <span>a favor</span> <b data-notr>'+esc(fav.join(' + '))+'</b>':'');
}
/* Saldo anterior en otra moneda: dólares siempre a la mano; euros (u otra) solo si ya hay algo */
function openXHtml(m,k,name){
  const ox=((m.copenX||{})[k])||{},c0=curOf(k),cs=['$','€','S/'].filter(c=>c!==c0&&(c==='$'||ox[c]!=null));
  const nm={'$':'dólares','€':'euros','S/':'soles'};
  return cs.map(c=>'<label class="fld">Saldo anterior en '+nm[c]+'<input type="number" step="10" data-copenx="'+k+'|'+c+'" value="'+(ox[c]||'')+'" placeholder="0.00" inputmode="decimal" aria-label="Saldo anterior en '+nm[c]+' de '+esc(name)+'"></label>').join('');
}
/* Lo que ya sabes de la tarjeta, a la vista: «Corte 20 · Pago 5» o, si falta, un aviso en color */
function cardCfgRes(k){
  const cd=+((cfg.corteDia||{})[k])||0,pd=+((cfg.pagoDia||{})[k])||0,en=LANG==='en';
  if(!cd&&!pd)return '<i class="need">'+(en?'pending':'pendiente')+'</i>';
  return [cd?(en?'Cut-off ':'Corte ')+cd:'',pd?(en?'Due ':'Pago ')+pd:''].filter(Boolean).join(' · ');
}
function cardLv(debt,lim){const u=lim>0?debt/lim:0;return u>=.8?' lv2':u>=.5?' lv1':'';}
function cardUso(debt,lim){return lim>0?Math.round(Math.min(100,Math.max(0,debt/lim*100)))+(LANG==='en'?'% of your limit used':'% de tu línea usada'):'';}
function cardSec(i,k){
  const pi=payInfo(k,i),m=S[year][i],name=BANKN[k],open=+((m.copen||{})[k])||0,debt=cardEnding(year,i,k),lim=+(cfg.credito||{})[k]||0,av=lim-debt;
  return `<section class="card bcard" data-cid="${k}" style="--h:var(--h-${k})">${secHead(k,name,'<span class="cbadge">Crédito</span>',true)}<div class="cb sbody"${isFold(k)?' hidden':''}>
    <div class="cardtop"><div><div class="ms">Debes</div><b class="carddebt${debt>0?' neg':''}" id="cd-${k}">${fmtC(k,debt)}</b></div><div style="text-align:right"><div class="ms">Disponible ${qh('linea')}</div><b class="cardav" id="ca-${k}">${fmtC(k,av)}</b></div></div>
    <div class="meter cardmeter${cardLv(debt,lim)}" id="cmw-${k}" aria-hidden="true"><div id="cm-${k}" style="width:${lim>0?Math.min(100,Math.max(0,debt/lim*100)):0}%;background:var(--h-${k})"></div></div><div class="cuso${cardLv(debt,lim)}" id="cu-${k}" data-notr>${cardUso(debt,lim)}</div>
    <div class="ms cardx" id="cx-${k}">${cardMon(year,i,k)}</div>
    <div class="cardpd" id="cp-${k}">${pi.h}</div>
    <details class="cardcfg"${lim>0?'':' open'}><summary>Saldo anterior, línea, corte y pago<span class="cfgs" id="cs-${k}" data-notr>${cardCfgRes(k)}</span></summary><div class="cardfields"><label class="fld">Saldo anterior<input type="number" step="10" data-copen="${k}" value="${open||''}" placeholder="0.00" inputmode="decimal" aria-label="Saldo anterior de ${name}"></label>${openXHtml(m,k,name)}<label class="fld">Línea de crédito<input type="number" step="50" data-credito="${k}" value="${lim||''}" placeholder="0.00" inputmode="decimal" aria-label="Línea de crédito de ${name}"></label><label class="fld">Día de corte<input type="number" min="1" max="31" step="1" data-cortedia="${k}" value="${(cfg.corteDia||{})[k]||''}" placeholder="Ej. 20" inputmode="numeric" aria-label="Día de corte de ${name}"></label><label class="fld">Día de pago<input type="number" min="1" max="31" step="1" data-pagodia="${k}" value="${(cfg.pagoDia||{})[k]||''}" placeholder="Ej. 15" inputmode="numeric" aria-label="Día de pago de ${name}"></label><label class="chk cpsig"><input type="checkbox" data-pagosig="${k}"${(cfg.pagoSig||{})[k]?' checked':''}> Pago al mes siguiente del corte</label><div class="ms cpsig">Márcalo si tu día de pago es mayor que el de corte, pero el banco te cobra el mes siguiente.</div></div><div class="ms cper" id="cper-${k}">${perTexto(k)}</div></details>
    ${consumosHTML(m,k,pi.ciclos)}
    <button type="button" class="b add" data-new="${k}">+ Agregar consumo</button>
    <button type="button" class="b p cardpay" data-act="pagar" data-card="${k}">Pagar ${name}</button>
  </div></section>`;
}
function eurSec(m){
  const hd=(cfg.eurCols||['Anterior','Actual','Debe','Saldo']).slice(0,4),ks=['a','b','d','s'];
  const rows=m.eur.map((r,i)=>`<div class="rw reur" style="grid-template-columns:repeat(4,1fr) 22px;min-width:360px">${ks.map((k,j)=>inp('eur',i,k,r[k],'number',hd[j])).join('')}${del('eur',i)}</div>`).join('');
  return `<section class="card bcard" data-cid="eur" style="--h:var(--h-eur)">${secHead('eur','Apuntes')}<div class="sbody"${isFold('eur')?' hidden':''}><div class="tb">${m.eur.length?'':'<div class="ms">Anota aquí lo que quieras seguir aparte; no entra en tus totales.</div>'}<div class="rw lb reur"${m.eur.length?'':' hidden'} style="grid-template-columns:repeat(4,1fr) 22px;min-width:360px">${hd.map((h,j)=>`<input type="text" class="eh" data-ec="${j}" value="${esc(h)}" aria-label="Nombre de la columna ${j+1}">`).join('')}<span></span></div>${rows}<label class="sr" for="nota">Notas</label><textarea id="nota" data-nota="1" rows="3" placeholder="Notas para recordar">${esc(m.nota||'')}</textarea></div><button type="button" class="b add" data-add="eur">+ Agregar fila</button></div><div class="tot"><span>Apuntes personales</span><span>No entra en los totales</span></div></section>`;
}
let liqEdit=false;
/* ¿Dónde gastas más? Reparte lo que salió del mes (gastos fijos y cotidianos, ahorro e inversión) en los 3 grupos; dentro de cada uno, por concepto. */
function gruposMes(mm){
  const LM=Array.isArray(mm)?mm:[mm];
  const G=[['need','Necesidades','var(--c-fij)'],['want','Deseos','var(--c-hor)'],['ai','Ahorro e inversión','var(--c-aho)']].map(x=>({id:x[0],n:x[1],c:x[2],t:0,l:new Map()}));
  const by={};G.forEach(g=>{by[g.id]=g;});
  const add=(g,name,v)=>{const o=by[g],k=name.toLowerCase(),e=o.l.get(k)||{n:name,v:0};e.v+=v;o.l.set(k,e);o.t+=v;};
  LM.forEach(m=>{['fij','hor'].forEach(s=>(m[s]||[]).forEach(r=>{const v=(+r.m||0)*rateC(rowCur(s,r),m);if(!(v>0))return;add(grupoDe(s,r),r.card?'Pago de tarjetas':concNom(r),v);}));
  const d=dv(m);if(d.aho>0)add('ai','Ahorro',d.aho);if(d.inv>0)add('ai','Inversión',d.inv);});
  return{G,total:G.reduce((a,g)=>a+g.t,0)};
}
function dgInner(m){
  const an=Array.isArray(m),{G,total}=gruposMes(m);
  if(!(total>0))return'<div class="ms">'+(an?'Cuando registres gastos en el año verás aquí a qué grupo van y en cuál gastas más.':'Cuando registres gastos verás aquí a qué grupo van y en cuál gastas más.')+'</div>';
  const pc=v=>Math.round(v/total*100);let best=null;/* ahorrar o invertir no es gastar */G.forEach(g=>g.id!=='ai'&&g.l.forEach(e=>{if(!best||e.v>best.v)best=e;}));
  let h=best?'<div class="dgtop"><span>Tu mayor gasto</span> <b>'+esc(best.n)+'</b> · '+fmt(best.v)+' <span class="ms">('+pc(best.v)+'%)</span></div>':'';
  h+=G.filter(g=>g.t>0).sort((a,b)=>b.t-a.t).map(g=>{
    const rows=[...g.l.values()].sort((a,b)=>b.v-a.v),top=rows.slice(0,3),rest=rows.slice(3).reduce((a,e)=>a+e.v,0);
    return'<div class="dgg"><div class="dgh"><span class="dgn"><i style="background:'+g.c+'"></i>'+g.n+'</span><b>'+fmt(g.t)+'</b><span class="dgp">'+pc(g.t)+'%</span></div><div class="dgbar"><div style="width:'+pc(g.t)+'%;background:'+g.c+'"></div></div><ul>'
      +top.map(e=>'<li><span>'+esc(e.n)+'</span><span>'+fmt(e.v)+'</span><span class="dgp">'+pc(e.v)+'%</span></li>').join('')
      +(rest>0?'<li class="ms"><span>Otros</span><span>'+fmt(rest)+'</span><span class="dgp">'+pc(rest)+'%</span></li>':'')+'</ul></div>';}).join('');
  if(an)h='<div class="dgy">'+h+'</div>';
  return h;
}
/* Antojos del mes (gastos cotidianos con la marca t:'ant'). «¿Valió la pena?» se guarda en la fila (v: 1 sí, 0 no) y se puede cambiar o quitar. */
function antojosHtml(m){
  const rows=(m.hor||[]).map((r,i)=>({r,i})).filter(x=>x.r&&x.r.t==='ant'&&(+x.r.m||0)>0).sort(porFecha);
  if(!rows.length)return'';
  const val=x=>(+x.r.m||0)*rateC(rowCur('hor',x.r),m),tot=rows.reduce((a,x)=>a+val(x),0),gas=dv(m).gas||0,pct=gas>0?Math.round(tot/gas*100):0;
  const no=rows.filter(x=>x.r.v===0).reduce((a,x)=>a+val(x),0),si=rows.filter(x=>x.r.v===1).length,pend=rows.filter(x=>x.r.v!==0&&x.r.v!==1).length;
  let h='<div class="atop"><b>'+fmt(tot)+'</b> <span class="ms">en '+rows.length+(rows.length===1?' antojo':' antojos')+' · '+pct+'% de tus gastos</span></div><ul class="anl">'
   +rows.map(({r,i})=>'<li><div class="anr"><span class="and">'+esc((r.f||'').replace('-',' '))+'</span><span class="ann">'+esc((r.c||'').trim()||'Sin descripción')+'</span><b>'+fmtC('hor',+r.m||0)+'</b></div><div class="anb"><button type="button" class="vp'+(r.v===1?' on':'')+'" data-vp="'+i+':1" aria-pressed="'+(r.v===1)+'">Valió la pena</button><button type="button" class="vp'+(r.v===0?' no':'')+'" data-vp="'+i+':0" aria-pressed="'+(r.v===0)+'">No valió la pena</button></div></li>').join('')+'</ul>';
  h+='<div class="afoot">'+(no>0?'<div class="ano"><span>No valió la pena</span> <b>'+fmt(no)+'</b> · <span>eso habrías ahorrado</span></div>':'')
    +(si>0?'<div class="ms"><span>Valió la pena</span> <b>'+si+'</b></div>':'')+(pend>0?'<div class="ms"><span>Sin responder</span> <b>'+pend+'</b></div>':'')+'</div>';
  return '<section class="card bcard" data-cid="ant" style="--h:var(--h-hor)">'+secHead('ant','Antojos')+'<div class="cb sbody">'+h+'</div></section>';
}
/* Tu semana: los últimos 7 días (hasta hoy) contra los 7 de antes. Solo gastos fijos y cotidianos (dinero que sale de tus cuentas), igual que «Gasto por día».
   Solo en el mes actual y cuando hay gastos en esta semana. Puede cruzar de mes: busca en los meses que toque. */
function semanaData(){
  const t0=new Date(now.getFullYear(),now.getMonth(),now.getDate()),DAY=864e5,ini=new Date(t0-6*DAY),iniP=new Date(t0-13*DAY),finP=new Date(t0-7*DAY);
  const w={tot:0,n:0,cats:new Map(),dias:new Set(),porDia:new Map(),ant:0,antTot:0,antNo:0},p={tot:0},ms=new Set();
  for(let d=new Date(iniP);d<=t0;d=new Date(d.getTime()+DAY))ms.add(d.getFullYear()+'-'+d.getMonth());
  ms.forEach(k=>{const [y,mi]=k.split('-').map(Number),mm=(S[String(y)]||[])[mi];if(!mm)return;
    (mm.ing||[]).forEach(r=>{if(!usedRow(r)||!(+r.m>0))return;const dt=dayDate(y,mi,r.f);if(dt&&dt>=ini&&dt<=t0)w.dias.add(dt.getTime());});
    ['fij','hor'].forEach(s=>(mm[s]||[]).forEach(r=>{
      if(!usedRow(r)||!(+r.m>0))return;const dt=dayDate(y,mi,r.f);if(!dt)return;const v=(+r.m)*rateC(rowCur(s,r),mm);
      if(dt>=ini&&dt<=t0){w.tot+=v;w.n++;w.dias.add(dt.getTime());w.porDia.set(dt.getTime(),(w.porDia.get(dt.getTime())||0)+v);
        const c=r.card?'Pago de tarjetas':concNom(r);w.cats.set(c,(w.cats.get(c)||0)+v);
        if(s==='hor'&&r.t==='ant'){w.ant++;w.antTot+=v;if(r.v===0)w.antNo+=v;}}
      else if(dt>=iniP&&dt<=finP)p.tot+=v;}));});
  return{w,p};
}
function semanaHtml(i){
  if(Number(year)*12+i!==now.getFullYear()*12+now.getMonth())return'';
  const {w,p}=semanaData();if(!(w.n>0))return'';
  const DN=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  let top=null;w.cats.forEach((v,k)=>{if(!top||v>top.v)top={k,v};});
  let dia=null;w.porDia.forEach((v,k)=>{if(!dia||v>dia.v)dia={k,v};});
  const dif=p.tot>0?Math.round((w.tot-p.tot)/p.tot*100):null;
  const cmp=dif===null?'<span class="ms">Sin gastos la semana anterior para comparar.</span>'
    :dif===0?'<span class="ms">Igual que la semana pasada ('+fmt(p.tot)+').</span>'
    :'<span class="ms sem'+(dif>0?'up':'dn')+'">'+(dif>0?'▲ ':'▼ ')+Math.abs(dif)+'% '+(dif>0?'más':'menos')+' que la semana pasada ('+fmt(p.tot)+')</span>';
  const st=(k,v,s)=>'<div class="semst"><div class="k">'+k+'</div><div class="semv">'+v+'</div>'+s+'</div>';
  const ant=w.ant>0?st('Antojos',fmt(w.antTot),'<span class="ms">'+(w.antNo>0?'No valieron la pena: '+fmt(w.antNo):'en '+w.ant+(w.ant===1?' antojo':' antojos'))+'</span>')
    :st('Días con registro',w.dias.size+' de 7','<span class="ms">Anotar a diario es lo que más ayuda.</span>');
  return '<section class="card bcard" data-cid="sem" style="--h:var(--h-pre)">'+secHead('sem','Tu semana')+'<div class="cb sbody"><div class="ms">Últimos 7 días, hasta hoy.</div><div class="semgrid">'
    +st('Gastaste',fmt(w.tot),cmp)
    +st('Dónde más gastaste',esc(top.k),'<span class="ms">'+fmt(top.v)+' · '+Math.round(top.v/w.tot*100)+'% de la semana</span>')
    +st('Día de más gasto',DN[new Date(dia.k).getDay()],'<span class="ms">'+fmt(dia.v)+'</span>')
    +ant+'</div></div></section>';
}
/* Cierre del mes: cuánto entró, cuánto salió, cuánto ahorraste, en qué se fue más y UNA sugerencia. Sale de los datos del mes, sin guardar nada nuevo.
   Se ve en los meses pasados con datos y en los últimos 3 días del mes actual; los primeros 7 días del mes siguiente, una franja invita a verlo. */
function cierreData(y,i){
  const m=(S[y]||[])[i];if(!m)return null;const D=dv(m);if(!D.on)return null;
  const py=i>0?y:String(+y-1),pi=i>0?i-1:11,pm=(S[py]||[])[pi],P=pm?dv(pm):null,cats=new Map();let antNo=0;
  ['fij','hor'].forEach(s=>(m[s]||[]).forEach(r=>{if(!usedRow(r)||!(+r.m>0))return;const v=(+r.m)*rateC(rowCur(s,r),m),c=r.card?'Pago de tarjetas':concNom(r);cats.set(c,(cats.get(c)||0)+v);if(s==='hor'&&r.t==='ant'&&r.v===0)antNo+=v;}));
  let top=null,topN=null;cats.forEach((v,k)=>{if(!top||v>top.v)top={k,v};if(k!=='Sin descripción'&&k!=='Pago de tarjetas'&&(!topN||v>topN.v))topN={k,v};});
  const debt=CARDS.reduce((a,k)=>a+Math.max(0,cardEnding(y,i,k))*rateC(curOf(k),m),0);
  return{D,P:P&&P.on?P:null,pName:MES[pi].toLowerCase(),top,topN,antNo,debt};
}
function cierreIdea(c){
  const {D,topN,antNo,debt}=c,meta=+cfg.meta||0;
  if(!(D.ing>0))return'No registraste ingresos este mes. Anótalos para que tu cierre sea real.';
  if(D.gas>D.ing+0.004)return topN?'Gastaste '+fmt(D.gas-D.ing)+' más de lo que entró. Empieza por revisar «'+topN.k+'», tu mayor gasto.':'Gastaste '+fmt(D.gas-D.ing)+' más de lo que entró. Revisa tus gastos antes de tu próximo ingreso.';
  if(debt>=0.005)return'Pasas al siguiente mes debiendo '+fmt(debt)+' en tarjetas. Pagar el total evita intereses.';
  if(meta>0&&tasaMeta(D)<meta)return'Ahorraste e invertiste el '+Math.round(Math.max(0,tasaMeta(D)))+'% de tu ingreso y tu meta es '+meta+'%. Aparta '+fmt(D.ing*meta/100-D.aho-D.inv)+' apenas cobres.';
  if(antNo>0)return'Los antojos que no valieron la pena sumaron '+fmt(antNo)+'. El próximo mes, ese dinero puede ir a tu ahorro.';
  if(topN&&D.gas>0&&topN.v/D.gas>=0.35)return'«'+topN.k+'» fue el '+Math.round(topN.v/D.gas*100)+'% de tus gastos. Ponerle un límite es lo que más movería tu mes.';
  return'Buen mes: gastaste menos de lo que entró. Mantén el ritmo.';
}
function cierreInner(i){
  const c=cierreData(year,i);if(!c)return'';const {D,P,pName,top}=c;
  const cur=Number(year)*12+i===now.getFullYear()*12+now.getMonth(),fal=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate();
  const st=(k,v,s)=>'<div class="semst"><div class="k">'+k+'</div><div class="semv">'+v+'</div>'+s+'</div>';
  let cmp='<span class="ms">Sin gastos el mes anterior para comparar.</span>';
  if(P&&P.gas>0){const d=Math.round((D.gas-P.gas)/P.gas*100);cmp=d===0?'<span class="ms">Igual que en '+pName+' ('+fmt(P.gas)+').</span>':'<span class="ms sem'+(d>0?'up':'dn')+'">'+(d>0?'▲ ':'▼ ')+Math.abs(d)+'% '+(d>0?'más':'menos')+' que en '+pName+' ('+fmt(P.gas)+')</span>';}
  const ingS=P?'<span class="ms">En '+pName+' entró: '+fmt(P.ing)+'</span>':'';
  const pc=D.ing>0?Math.round(Math.max(0,D.aho)/D.ing*100):null,inv=D.inv>0?'Invertiste '+fmt(D.inv):'';
  const ahoS='<span class="ms">'+(pc!==null?pc+'% de tu ingreso'+(inv?' · '+inv.replace('Invertiste','invertiste'):''):inv)+'</span>';
  const nota=cur?'<div class="ms">'+(fal===0?'Hoy termina el mes: estos números todavía pueden cambiar.':fal===1?'Falta 1 día para cerrar: estos números todavía pueden cambiar.':'Faltan '+fal+' días para cerrar: estos números todavía pueden cambiar.')+'</div>':'';
  return nota+'<div class="semgrid ciegrid">'+st('Entró',fmt(D.ing),ingS)+st('Salió',fmt(D.gas),cmp)
    +st(D.aho<0?'Sacaste de tus ahorros':'Ahorraste',fmt(Math.abs(D.aho)),ahoS)
    +st('Dónde más gastaste',top?esc(top.k):'Sin detalle',top?'<span class="ms">'+fmt(top.v)+' · '+Math.round(top.v/(D.gas||top.v)*100)+'% de tus gastos</span>':'')
    +'</div><div class="ciesug"><b>Una idea para el próximo mes</b><span>'+esc(cierreIdea(c))+'</span></div>';
}
function cierreHtml(i){
  const cur=Number(year)*12+i,nowI=now.getFullYear()*12+now.getMonth();if(cur>nowI)return'';
  if(cur===nowI&&new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate()>2)return'';
  const h=cierreInner(i);if(!h)return'';const n=MES[i].toLowerCase();
  return '<section class="card bcard" data-cid="cie" style="--h:var(--h-pre)">'+secHead('cie',(cur===nowI?'Así va tu cierre de ':'Cierre de ')+n)+'<div class="cb sbody" id="ciebox"'+(isFold('cie')?' hidden':'')+'>'+h+'</div></section>';
}
function cierreBarHtml(i){
  if(Number(year)*12+i!==now.getFullYear()*12+now.getMonth()||now.getDate()>7)return'';
  const py=i>0?year:String(+year-1),pi=i>0?i-1:11,k=py+'-'+pi;if(YEARS.indexOf(py)<0||!cierreData(py,pi))return'';
  try{if(localStorage.getItem(KEY+'-cierre')===k)return'';}catch(e){}
  return '<section class="ciebar" aria-label="Cierre del mes"><span>'+MES[pi]+' ya cerró. Mira cuánto entró, cuánto salió y qué mejorar.</span><button type="button" class="b" data-cieir="'+k+'">Ver cierre</button><button type="button" class="lnk" data-ciex="'+k+'">Ahora no</button></section>';
}
/* Saldo anterior solo: al abrir el MES ACTUAL, si una tarjeta no tiene saldo anterior anotado (ni siquiera 0) y todavía no tiene consumos,
   se trae lo que quedó debiendo el mes anterior (la misma regla de «Traer del mes anterior», pero sin tener que acordarse). Si la persona
   anotó un saldo (aunque sea 0) o ya hay consumos, no se toca. Los meses pasados y futuros tampoco. */
/* Los saldos de las cuentas pasan solos al mes nuevo. m.lb dice de dónde partió cada cuenta ([nombre, saldo del mes anterior]):
   así, si luego anotas algo en el mes anterior («ayer taxi» el día 1), el mes nuevo se mueve igual (liqSync, en cada guardado).
   {x:1} = saldo puesto a mano (cuadrar, editar, alta): ese mes ya no sigue al anterior.
   Solo se hereda a un mes que nadie ha tocado: su saldo es exactamente lo que movieron sus filas. Nunca pisa saldos reales. */
const nomL=r=>String((r&&r.c)||'').trim().toLowerCase();
const r2L=v=>Math.round(v*100)/100;
function liqMeses(){const o=[];Object.keys(S).sort().forEach(y=>(S[y]||[]).forEach((m,i)=>o.push({y,i,m})));return o;}
function liqIntacto(m){return (m.liq||[]).every((r,i)=>{let d=0;['ing','fij','hor','aho'].forEach(s=>(m[s]||[]).forEach(x=>{if(x.src==='liq:'+i&&x._d!=null)d+=+x._d||0;}));return Math.abs((+r.m||0)+d)<.005;});}
/* Qué cuenta del mes anterior es cada cuenta de este: la misma posición si se llama igual; si no, por nombre. -1: ninguna. */
function liqPares(p,m){const usadas={};return (m.liq||[]).map((r,i)=>{const n=nomL(r),q=p.liq||[];let j=(q[i]&&nomL(q[i])===n&&!usadas[i])?i:q.findIndex((x,k)=>!usadas[k]&&nomL(x)===n);if(!n||j<0)return -1;usadas[j]=1;return j;});}
function liqHereda(p,m){
  m.liq=m.liq||[];
  (p.liq||[]).forEach(a=>{const n=nomL(a);if(n&&+a.m&&!m.liq.some(x=>nomL(x)===n))m.liq.push(row(a.c,0));});
  const par=liqPares(p,m);
  m.lb=m.liq.map((r,i)=>{if(par[i]<0)return null;const v=+p.liq[par[i]].m||0;if(liqOculta(p.liq[par[i]])&&!+r.m&&!liqUsada(m,i))r.h=1;r.m=r2L((+r.m||0)+v);return[nomL(r),v];});
}
function liqSync(){
  try{const ms=liqMeses();for(let k=1;k<ms.length;k++){const m=ms[k].m;if(!Array.isArray(m.lb))continue;const p=ms[k-1].m,par=liqPares(p,m);
    (m.liq||[]).forEach((r,i)=>{if(par[i]<0)return;const v=+p.liq[par[i]].m||0,b=m.lb[i];if(b&&!liqOculta(r)){const d=r2L(v-b[1]);/* si en esa posición ahora hay otra cuenta (renombrada o corrida), no se mueve dinero: solo se vuelve a fijar la base */if(d&&b[0]===nomL(r))r.m=r2L((+r.m||0)+d);}m.lb[i]=[nomL(r),v];});}}catch(e){}
}
/* Hereda hasta el mes en curso (también los que se saltaron). Devuelve el mes del que salieron los saldos si trajo algo. */
function liqCarry(){
  /* Con sesión, solo después de cargar la nube: antes, un cambio automático se subiría encima de lo que haya en la cuenta */
  try{if((IS_SB||backend)&&!sync.ready)return null;}catch(e){return null;}
  const ms=liqMeses(),y=String(now.getFullYear()),t=ms.findIndex(x=>x.y===y&&x.i===now.getMonth());if(t<1)return null;
  /* Origen: el último mes con saldos propios; si nadie anotó saldos (solo movimientos), el primero que tenga algo */
  let s=t-1;while(s>=0&&!ms[s].m.lb&&liqIntacto(ms[s].m))s--;
  if(s<0){s=ms.findIndex((x,k)=>k<t&&(x.m.liq||[]).some(r=>+r.m));if(s<0)return null;}
  let de=null;
  for(let k=s+1;k<=t;k++){const m=ms[k].m,p=ms[k-1].m;if(m.lb||m.tot||!liqIntacto(m))continue;
    if(!(p.liq||[]).some(r=>+r.m))continue;liqHereda(p,m);de=ms[s];}
  return de;
}
/* Los apuntes pasan solos al mes nuevo (2 dic. 2026, pedido del dueño): un mes que todavía no tiene apuntes propios arranca con los
   del último mes que sí los tenía, hasta el mes en curso (también los saltados). Desde ahí son de ese mes: cambiarlos no toca los demás.
   m.ap=1 = el mes ya tiene sus apuntes (escritos o heredados), así borrarlos todos no los vuelve a traer. No rellena meses anteriores
   a diciembre de 2026 (AP_DESDE), para no llenar de golpe el historial de quien ya los usaba. */
const AP_DESDE=2026*12+11;
const apHay=m=>!!(m&&((m.eur||[]).some(r=>+r.a||+r.b||+r.d||+r.s||+r.p)||String(m.nota||'').trim()));
function apCarry(){
  try{if((IS_SB||backend)&&!sync.ready)return false;}catch(e){return false;}
  const ms=liqMeses(),t=ms.findIndex(x=>x.y===String(now.getFullYear())&&x.i===now.getMonth());if(t<0)return false;
  let ult=null,cambio=false;
  for(let k=0;k<=t;k++){const m=ms[k].m;
    if(m.ap||apHay(m)){if(!m.ap){m.ap=1;cambio=true;}ult=m;continue;}
    if(!ult||(+ms[k].y)*12+ms[k].i<AP_DESDE)continue;
    m.eur=JSON.parse(JSON.stringify(ult.eur||[]));m.nota=ult.nota||'';m.ap=1;ult=m;cambio=true;}
  return cambio;
}
function apAlDia(){if(apCarry())saveAuto();}
let liqTraido=0;
function liqAlDia(){
  const de=liqCarry();if(!de)return;
  liqTraido=Date.now();saveAuto();setTimeout(()=>toast('Tus saldos siguen desde '+MES[de.i].toLowerCase()+'.',null,false,true),400);
}
/* La deuda de tarjetas pasa sola al mes nuevo. m.ch={tarjeta:1} marca el «Saldo anterior» heredado: se vuelve a
   calcular en cada guardado (deudaSync), así un pago o una compra anotados después en el mes anterior también cuentan.
   Hereda aunque el mes ya tenga consumos; escribir en «Saldo anterior» quita la marca. Los meses anteriores a
   noviembre de 2026 no se rellenan (decisiones del dueño del 28 nov. 2026). */
const DEUDA_DESDE=["2026",10];
const usaTarj=(m,k)=>(m[k]||[]).some(r=>+r.m);
/* Lo que se hereda va por moneda (ADR-046): el saldo en la moneda de la tarjeta a copen y el de las otras a copenX. La suma de todo no cambia. */
function copiaDeuda(m,k,py,pi){
  const X=cardEndingX(py,pi,k),c0=curOf(k),ox={};
  Object.keys(X).forEach(c=>{if(c!==c0&&Math.abs(X[c])>=.005)ox[c]=X[c];});
  (m.copen=m.copen||{})[k]=Math.round((X[c0]||0)*100)/100;
  const t=m.copenX||{};if(Object.keys(ox).length)t[k]=ox;else delete t[k];
  if(Object.keys(t).length)m.copenX=t;else delete m.copenX;
}
function hereda(m,k,py,pi){copiaDeuda(m,k,py,pi);(m.ch=m.ch||{})[k]=1;}
function deudaSync(){
  try{const ms=liqMeses();for(let j=1;j<ms.length;j++){const m=ms[j].m;if(!m.ch)continue;const p=ms[j-1];
    CARDS.forEach(k=>{if(m.ch[k])copiaDeuda(m,k,p.y,p.i);});}}catch(e){}
}
/* Hereda hasta el mes en curso, también los meses saltados. Devuelve lo que trajo al mes en curso. */
function deudaCarry(){
  try{if((IS_SB||backend)&&!sync.ready)return null;}catch(e){return null;}
  try{const ms=liqMeses(),y=String(now.getFullYear()),t=ms.findIndex(x=>x.y===y&&x.i===now.getMonth());
    const d=ms.findIndex(x=>x.y===DEUDA_DESDE[0]&&x.i===DEUDA_DESDE[1]);if(t<1||d<1)return null;
    const got=[];let cambio=false;
    CARDS.forEach(k=>{
      let ini=ms.findIndex(x=>usaTarj(x.m,k)||(x.m.copen&&x.m.copen[k]!=null));if(ini<0)return;/* tarjeta sin historia */
      for(let j=Math.max(d,ini+1);j<=t;j++){const m=ms[j].m;if(m.tot||(m.copen&&m.copen[k]!=null))continue;
        const pe=cardEnding(ms[j-1].y,ms[j-1].i,k);hereda(m,k,ms[j-1].y,ms[j-1].i);cambio=true;if(j===t&&Math.abs(pe)>=.005)got.push(BANKN[k]+" "+fmtC(k,pe));}
    });
    return cambio?got:null;}catch(e){return null;}
}
function deudaAlDia(){
  const got=deudaCarry();if(!got)return;
  saveAuto();if(got.length)setTimeout(()=>toast('Traje del mes anterior lo que debes en tarjetas: '+got.join(', ')+'.',null,false,true),Date.now()-liqTraido<1000?6600:400);/* si acaba de salir el de los saldos, este espera su turno */
}
function viewMes(i){
  const m=S[year][i],D=dv(m);
  const today=(year===String(now.getFullYear()))?now.getMonth():-1;
  const kp=(l,id,v)=>`<div class="kpi"><div class="kl">${l}</div><div class="kv" id="${id}">${v}</div></div>`;
  const prev=i>0?`<a class="nav" href="#${SLUG[i-1]}" aria-label="Mes anterior">←</a>`:`<span class="nav dis" aria-hidden="true">←</span>`;
  const next=i<11?`<a class="nav" href="#${SLUG[i+1]}" aria-label="Mes siguiente">→</a>`:`<span class="nav dis" aria-hidden="true">→</span>`;
  if(!m.liq)m.liq=LIQ();
  const pm=PM();if(!m.q)m.q=[50,30,20];
  const pr=pm.rows.map((r,j)=>`<div class="pr"><div class="l"><span>${r[0]}</span><input id="p-${j}" type="number" data-p="${j}" value="${m[pm.k][j]}" aria-label="Porcentaje de ${r[0]}"><span class="ms">%</span><b id="pm${j}" style="min-width:92px;text-align:right;font-family:var(--font-num);font-weight:500">S/ 0.00</b></div><div class="bar"><div id="pb${j}" style="background:${r[1]}"></div></div><div class="l"><span class="ms" id="pu${j}"></span><span class="pill" id="ps${j}"></span></div></div>`).join('');
  const lq=sum(m.liq),hsub=i===today?'Lo que tienes hoy en Yape, Plin y efectivo.':'Lo que tenías al cierre de '+MES[i].toLowerCase()+' en Yape, Plin y efectivo.';
  const liqDatos=(r,mm)=>{const v=+r.m||0,pos=mm.liq.reduce((a,x)=>a+(liqOculta(x)?0:Math.max(0,+x.m||0)),0),p=v>0&&pos>0?v/pos*100:0;return ` data-ini data-pc="${p?(p<1?'<1%':p>=99.5&&p<100?'>99%':Math.round(p)+'%'):''}" style="--p:${p.toFixed(2)}%"${v?'':' class="cero"'}`;};
  const liqRead=`<div class="liq-h"><span class="hero-l">Dónde está tu dinero</span><span class="liq-bt">${m.liq.filter(liqVis).length>1?'<button type="button" class="liq-ed" data-act="movliq" aria-label="Mover dinero entre tus cuentas">Mover</button>':''}<button type="button" class="liq-ed" data-act="cuad" aria-label="Cuadrar cuentas con tu banco">Cuadrar</button><button type="button" class="liq-ed" data-act="liqedit">Editar</button></span></div>${m.cq?`<div class="sello-w"><span class="sello"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>${'Cuadra · '+esc(m.cq.f.replace('-',' '))}</span></div>`:''}<ul class="liq-list">${m.liq.map((r,j)=>[r,j]).filter(x=>((x[0].c||'').trim()||+x[0].m)&&!liqOculta(x[0])).map(([r,j])=>`<li${liqDatos(r,m)}><button type="button" class="liq-nm" data-act="hist" data-i="${j}" aria-label="Ver los movimientos de ${esc((r.c||'').trim()||'esta cuenta')}"><span data-x="${esc((Array.from((r.c||'').trim())[0]||'·').toLocaleUpperCase('es'))}">${esc((r.c||'').trim()||'Sin nombre')}</span><span class="liq-chev" aria-hidden="true">›</span></button><b class="${+r.m<0?'neg':''}">${fmtC('liq',+r.m||0)}</b></li>`).join('')||'<li class="ms">Agrega tus cuentas con «Editar».</li>'}</ul>`;
  const liqEditH=`<div class="liq-h"><span class="hero-l">Edita tus cuentas</span><span class="liq-bt"><button type="button" class="liq-ed" data-act="cuad" aria-label="Cuadrar cuentas con tu banco">Cuadrar</button><button type="button" class="liq-ed" data-act="liqedit">Listo</button></span></div><div class="liq-rows">${rowsHtml(m,'liq','bnk')}</div><button type="button" class="b add" data-add="liq">+ Agregar cuenta</button>${m.liq.map((r,i)=>liqOculta(r)?'<button type="button" class="b add" data-liqback="'+i+'">Recuperar '+esc(r.c)+'</button>':'').join('')}<div class="liq-n">Aquí administras tus cuentas: nombre, agregar y quitar. Para cambiar un saldo usa «Cuadrar».</div>`;
  return `${mtabsHtml()}<section class="hero with-liq"><div class="hero-main">
    <div class="hero-top"><div><div class="hero-k">${year}</div><h1>${MES[i]}</h1><div class="pills" style="margin-top:6px">${i===today?'<span class="pill">Mes actual</span>':''}<span class="pill" id="pillh" hidden>Cotidiano sobre ${fmt(cfg.alerta)}</span></div></div><div class="pills">${prev}${next}</div></div>
    <div class="tnum"><div class="hero-l">Tienes disponible ${qh('disp')}</div><div class="hero-v${lq<0?' neg':''}" id="hL">${fmtC('liq',lq)}</div><div class="hero-s">${hsub}</div></div>${(year===String(now.getFullYear())&&i===now.getMonth())?saldosMini():''}
    <div class="hbud"><div class="hbud-t"><span class="hbud-l">Te queda según tu presupuesto</span><span class="hbud-h">Lo que traías al empezar ${MES[i].toLowerCase()}, más ingresos, menos gastos, ahorro e inversión.</span></div><b id="hR">${fmt(quedaMes(m))}</b></div>
    <div class="hbar" id="hbar" aria-hidden="true"></div><div class="hleg" id="hleg"></div>
    <div class="acts"><button type="button" data-act="cierre" aria-haspopup="dialog">Cierre de mes</button><button type="button" data-act="rep">Descargar reporte</button></div></div>
    <aside class="liq" aria-label="Dónde está tu dinero">${liqEdit?liqEditH:liqRead}<div class="liq-t"><span>Total</span><b id="t-liq">${fmtC('liq',lq)}</b></div></aside>
  </section>
  ${m.tot?'<div class="banner">Este mes trae solo totales de tu registro anterior. Lo que registres se suma a esos totales.</div>':''}
  ${cierreBarHtml(i)}${avisosHtml(i)}${porPagarHtml(i)}<button type="button" class="busqb" data-act="buscar" data-t="mov" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span>Buscar movimientos</span></button><div class="board" id="board"><div class="kpis bcard bare" data-cid="mk">${kp('Ingreso total','kI',fmt(D.ing))}${kp('Total gastado','kG',fmt(D.gas))}${kp('Total invertido','kV',fmt(D.inv))}${kp('Ahorro del mes','kA',fmt(D.aho))}</div>
  <div class="secs">
    ${cierreHtml(i)}
    <section class="card bcard" data-cid="pre" style="--h:var(--h-pre)">${secHead('pre','Presupuesto',qh('pre'))}<div class="cb sbody"${isFold('pre')?' hidden':''}><div class="ms" style="margin-bottom:12px">Regla 50/30/20: necesidades, deseos y ahorro, según el grupo de cada gasto.</div>${pr}</div><div class="note" id="psum"></div></section>
    <section class="card bcard" data-cid="dg" style="--h:var(--h-pre)">${secHead('dg','¿Dónde gastas más?')}<div class="cb sbody" id="dgbox">${dgInner(m)}</div></section>
    ${semanaHtml(i)}
    ${sec(m,'ing','Ingresos','h-ing','ing')}
    ${sec(m,'fij','Gastos fijos','h-fij','gas','span2')}
    ${sec(m,'hor','Gastos cotidianos','h-hor','gas','span2')}
    ${antojosHtml(m)}
    ${CARDS.map(k=>cardSec(i,k)).join('')}
    ${sec(m,'aho','Ahorros','h-aho','aho')}
    ${sec(m,'inv','Inversiones','h-inv','bnk')}
  </div>
  <div class="g3">
    <section class="card bcard" data-cid="mc1"><div class="cb"><h2 class="ttl">Distribución del mes</h2><div class="cap">Cómo se repartió tu ingreso.</div><div id="w1" class="cw s"><canvas id="mc1" role="img" aria-label="Distribución del mes"></canvas></div><div class="empty" id="e1" hidden>Sin movimientos todavía en ${MES[i].toLowerCase()}.</div><div class="lg" id="lg1"></div></div></section>
    <section class="card bcard" data-cid="mc2"><div class="cb"><h2 class="ttl">Contra el mes anterior</h2><div class="cap">Fijos, cotidianos, ahorros e inversión.</div><div id="w2" class="cw s"><canvas id="mc2" role="img" aria-label="Comparación con el mes anterior"></canvas></div><div class="empty" id="e2" hidden>Sin movimientos todavía en ${MES[i].toLowerCase()}.</div><div class="lg" id="lg2"></div></div></section>
    <section class="card bcard" data-cid="mc3"><div class="cb"><h2 class="ttl">Saldo por cuenta</h2><div class="cap">Ahorros e inversiones son tu dinero. Las barras claras son el crédito que te queda en cada tarjeta.</div><div id="w3" class="cw s"><canvas id="mc3" role="img" aria-label="Saldo por cuenta"></canvas></div><div class="empty" id="e3" hidden>Agrega montos en los bancos, ahorros o inversiones para verlos aquí.</div></div></section>
  </div>
  <section class="card bcard" data-cid="hm1"><div class="cb"><h2 class="ttl">Gasto por día</h2><div class="cap">Calendario de ${MES[i].toLowerCase()}: más oscuro, más gasto ese día.</div><div id="hmgrid" class="hm7"></div><div class="ms" id="hmleg" style="margin-top:10px"></div></div></section>
  ${tcmCard(m,i)}
  ${eurSec(m)}
  </div>`;
}
function drawMonthCharts(anim){
  killCharts();
  const m=S[year][view],D=dv(m),prev=view>0?dv(S[year][view-1]):null;
  const vis=(w,e,on)=>{const a=document.getElementById(w),b=document.getElementById(e);if(a)a.hidden=!on;if(b)b.hidden=on;};
  const avOf=k=>{const l=+(cfg.credito||{})[k]||0;return l>0?l-cardEnding(year,view,k):0;},nC=CARDS.length;
  const bankOn=(CARDS.reduce((a,k)=>a+avOf(k),0)+D.sAho+D.inv)>0;
  vis('w1','e1',D.on);vis('w2','e2',D.on);vis('w3','e3',bankOn);
  const b=base(anim);
  const lg1=document.getElementById('lg1'),lg2=document.getElementById('lg2');
  if(D.on){
    const Lb=['Gastos fijos','Gastos cotidianos','Ahorros','Inversión','Sobró este mes'],C=[cv('--c-fij'),cv('--c-hor'),cv('--c-aho'),cv('--c-inv'),cv('--c-res')],V=[D.fij,D.hor,D.aho,D.inv,Math.max(0,D.res)];
    if(lg1)lg1.innerHTML=Lb.map((l,k)=>`<span><i style="background:${C[k]}"></i>${l} ${num2(V[k])}</span>`).join('');
    const t1=ctype('mc1','doughnut');
    mkChart('mc1',{type:t1,data:{labels:Lb,datasets:[{data:V,backgroundColor:C,borderColor:cv('--surface'),borderWidth:2}]},options:{...b,cutout:t1==='doughnut'?'64%':0,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+c.label+': '+fmt(c.parsed)}}}}});
    const ds=[],mk=(l,d,c)=>({label:l,data:d,backgroundColor:c,borderColor:c,borderRadius:4,maxBarThickness:18,tension:.25,pointRadius:3});
    if(prev&&prev.on)ds.push(mk(MES[view-1],[prev.fij,prev.hor,prev.aho,prev.inv],cv('--c-res')));
    ds.push(mk(MES[view],[D.fij,D.hor,D.aho,D.inv],cv('--accent')));
    if(lg2)lg2.innerHTML=ds.map(d=>`<span><i style="background:${d.backgroundColor}"></i>${d.label}</span>`).join('');
    mkChart('mc2',{type:ctype('mc2','bar'),data:{labels:['Fijos','Cotidiano','Ahorros','Inversión'],datasets:ds},options:{...b,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false},tooltip:tipMoney},scales:axes()}});
  }else{if(lg1)lg1.innerHTML='';if(lg2)lg2.innerHTML='';}
  if(bankOn){
    const t3=ctype('mc3','bar'),dn=t3==='doughnut',alp=(c,x)=>{const h=/^#?([0-9a-f]{6})$/i.exec(String(c||'').trim());if(!h)return c;const n=parseInt(h[1],16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+x+')';};
    const full=CARDS.map(k=>cv('--h-'+k)).concat([cv('--h-aho'),cv('--h-inv')]),fill=full.map((c,j)=>j<nC?alp(c,.22):c);
    mkChart('mc3',{type:t3,data:{labels:CARDS.map(k=>T('Crédito')+' '+BANKN[k]).concat(['Ahorros','Inversiones']),datasets:[{label:'Disponible',data:CARDS.map(avOf).concat([D.sAho,D.inv]),backgroundColor:fill,borderColor:dn?cv('--surface'):full,borderWidth:dn?2:CARDS.map(()=>2).concat([0,0]),borderRadius:dn?0:4,maxBarThickness:34}]},options:{...b,cutout:dn?'60%':undefined,plugins:{legend:{display:dn,position:'bottom',labels:{color:cv('--muted'),boxWidth:10,font:{size:11}}},tooltip:{callbacks:{label:c=>' '+T(c.dataIndex<nC?'Crédito disponible (no es tu dinero)':'Tu dinero')+': '+fmt(dn?c.parsed:c.parsed.y)}}},scales:dn?{}:axes()}});
  }
  drawHeatmap();
}
function drawHeatmap(){
  const g=document.getElementById('hmgrid');if(!g)return;
  const m=S[year][view],days=new Date(+year,view+1,0).getDate(),first=(new Date(+year,view,1).getDay()+6)%7;
  const tot={};let max=0;
  ['fij','hor'].forEach(s=>(m[s]||[]).forEach(r=>{const d=parseInt(r.f)||0,v=+r.m||0;if(d>=1&&d<=days&&v){tot[d]=(tot[d]||0)+v;if(tot[d]>max)max=tot[d];}}));
  let html=['L','M','M','J','V','S','D'].map(h=>`<div class="hmhead">${h}</div>`).join('');
  for(let i=0;i<first;i++)html+='<div class="hmcell empty"></div>';
  for(let d=1;d<=days;d++){const v=tot[d]||0,int=max>0?v/max:0,bg=v>0?`color-mix(in srgb, var(--accent) ${Math.round(14+int*76)}%, var(--surface-2))`:'var(--surface-2)';html+=`<div class="hmcell${v>0?' on':''}"${v>0?` data-p="${Math.round(14+int*76)}"`:''} style="background:${bg}" title="${MES[view]} ${d}: ${fmt(v)}" role="img" aria-label="${MES[view]} ${d}: ${fmt(v)}"><span>${d}</span></div>`;}
  g.innerHTML=html;hmInk();
  const lg=document.getElementById('hmleg');if(lg)lg.textContent=max>0?'Día de mayor gasto: '+fmt(max)+'. Toca o pasa el cursor por cada día para ver el detalle.':'Sin gastos fijos ni cotidianos este mes todavía. Los consumos de tarjeta están en cada tarjeta, más arriba.';
}
/* Número legible en cada día del calendario: con mucho color de fondo, el texto normal se pierde
   (en temas oscuros el acento es claro; en los claros, oscuro). Se usa el texto normal o el color
   de la superficie, el que contraste más; si ninguno llega a 4.5:1, se mueve un poco la intensidad. */
let hmPal=null;
function hmInk(){
  const g=document.getElementById('hmgrid');if(!g)return;const cells=g.querySelectorAll('.hmcell[data-p]');if(!cells.length)return;
  const pk=themeKey();
  if(!hmPal||hmPal.k!==pk){
    const pr=document.createElement('i');g.appendChild(pr);
    const rgb=v=>{pr.style.color=v;const c=getComputedStyle(pr).color,n=(c.match(/[\d.]+/g)||[]).map(Number);return /^color\(/.test(c)?n.slice(0,3).map(x=>x*255):n.slice(0,3);};
    hmPal={k:pk,acc:rgb('var(--accent)'),s2:rgb('var(--surface-2)'),fg:rgb('var(--fg)'),su:rgb('var(--surface)')};pr.remove();
  }
  const {acc,s2,fg,su}=hmPal;
  const lum=c=>{const l=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});return .2126*l[0]+.7152*l[1]+.0722*l[2];};
  const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const ink=p=>{const bg=acc.map((a,i)=>a*p/100+s2[i]*(1-p/100)),f=cr(fg,bg),s=cr(su,bg);return f>=s?{c:f,v:''}:{c:s,v:'var(--surface)'};};
  cells.forEach(el=>{const p0=+el.dataset.p;let p=p0,k=ink(p);
    for(let d=2;k.c<4.5&&d<=40;d+=2){for(const q of [p0+d,p0-d]){if(q<14||q>100)continue;const t=ink(q);if(t.c>=4.5){p=q;k=t;break;}}}
    if(p!==p0)el.style.background=`color-mix(in srgb, var(--accent) ${p}%, var(--surface-2))`;
    el.firstChild.style.color=k.v;});
}
function refreshMonth(anim){passBegin();try{refreshMonth1(anim);}finally{passEnd();}}
function refreshMonth1(anim){
  const m=S[year][view],D=dv(m);
  const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  set('tcm-st',tcmInfo(m));
  set('kI',fmt(D.ing));set('kG',fmt(D.gas));set('kV',fmt(D.inv));set('kA',fmt(D.aho));set('kR',fmt(D.res));
  const r=document.getElementById('kR');if(r)r.classList.toggle('neg',D.res<0);
  {const p=ahoPos(m);if(p)set('t-inv',fmt(Math.round(invAccts(p[0],p[1]).reduce((a,x)=>a+x.v,0)*100)/100));}
  ['ing','liq','fij','hor'].forEach(s=>{const v=sumIn(m,s);const fx={};(m[s]||[]).forEach(r=>{if(r.cur&&r.cur!==curOf(s)&&+r.m)fx[r.cur]=(fx[r.cur]||0)+(+r.m);});const inc=Object.keys(fx).map(c=>c+' '+num2(fx[c])).join(' y ');set('t-'+s,fmtC(s,v)+(curOf(s)!=='S/'?' ≈ '+fmt(solesOf(m,s)):'')+(inc?' · incluye '+inc:''));});
  ['ing','fij','hor'].forEach(s=>{const e=document.getElementById('mvs-'+s);if(e)e.innerHTML=fichaMesInner(m,s);});
  CARDS.forEach(k=>{const debt=cardEnding(year,view,k),lim=+(cfg.credito||{})[k]||0,cd=document.getElementById('cd-'+k);set('cd-'+k,fmtC(k,debt));set('ca-'+k,fmtC(k,lim-debt));const cm=document.getElementById('cm-'+k);if(cm)cm.style.width=(lim>0?Math.min(100,Math.max(0,debt/lim*100)):0)+'%';if(cd)cd.classList.toggle('neg',debt>0);const cx=document.getElementById('cper-'+k);if(cx)cx.innerHTML=perTexto(k);const cmx=document.getElementById('cx-'+k);if(cmx)cmx.innerHTML=cardMon(year,view,k);const cp=document.getElementById('cp-'+k);if(cp)cp.innerHTML=payInfo(k,view).h;const cu=document.getElementById('cu-'+k);if(cu){cu.textContent=cardUso(debt,lim);cu.className='cuso'+cardLv(debt,lim);}const cw=document.getElementById('cmw-'+k);if(cw)cw.className='meter cardmeter'+cardLv(debt,lim);const cs=document.getElementById('cs-'+k);if(cs)cs.innerHTML=cardCfgRes(k);});
  {const dg=document.getElementById('dgbox');if(dg)dg.innerHTML=dgInner(m);}
  {const c=document.getElementById('ciebox');if(c)c.innerHTML=cierreInner(view);}
  {const is=document.getElementById('ingsum');if(is)is.innerHTML=ingSumInner(m);}
  const pm=PM();if(!m.q)m.q=[50,30,20];
  pm.rows.forEach((r,j)=>{
    const used=r[2]==='ai'?D.aho+D.inv+D.aiG:D[r[2]],amt=D.ing*m[pm.k][j]/100,over=used>amt&&amt>0,bar=document.getElementById('pb'+j);
    set('pm'+j,fmt(amt));
    if(bar){bar.style.width=(amt>0?Math.min(100,used/amt*100):0)+'%';bar.style.background=(r[3]==='max'&&over)?'var(--bad)':r[1];}
    set('pu'+j,(r[3]==='max'?'Gastado ':'Llevas ')+fmt(used)+' de '+fmt(amt));
    const st=document.getElementById('ps'+j);
    if(st){let txt,cls;
      if(amt<=0){txt='Sin ingreso';cls='pill';}
      else if(r[3]==='max'){txt=over?'Te pasaste '+fmt(used-amt):'Dentro del límite';cls='pill '+(over?'bad':'ok');}
      else{txt=used>=amt?'Meta cumplida':'Faltan '+fmt(amt-used);cls='pill '+(used>=amt?'ok':'warn');}
      st.textContent=txt;st.className=cls;}
  });
  const sp=m[pm.k].reduce((a,x)=>a+(+x||0),0),ps=document.getElementById('psum');
  if(ps){ps.textContent='Suma de porcentajes: '+sp+'%'+(sp===100?'':' (debería sumar 100%)');ps.style.color=sp===100?'':'var(--bad)';}
  const hv=document.getElementById('hR');if(hv)hv.textContent=fmt(quedaMes(m));
  {const hl=document.getElementById('hL'),lq=sum(m.liq);if(hl){hl.textContent=fmtC('liq',lq);hl.classList.toggle('neg',lq<0);}}
  const hb=document.getElementById('hbar'),qm=quedaMes(m),sal=D.gas+D.aho+D.inv,tot=Math.max(qm+sal,sal)||1;
  const sg=[['Fijos',D.fij,'var(--c-fij)'],['Cotidiano',D.hor,'var(--c-hor)'],['Ahorro',D.aho,'var(--c-aho)'],['Inversión',D.inv,'var(--c-inv)']];
  if(hb)hb.innerHTML=sg.map(x=>`<span style="width:${x[1]/tot*100}%;background:${x[2]}"></span>`).join('')+`<span style="width:${Math.max(0,qm)/tot*100}%;background:rgba(255,255,255,.5)"></span>`;
  const hl=document.getElementById('hleg');if(hl)hl.innerHTML=sg.map(x=>`<span><i style="background:${x[2]}"></i>${x[0]} ${num2(x[1])}</span>`).join('')+(qm>0?`<span><i style="background:rgba(255,255,255,.5)"></i>Te queda ${num2(qm)}</span>`:'');
  const p=document.getElementById('pillh');if(p)p.hidden=!(D.hor>cfg.alerta);
  drawMonthCharts(!!anim);
}

