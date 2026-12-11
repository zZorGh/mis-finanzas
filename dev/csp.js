// Huellas de los scripts en línea para la CSP (4 dic. 2026): en vez de 'unsafe-inline', script-src lleva el 'sha256-…' de cada
// <script> sin src de la página. Si un script cambia y su huella no, el navegador no lo ejecuta y la página queda en blanco:
// por eso armar.js las recalcula solo y el gancho de commit (armar.js --indice) no deja subir una huella vieja.
//   node csp.js             recalcula las huellas de inicio/index.html y legal.html (index.html lo hace armar.js)
//   node csp.js --comprobar falla si alguna de las tres páginas tiene huellas que no corresponden
const crypto=require('crypto');
// Scripts que el navegador ejecuta: se recorren en orden (cada uno termina en su </script>), sin los de src ni los text/plain.
function inline(html){
  const out=[];let i=0;
  while((i=html.indexOf('<script',i))>=0){
    const gt=html.indexOf('>',i),attrs=html.slice(i+7,gt),end=html.indexOf('</script>',gt);if(gt<0||end<0)break;
    if(!/\bsrc=/.test(attrs)&&!/type=["']?text\/plain/.test(attrs))out.push(html.slice(gt+1,end));
    i=end+9;
  }
  return out;
}
const huella=s=>"'sha256-"+crypto.createHash('sha256').update(s,'utf8').digest('base64')+"'";
const huellas=html=>[...new Set(inline(html).map(huella))];
// Bloques <style> (11 dic. 2026, ADR-047): style-src-elem lleva la huella de cada uno en vez de 'unsafe-inline'; los atributos style="…"
// siguen permitidos con style-src-attr, porque la app los arma por cientos desde JavaScript.
function bloques(html){const out=[];html.replace(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/g,(m,c)=>{out.push(c);return m;});return out;}
const huellasEstilo=html=>[...new Set(bloques(html).map(huella))];
// Pone las huellas en el script-src de la CSP de `texto` (que puede ser solo la pieza con la cabecera)
function conHuellas(texto,hs,ss){
  let t=texto.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*?script-src )([^;"]*)/,(m,a,b)=>{
    const resto=b.split(/\s+/).filter(x=>x&&x!=="'unsafe-inline'"&&!/^'sha256-/.test(x)),i=resto.indexOf("'self'");
    resto.splice(i<0?0:i+1,0,...hs);return a+resto.join(' ');});
  if(!ss)return t;
  const dirs=/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)/;
  return t.replace(dirs,(m,a,c)=>{
    const l=c.split(/;\s*/).filter(x=>x&&!/^style-src-(elem|attr)\b/.test(x)),i=l.findIndex(x=>/^style-src\b/.test(x));
    const fuente=i<0?[]:l[i].split(/\s+/).slice(1).filter(x=>x!=="'unsafe-inline'"&&!/^'sha256-/.test(x));
    l.splice(i<0?l.length:i+1,0,'style-src-elem '+[...new Set(["'self'",...ss,...fuente.filter(x=>x!=="'self'")])].join(' '),"style-src-attr 'unsafe-inline'");
    return a+l.join('; ');});
}
const fijar=html=>conHuellas(html,huellas(html),huellasEstilo(html));
// Problemas de una página: sin CSP, con 'unsafe-inline' en scripts o con huellas que no corresponden
function revisar(html){
  const m=html.match(/<meta http-equiv="Content-Security-Policy" content="[^"]*?script-src ([^;"]*)/);
  if(!m)return['no tiene CSP con script-src'];
  const p=m[1].split(/\s+/),e=[];
  if(p.includes("'unsafe-inline'"))e.push("script-src aún permite 'unsafe-inline'");
  const tiene=p.filter(x=>/^'sha256-/.test(x)).sort().join(' '),debe=huellas(html).sort().join(' ');
  if(tiene!==debe)e.push('las huellas de los scripts no corresponden (corre: node dev/armar.js)');
  const el=(html.match(/<meta http-equiv="Content-Security-Policy" content="[^"]*?style-src-elem ([^;"]*)/)||[])[1];
  if(el===undefined)e.push('no tiene style-src-elem con huellas para los bloques <style>');
  else{const q=el.split(/\s+/);
    if(q.includes("'unsafe-inline'"))e.push("style-src-elem aún permite 'unsafe-inline'");
    if(q.filter(x=>/^'sha256-/.test(x)).sort().join(' ')!==huellasEstilo(html).sort().join(' '))e.push('las huellas de los bloques <style> no corresponden (corre: node dev/armar.js)');}
  return e;
}
module.exports={inline,huella,huellas,bloques,huellasEstilo,conHuellas,fijar,revisar};
if(require.main===module){
  const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..'),comp=process.argv.includes('--comprobar');let mal=0;
  for(const f of comp?['index.html','inicio/index.html','legal.html']:['inicio/index.html','legal.html']){
    const p=path.join(ROOT,f),h=fs.readFileSync(p,'utf8');
    if(comp){const e=revisar(h);if(e.length){mal++;console.error('✘ '+f+': '+e.join('; '));}}
    else{const n=fijar(h);if(n!==h){fs.writeFileSync(p,n);console.log('✔ huellas al día en '+f);}}
  }
  if(comp){if(mal)process.exit(1);console.log('✔ CSP sin unsafe-inline en scripts y con huellas al día en las tres páginas');}
}
