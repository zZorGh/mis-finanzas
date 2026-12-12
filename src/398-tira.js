/* «La tira» (ADR-050): la tira se imprime al abrir el mes, el total rueda cuando cambia y un gasto recién anotado
   sale impreso con su sello. Solo en el estilo Cuadre y sin «reducir movimiento». Es puro adorno: #hL siempre
   tiene el valor final; el contador es una capa encima. */
let tiraPend=null,tiraVisto=null,tiraImpresa=false;
function tiraAnima(el,pasos,op){if(el&&el.animate)el.animate(pasos,Object.assign({fill:'backwards',easing:'cubic-bezier(.2,.8,.2,1)'},op));}
function tiraRueda(v,desde,demora){
  const hasta=v.textContent,caja=v.parentNode;if(!caja||!v.offsetWidth)return;
  const cs=getComputedStyle(v),alto=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.15,a=desde.padStart(hasta.length,' ').slice(-hasta.length);
  const o=document.createElement('span');o.className='odo';o.setAttribute('aria-hidden','true');
  o.style.cssText='left:'+v.offsetLeft+'px;top:'+v.offsetTop+'px;height:'+alto+'px;font:'+cs.font+';font-size:'+cs.fontSize+';line-height:'+alto+'px;letter-spacing:'+cs.letterSpacing+';color:'+cs.color+';padding-left:'+cs.paddingLeft;
  const gira=[];
  [...hasta].forEach((c,j)=>{const i=document.createElement('i');
    if(!/[0-9]/.test(c)){i.textContent=c;o.appendChild(i);return;}
    const col=document.createElement('span');col.className='col';
    for(let n=0;n<10;n++){const d=document.createElement('i');d.textContent=n;col.appendChild(d);}
    col.style.transform='translateY('+(-(/[0-9]/.test(a[j])?+a[j]:0)*alto)+'px)';col.style.transitionDelay=(demora+j*45)+'ms';
    o.appendChild(col);gira.push([col,+c]);});
  caja.appendChild(o);v.style.opacity='0';
  requestAnimationFrame(()=>requestAnimationFrame(()=>gira.forEach(([col,n])=>{col.style.transform='translateY('+(-n*alto)+'px)';})));
  setTimeout(()=>{o.remove();v.style.opacity='';},demora+hasta.length*45+1000);
}
function tiraMes(){
  const pend=tiraPend;tiraPend=null;
  const skin=document.documentElement.dataset.skin;
  if((skin&&skin!=='cuadre')||!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  requestAnimationFrame(()=>{
    const hero=app.querySelector('.hero.with-liq'),v=hero&&hero.querySelector('#hL'),liq=hero&&hero.querySelector('.liq');if(!v||!liq)return;
    const k=year+'-'+view,total=v.textContent,previo=tiraVisto&&tiraVisto.k===k?tiraVisto.total:null;
    tiraVisto={k,total};
    if(!tiraImpresa){
      tiraImpresa=true;
      [hero.querySelector('.tnum'),liq].forEach((el,j)=>tiraAnima(el,[{clipPath:'inset(-8px -12px 100% -12px)',transform:'translateY(-18px)'},{clipPath:'inset(-8px -12px -40px -12px)',transform:'none'}],{duration:j?700:420,delay:j*380,easing:'steps('+(j?12:6)+',end)'}));
      liq.querySelectorAll('.liq-list li').forEach((li,j)=>tiraAnima(li,[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:260,delay:620+j*120}));
      tiraRueda(v,total.replace(/[0-9]/g,'0'),200);
      hero.querySelectorAll('#hbar>*').forEach((s,j)=>{s.style.transformOrigin='left';tiraAnima(s,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:700,delay:500+j*130});});
      return;
    }
    if(previo===null||previo===total)return;
    tiraRueda(v,previo,pend?650:0);
    const lista=liq.querySelector('.liq-list');
    if(!pend||pend.k!==k||!lista)return;
    const linea=document.createElement('div');linea.className='tira-linea';
    const c=document.createElement('span');c.textContent=pend.c;const m=document.createElement('b');m.textContent='− '+pend.m;
    linea.append(c,m);lista.before(linea);
    tiraAnima(linea,[{height:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0},{height:'37px',opacity:1}],{duration:520,delay:350,easing:'steps(8,end)'});
    const s=document.createElement('div');s.className='tira-sello';s.textContent='Anotado';(innerWidth<900?hero.querySelector('.tnum'):liq).appendChild(s);
    tiraAnima(s,[{transform:'rotate(-8deg) scale(2.4)',opacity:0},{transform:'rotate(-8deg) scale(.92)',opacity:1,offset:.7},{transform:'rotate(-8deg) scale(1)',opacity:1}],{duration:380,delay:1500});
    if(navigator.vibrate)try{navigator.vibrate(18);}catch(e){}
  });
}
