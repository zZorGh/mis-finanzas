// Mismo entorno para todas las pruebas, en cualquier máquina: fecha, idioma y zona horaria de Lima.
// Sin esto, las pruebas que usan «el mes actual» se ponen en rojo solas al cambiar de mes.
// Se carga con `node -r ./entorno-pruebas.js tNN.js`; paralelo.js ya lo hace. Una prueba puede fijar su propia fecha después.
const {chromium}=require('playwright');

const HOY=new Date('2026-11-22T12:00:00-05:00');
// reducedMotion: las animaciones de adorno no deben volver inestables las pruebas; la que las mira lo cambia.
const BASE={locale:'es-PE',timezoneId:'America/Lima',reducedMotion:'reduce'};
const conBase=opciones=>Object.assign({},BASE,opciones);

// El registro rápido pliega lo ya elegido en celular (ADR-051). Las pruebas entran como quien tocó «Ver todo»; t172 lo quita.
const VER_TODO="try{if(!localStorage.getItem('cuadra-reg-todo'))localStorage.setItem('cuadra-reg-todo','1');if(!localStorage.getItem('cuadra-aj-todo'))localStorage.setItem('cuadra-aj-todo','1');}catch(e){}";
// Ajustes pliega sus tarjetas en celular; las pruebas entran con todas abiertas (la prueba de Ajustes plegado lo quita).

const lanzar=chromium.launch.bind(chromium);
chromium.launch=async(...args)=>{
  const navegador=await lanzar(...args);
  const nuevoContexto=navegador.newContext.bind(navegador);
  const nuevaPagina=navegador.newPage.bind(navegador);
  navegador.newContext=async opciones=>{
    const contexto=await nuevoContexto(conBase(opciones));
    await contexto.clock.setFixedTime(HOY);
    await contexto.addInitScript(VER_TODO);
    return contexto;
  };
  navegador.newPage=async opciones=>{
    const pagina=await nuevaPagina(conBase(opciones));
    await pagina.context().clock.setFixedTime(HOY);
    await pagina.context().addInitScript(VER_TODO);
    return pagina;
  };
  return navegador;
};
