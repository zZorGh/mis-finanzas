/* ---------- Mejoras: recurrentes, mes anterior, cuadre, respaldo, meta ---------- */
const MESN=v=>MES[+v.slice(5,7)-1]+' '+v.slice(0,4);
function fondoPlan(meta,aho){
  const f=cfg.fondoMes;if(!f||!/^\d{4}-\d{2}$/.test(f))return 'Elige una fecha y te digo cuánto ahorrar por mes.';
  const left=(+f.slice(0,4)-now.getFullYear())*12+(+f.slice(5,7)-1-now.getMonth());
  const miss=Math.max(0,meta-aho);
  if(miss<=0)return '¡Ya llegaste a la meta del fondo!';
  if(left<=0)return 'La fecha elegida ya pasó. Elige una fecha futura. Te faltan '+fmt(miss)+'.';
  return 'Te faltan '+fmt(miss)+'. Para llegar en '+MESN(f)+' necesitas ahorrar '+fmt(miss/left)+' por mes ('+left+(left===1?' mes':' meses')+').';
}
const emptyArr=a=>!a.some(r=>(r.c||'').trim()||+r.m);
function doPrev(){
  const m=S[year][view],pm=view>0?S[year][view-1]:(S[String(+year-1)]||[])[11];
  if(!pm){toast('No hay un mes anterior para copiar.');return;}
  liqCarry();
  let saldos=0;
  if(!m.lb&&liqIntacto(m)&&(pm.liq||[]).some(r=>+r.m)){liqHereda(pm,m);saldos=1;}
  const prevY=view>0?year:String(+year-1),prevI=view>0?view-1:11;let nc=0;
  CARDS.forEach(k=>{if(m.copen&&m.copen[k]!=null)return;if((m[k]||[]).some(r=>+r.m))return;if(hayDeudaX(cardEndingX(prevY,prevI,k))){hereda(m,k,prevY,prevI);nc++;}});
  save();render();
  if(!saldos&&!nc){toast('No había nada que traer: este mes ya tiene sus saldos.');return;}
  toast(saldos&&nc?'Traje del mes anterior los saldos de tus cuentas y lo que debes en tarjetas.':saldos?'Traje del mes anterior los saldos de tus cuentas.':'Traje del mes anterior lo que debes en tarjetas.');
}
const AYUDA={corte:["Corte y pago", "El día de corte es cuando el banco cierra la cuenta de tu tarjeta: lo que compras hasta ese día es lo que debes pagar. El día de pago es la fecha límite para pagarlo.", "Ejemplo: corte el 28 y pago el 25. Lo que compras hasta el 28 de noviembre se paga hasta el 25 de diciembre; lo que compras el 29 entra al siguiente periodo."],linea:["Línea de crédito", "Es lo máximo que el banco te deja gastar con la tarjeta. «Disponible» es lo que todavía puedes usar: tu línea menos lo que ya debes.", "Ejemplo: con una línea de S/ 3,000 y una deuda de S/ 800, te quedan S/ 2,200."],fij:["Gastos fijos", "Lo que pagas más o menos igual cada mes y casi no puedes evitar: alquiler, internet, el colegio, el celular.", "Si el monto cambia cada vez, probablemente es un gasto cotidiano."],hor:["Gastos cotidianos", "Los del día a día, que cambian de un mes a otro: comida, taxi, café, salidas.", "Son los que más puedes controlar. Anotarlos a diario es lo que más ayuda."],pre:["Presupuesto 50/30/20", "Una regla simple para repartir tu ingreso: 50% para necesidades (alquiler, comida, servicios), 30% para deseos (salidas, gustos) y 20% para ahorrar e invertir.", "Es una guía, no una obligación: puedes cambiar los porcentajes."],fondo:["Fondo de emergencia", "Dinero guardado para imprevistos, como quedarte sin trabajo o una urgencia médica. Lo común es juntar lo que gastas en 3 a 6 meses de gastos fijos.", "La app te muestra qué tan cerca estás de la meta que elegiste."],trea:["TREA y TEA", "Es lo que el banco te paga o te cobra en un año. La TREA es lo que ganas con tu ahorro; la TEA es lo que cuesta un crédito.", "Si anotas la TREA de tu cuenta, la app calcula cuánto ganas al mes."],disp:["Tienes disponible", "Es el dinero que tienes hoy en tus cuentas de uso diario, como Yape, Plin y efectivo. No incluye lo que ahorraste ni lo que invertiste.", "Lo que gastas con tarjeta no lo baja hasta que pagas la tarjeta."]};
/* Botón «?» junto a una palabra difícil: abre una explicación corta con ejemplo (sin modal de registro: no usa #sheet) */
function qh(id){const a=AYUDA[id];return a?'<button type="button" class="qh" data-ayuda="'+id+'" aria-label="¿Qué es esto? '+a[0]+'"><span aria-hidden="true">?</span></button>':'';}
function cierraAyuda(){['ayuda','ayudabg'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove();});if(ayudaDe&&ayudaDe.focus&&document.body.contains(ayudaDe))ayudaDe.focus();ayudaDe=null;}
let ayudaDe=null;
function abreAyuda(id,desde){
  const a=AYUDA[id];if(!a)return;cierraAyuda();ayudaDe=desde||null;
  const bg=document.createElement('div');bg.id='ayudabg';bg.className='sheetbg';
  const sh=document.createElement('div');sh.id='ayuda';sh.className='sheet ayuda';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label',a[0]);
  sh.innerHTML='<div class="sh-h"><b>'+esc(a[0])+'</b><button type="button" data-ay="x" aria-label="Cerrar">×</button></div><p class="ay-d">'+esc(a[1])+'</p><p class="ay-e">'+esc(a[2])+'</p><div class="srow"><button type="button" class="b p" data-ay="x">Entendido</button></div>';
  document.body.append(bg,sh);sh.querySelector('.b.p').focus();
  bg.addEventListener('click',cierraAyuda);sh.addEventListener('click',e=>{if(e.target.closest('[data-ay="x"]'))cierraAyuda();});
  sh.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cierraAyuda();}});
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ayuda]');if(!b)return;e.preventDefault();e.stopPropagation();abreAyuda(b.dataset.ayuda,b);},true);
const TOUR=[[[".tnum","#hL"], "", "Lo que tienes hoy", "Aquí ves cuánto dinero tienes ahora en Yape, Plin y efectivo. Se actualiza solo cuando anotas algo."], [["#fab", ".caplink"], "", "Anota en segundos", "Con este botón registras un gasto o un ingreso. Puedes escribir algo como «almuerzo 25 yape» y la app entiende el resto."], [["[data-cid=\"bbva\"] .cardtop","[data-cid=\"bbva\"]"], "tar", "Tus tarjetas", "Cuánto debes, cuánto te queda y cuándo pagar. Escribe el día de corte y de pago de tu tarjeta y la app arma tus periodos sola."], [["[data-cid=\"aho\"]"], "aho", "Tus ahorros", "Cada cuenta con su saldo. Deposita, retira y mira qué parte de tu ahorro es cada una."], [[".bnav a[href=\"#resumen\"]", "nav[aria-label=\"Meses\"] a[href=\"#resumen\"]"], "", "El año completo", "En el Resumen ves cómo te va mes a mes, tu fondo de emergencia y en qué se va tu dinero."]];
/* Recorrido guiado: resalta una parte de la app a la vez, con un texto amable. Se puede saltar y repetir desde Ajustes. */
let tourSt=null;
function tourObj(p){for(const s of p.s){const e=document.querySelector(s);if(e&&e.getClientRects().length)return e;}return null;}
function tourPon(){
  const t=tourSt;if(!t)return;const p={s:TOUR[t.i][0],tab:TOUR[t.i][1],t:TOUR[t.i][2],d:TOUR[t.i][3]};
  if(p.tab&&typeof setMesTab==='function'&&typeof view==='number')setMesTab(p.tab);
  const card=document.getElementById('tourc'),hl=document.getElementById('tourhl'),n=TOUR.length;
  card.innerHTML='<div class="tr-n">'+(t.i+1)+' de '+n+'</div><b class="tr-t">'+esc(p.t)+'</b><p class="tr-d">'+esc(p.d)+'</p><div class="srow"><button type="button" class="b" data-tr="atras"'+(t.i?'':' hidden')+'>Atrás</button><button type="button" class="b p" data-tr="sig">'+(t.i===n-1?'Terminar':'Siguiente')+'</button><button type="button" class="lnk" data-tr="x">Saltar</button></div>';
  card.setAttribute('aria-label',p.t);
  const sitúa=()=>{const e=tourObj({s:p.s});if(!e){hl.hidden=true;return;}const r=e.getBoundingClientRect(),m=6;hl.hidden=false;hl.style.cssText='top:'+(r.top-m)+'px;left:'+(r.left-m)+'px;width:'+(r.width+2*m)+'px;height:'+(r.height+2*m)+'px';};
  const e0=tourObj({s:p.s});if(e0)e0.scrollIntoView({block:'center',behavior:'auto'});
  requestAnimationFrame(()=>{sitúa();setTimeout(sitúa,250);});t.pos=sitúa;
  const b=card.querySelector('.b.p');if(b)b.focus({preventScroll:true});
}
function tourFin(){
  const t=tourSt;tourSt=null;['tour','tourhl','tourc'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove();});
  if(t&&t.tab0&&typeof setMesTab==='function')setMesTab(t.tab0);
  if(t&&t.de&&t.de.focus&&document.body.contains(t.de))t.de.focus();
}
function tourIni(de){
  if(tourSt||document.getElementById('tour'))return;
  const hoy=String(now.getFullYear());
  const arranca=()=>{
    if(!document.getElementById('hL')||document.getElementById('sheet')||document.getElementById('onbg'))return false;
    tourSt={i:0,de:de||null,tab0:typeof mesTab==='string'?mesTab:''};
    const bg=document.createElement('div');bg.id='tour';bg.className='tour';
    const hl=document.createElement('div');hl.id='tourhl';hl.className='tour-hl';hl.hidden=true;
    const c=document.createElement('div');c.id='tourc';c.className='tour-c';c.setAttribute('role','dialog');c.setAttribute('aria-modal','true');
    document.body.append(bg,hl,c);
    c.addEventListener('click',e=>{const b=e.target.closest('[data-tr]');if(!b||!tourSt)return;const a=b.dataset.tr;
      if(a==='x')tourFin();else if(a==='atras'&&tourSt.i>0){tourSt.i--;tourPon();}else if(a==='sig'){if(tourSt.i>=TOUR.length-1)tourFin();else{tourSt.i++;tourPon();}}});
    c.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();tourFin();}});
    bg.addEventListener('click',tourFin);
    tourPon();return true;};
  if(typeof view!=='number'||year!==hoy||view!==now.getMonth())location.hash=SLUG[now.getMonth()];
  let n=0;const va=()=>{if(arranca())return;if(n++<60)setTimeout(va,100);};va();
}
window.addEventListener('resize',()=>{if(tourSt&&tourSt.pos)tourSt.pos();});
document.addEventListener('scroll',()=>{if(tourSt&&tourSt.pos)tourSt.pos();},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tour]');if(!b)return;e.preventDefault();tourIni(b);},true);
