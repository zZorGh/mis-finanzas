/* ---------- Buscador de movimientos ----------
   Recorre todos los meses y años (movsDe, de 395). Cada palabra escrita debe estar en el movimiento: dentro del concepto, o como
   inicio de palabra del tipo, grupo, cuenta, mes o año. Un número también busca el monto. No guarda nada ni sale del equipo. */
let busq={q:'',n:0};
const BUSQ_N=50;
const BUSQ_T={ing:'Ingresos',gas:'Gastos',com:'Compras con tarjeta',pag:'Pagos de tarjeta',aho:'Ahorro neto',inv:'Inversión'};
function busqIndice(){
  const tc=new Map(),tcAho=(c,m)=>{if(c==='S/')return 1;let o=tc.get(m);if(!o){o={};tc.set(m,o);}if(o[c]===undefined)o[c]=ahoTc(c,m);return o[c];};
  return movsDe(S).filter(x=>x.sec==='ing'||x.sec==='fij'||x.sec==='hor'||x.sec==='aho'||x.sec==='inv'||CARDS.includes(x.sec)).map(x=>{
    const r=x.r,m=S[x.y][x.mi],cur=rowCur(x.sec,r),k=x.sec==='aho'?ahoKind(r):'',cta=String(r.src||'').slice(0,4)==='liq:'?((m.liq[+r.src.slice(4)]||{}).c||'').trim():'';
    x.g=CARDS.includes(x.sec)?'com':x.sec==='fij'&&r.card?'pag':(x.sec==='fij'||x.sec==='hor')?'gas':x.sec;
    x.tipo=x.g==='com'?'Compra con tarjeta':x.g==='pag'?'Pago de tarjeta':x.sec==='aho'?({dep:'Depósito a ahorro',ret:'Retiro de ahorro',tr:'Movimiento entre cuentas',aj:'Ajuste de ahorro'})[k]:x.sec==='hor'&&r.t==='ant'?'Antojo':x.sec==='inv'&&r.t==='aj'?'Cambio de valor':x.sec==='inv'&&invKind(r)==='ret'?'Retiro de inversión':SECN_C[x.sec];
    x.nom=(x.sec==='aho'?ahoName(r):String(r.c||'').trim())||'Sin descripción';
    x.cta=x.g==='com'?BANKN[x.sec]:cta;x.cur=cur;x.v=+r.m||0;x.edita=!(k==='tr'||k==='aj'||(x.sec==='inv'&&invKind(r)!=='dep'));
    x.sol=k==='tr'||k==='aj'?0:x.v*(x.sec==='aho'?tcAho(cur,m):rateC(cur,m));
    x.d=parseInt(r.f)||0;x.t=(+x.y*12+x.mi)*32+x.d;
    x.con=normTxt(x.nom);x.otros=normTxt([x.tipo,T(x.tipo),x.g==='gas'?kNom(x.sec,r):'',x.cta,x.g==='pag'?BANKN[r.card]||'':'',MES[x.mi],T(MES[x.mi]),x.y].join(' ')).split(/[^a-z0-9ñ]+/);
    return x;
  }).sort((a,b)=>b.t-a.t);
}
function busqFiltra(todo,q){
  const ps=normTxt(q).split(/\s+/).filter(p=>p&&p!=='s/'&&p!=='$'&&p!=='€');
  if(!ps.length){const hoy=(now.getFullYear()*12+now.getMonth())*32+now.getDate();return todo.filter(x=>x.t<=hoy).slice(0,15);}
  return todo.filter(x=>ps.every(p=>{
    if(x.con.includes(p)||x.otros.some(o=>o.indexOf(p)===0))return true;
    if(!/^\d[\d.,]*$/.test(p))return false;
    const n=parseMonto(p),a=Math.abs(x.v);if(!Number.isFinite(n))return false;
    return /[.,]/.test(p)?Math.abs(a-n)<0.005:Math.floor(a)===n;
  }));
}
function busqPinta(sh,todo){
  const q=busq.q.trim(),L=busqFiltra(todo,q),res=sh.querySelector('.bqres'),cab=sh.querySelector('.bqcab'),sumas={};
  L.forEach(x=>{sumas[x.g]=(sumas[x.g]||0)+x.sol;});
  cab.innerHTML=!q?'<b>'+(L.length?'Tus últimos movimientos':'Aún no tienes movimientos')+'</b>'
    :'<b>'+(L.length===1?'1 movimiento':L.length?L.length+' movimientos':'Sin resultados')+'</b>'
    +(L.length?'':'<div class="ms">Prueba con menos palabras o con parte del concepto.</div>')
    +'<div class="bqt">'+Object.keys(BUSQ_T).filter(g=>sumas[g]!==undefined&&L.some(x=>x.g===g)).map(g=>'<span><span>'+BUSQ_T[g]+'</span> <b data-notr>'+esc(fmt(Math.round(sumas[g]*100)/100))+'</b></span>').join('')+'</div>';
  res.innerHTML=L.slice(0,busq.n).map(x=>'<li><button type="button" class="hr" data-bq="'+todo.indexOf(x)+'"><span class="hd"><span data-notr>'+(x.d?x.d+' ':'')+esc(T(ABR[x.mi]).toLowerCase())+'</span>'+(x.y!==String(now.getFullYear())?'<span data-notr>'+esc(x.y)+'</span>':'')+'</span><span class="hc"><span data-notr>'+esc(x.nom)+'</span><span><span>'+esc(x.tipo)+'</span>'+(x.g==='gas'?' · <span>'+esc(kNom(x.sec,x.r))+'</span>':'')+(x.cta?' · <span data-notr>'+esc(x.cta)+'</span>':'')+'</span></span><span class="hm"><b data-notr>'+esc(x.cur+' '+num2(x.v))+'</b></span></button></li>').join('');
  const mas=sh.querySelector('.bqmas');mas.hidden=L.length<=busq.n;
}
function openBuscar(){
  if(document.querySelector('.authbg,#onbg'))return;
  closeSheet();closePanel();sheetFrom=document.activeElement;track('atajo','buscar');
  const todo=busqIndice();busq.n=BUSQ_N;
  const bg=document.createElement('div');bg.id='sheetbg';bg.className='sheetbg';
  const sh=document.createElement('div');sh.id='sheet';sh.className='sheet hist busq';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label','Buscar movimientos');
  sh.innerHTML='<div class="sh-h"><b>Buscar movimientos</b><button type="button" data-s="close" aria-label="Cerrar">×</button></div>'
    +'<input type="text" inputmode="search" enterkeyhint="search" id="bqi" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="80" aria-label="Buscar por concepto, monto, cuenta o mes" aria-describedby="bqh" placeholder="Farmacia, 18.50, Yape…">'
    +'<div class="ms" id="bqh">Busca en todos tus meses. Ejemplo: taxi octubre.</div>'
    +'<div class="bqcab" role="status"></div><ul class="bqres"></ul><button type="button" class="b bqmas" data-bqmas="1">Ver más</button>';
  document.body.append(bg,sh);
  const i=sh.querySelector('#bqi');i.value=busq.q;busqPinta(sh,todo);i.focus();i.select();
  i.addEventListener('input',()=>{busq.q=i.value;busq.n=BUSQ_N;busqPinta(sh,todo);sh.scrollTop=0;});
  i.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();i.blur();const f=sh.querySelector('[data-bq]');if(f&&matchMedia('(pointer:fine)').matches)f.focus();}});
  bg.addEventListener('click',closeSheet);
  sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.s==='close'){closeSheet();return;}
    if(b.dataset.bqmas){const n=busq.n;busq.n+=BUSQ_N;busqPinta(sh,todo);const f=sh.querySelectorAll('[data-bq]')[n];if(f)f.focus();return;}
    if(b.dataset.bq===undefined)return;
    const x=todo[+b.dataset.bq],arr=x&&((S[x.y]||[])[x.mi]||{})[x.sec],k=arr?arr.indexOf(x.r):-1,de=sheetFrom;
    if(k<0){closeSheet();toast('Ese movimiento cambió. Vuelve a buscarlo.');return;}
    closeSheet();
    if(x.edita){openEdit(x.sec,k,x.mi,x.y);sheetFrom=de;return;}
    /* Movimientos entre cuentas y ajustes de ahorro no se editan desde el registro: se abre su mes */
    if(innerWidth<900)setMesTab('aho');year=x.y;if(location.hash==='#'+SLUG[x.mi])render();else location.hash='#'+SLUG[x.mi];
  });
}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-act="buscar"]'))openBuscar();});
