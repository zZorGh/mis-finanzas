# dev/ — armado, pruebas y herramientas

No forma parte de la app: nada de aquí lo carga quien la usa (aunque, como el repositorio, es público). No contiene datos personales: `demo.json` es una cuenta de ejemplo.

## Primera vez
```
cd dev
npm install
npx playwright install chromium
git config core.hooksPath .githooks   # activa los controles de commit y subida
```

## Uso
- `npm run armar` — une las piezas de `../src/` en `../index.html` (`armar.js`). **Edita en `src/`, nunca `index.html`.**
- `npm run verificar` — comprueba el armado, corre el lint y después **todas las pruebas y escáneres en paralelo** (unos 7 min). Si todo pasa, guarda el sello `dev/.sello-pruebas` (no se sube); el gancho `pre-push` no deja subir cambios de la app sin un sello de esa versión exacta.
- `npm test` — solo las pruebas. `npm run scan` — solo los escáneres.
- `node paralelo.js t90 t94` — pruebas sueltas (sin sello). **No uses `node t90.js`:** correría con la fecha real.
- `npm run lint` — errores reales, también dentro de los HTML (`lint.js`).
- `npm run serve` — servidor local en http://127.0.0.1:8765 (sirve esta carpeta). `npm run wrap` genera `wrap-repo.html` (el `../index.html` dentro de un esqueleto mínimo). `paralelo.js` hace las dos cosas solo.
- `npm run regla` — revisa todo el repo contra la regla de oro (claves secretas, archivos de datos y tu lista privada `~/.cuadra/vigilar.txt`). Ver `regla-de-oro.js`.
- `npm run capturas` — regenera las capturas de celular de la landing (`inicio/img/*.jpg`) y `og.jpg` con los datos de ejemplo (`landing-shots.js`, plantilla `og.html`). Si cambian, sube también `CACHE` en `sw.js`.
- `cf-build.js` — versión para Cloudflare Pages (solo archivos públicos).
- `sk.js` / `ed.js` — capturas rápidas por estilo y del modo «Editar cuentas».

El escáner revisa contraste, desbordes y errores de JS en 3 estilos × claro/oscuro × móvil/escritorio, en la app, acceso y alta, landing y legal. Los avisos con `need:"grad"` y los de campos desactivados son falsos positivos conocidos (fondos con degradado).

Las librerías del CDN llevan `integrity` (en los `<script>` y en `SRI` dentro de la app). Si cambias de versión, recalcula la huella: `curl -s URL | openssl dgst -sha384 -binary | openssl base64 -A`.

## Reglas del arnés
- Las pruebas bloquean la red salvo el servidor local y reemplazan Chart.js por la copia de `node_modules`. Supabase está simulado: nada toca la base real. Excepción: `t86` **necesita internet** (baja ExcelJS y jsPDF reales).
- `entorno-pruebas.js` hace que todo navegador de prueba viva el **22 nov. 2026 en Lima**, en `es-PE`. Una prueba puede fijar otra fecha con `context.clock.setFixedTime`.
- Una prueba nueva puede imitar a `t84` (plantilla corta): siembra `localStorage['mis-finanzas-prototipo-v1']` y abre `wrap-repo.html#mes`. Siempre con datos inventados.
- El esqueleto abre el mes en la pestaña «Todo»; para el comportamiento real del celular usa `wrap-repo.html?tabs=on`.
- Al registrar, el ayudante `man(p, 'auto' | 'wizard')` de varias pruebas elige el modo (sin parámetro entra al formulario completo).
- Al simular un script del CDN, responde con `access-control-allow-origin: *` o el navegador lo rechaza.

## Qué cubre cada prueba

**Base y datos**
- `t61` recorrido completo, web y celular · `t73` acceso, contraseña, borrar cuenta y alta · `t74` sugerencias de metas · `t82` idioma ES/EN · `t83` quitar cuentas de ahorro · `t84` abrir en el mes actual
- `t85` equipo compartido · `t86` integridad de librerías · `t87` datos dañados, montos, almacenamiento lleno y sincronización · `t88` accesibilidad e inglés · `t92` métricas anónimas

**Registro**
- `t89` atajos de un toque · `t90` Manual/Automático y asistente · `t91` ingresos a una cuenta · `t93` botón de moneda · `t94` saldo insuficiente · `t97` modo preferido del «+» · `t98` grupo al registrar
- `t99` Automático: números y varios gastos · `t100` micrófono · `t108` dictado con cuenta y moneda · `t112` frases habladas · `t123` compartir a la app · `t124` importar
- `t128` registro en una pantalla · `t129` todos los movimientos en una pantalla · `t133` registro y atajos en escritorio

**Mes, resumen y pantallas**
- `t95` Por pagar · `t96` tres grupos de gasto en el mes · `t101` historial por cuenta · `t102` alta guiada · `t103` antojos · `t104` pestañas en celular
- `t105` acceso y Resumen en bento · `t106` mes en escritorio · `t107` Ajustes y alta · `t109` gasto del año por grupo · `t111` tarjeta de ingresos
- `t113` avisos · `t114` Tu semana · `t121` cierre del mes · `t127` solo tres grupos, sin categorías · `t134` sombreado al pasar el cursor
- `t144` buscador · `t145` correcciones de diseño · `t146` Resumen sin datos · `t147` Resumen con pocos datos · `t148` listas por fecha · `t149` «Te queda» con lo que hay en cuentas · `t150` Editar sin saldos y Cuadrar · `t151` Personalizar (clic, arrastre, teclado, orden) y flecha para subir · `t152` los apuntes pasan al mes nuevo · `t153` ajustes al cuadrar · `t154` el aviso no tapa una ventana nueva · `t155` inversiones como cuentas (valor acumulado, actualizar valor, retirar, renombrar) · `t156` CSP sin `unsafe-inline` en scripts (huellas, recorrido sin violaciones, script inyectado no corre) · `t157` acceso y alta con la piel Cuadre (y campos de correo y contraseña en los tres estilos)
- `t158` acciones por cuenta en Ahorros e Inversiones (aportar, quitar con deshacer, depositar, retirar, ajustar)
- `t159` un solo fondo de emergencia (la meta «Fondo de emergencia» manda; avance de metas con tope en lo ahorrado)
- `t160` sello «Cuadra» (se gana cuadrando todas las cuentas; deshacer, saldo a mano y primera vez lo quitan; inglés; contraste)
- `t161` periodos de la tarjeta (cerrado y en curso con sus compras; el total cuadra con lo que toca pagar; pagos; día del corte; concepto como texto; inglés)
- `t162` ahorros e inversiones en fichas (saldo, lo movido en el mes, parte del total; movimientos plegados que siguen abiertos; cambiar nombre; inglés)
- `t163` ayuda para quien empieza (botones «?» con explicación y ejemplo; recorrido guiado de 5 paradas desde la bienvenida y Ajustes; celular y escritorio; inglés)
- `t164` compras en cuotas (formulario con cuotas; deuda con la compra entera; «Por pagar» y «En curso» solo con la cuota del periodo; bloque «Compras en cuotas»; celular; inglés)
- `t165` aviso «¡Pago listo!» con check al pagar una tarjeta por completo (celular, inglés)
- `t167` casilla «Pago al mes siguiente del corte» (corte 20 y pago 21: del mismo mes o del siguiente; se guarda; inglés)
- `t168` cuenta de ahorro en dólares (el monto grande va en su moneda principal aunque tenga soles; depositar o ajustar arranca en esa moneda y se puede cambiar)
- `t169` tarjeta con dos monedas (Por pagar por moneda, botón de pago en dólares, «a favor», saldo anterior en dólares, datos manipulados)
- `t170` unión por id al guardar con otro dispositivo: cada uno anotó algo distinto, ediciones de filas distintas, borrar una y anotar otra (se unen solos, con saldo y copia previa); misma fila editada distinto, borrada vs editada y equipo sin base (siguen en «Resolver»)
- `t171` «La tira» (ADR-050): orden en celular, total final inmediato, línea y sello al anotar, nada con «reducir movimiento» ni en Escalón
- `t172` registro rápido plegado (ADR-051: lo ya elegido en una fila; lo que falta se ve siempre)
- `t166` fichas-resumen de Ingresos, Gastos fijos y cotidianos (total, comparación con el mes pasado, reparto por grupo, plegada, inglés)

**Cuentas, tarjetas, ahorro y reportes**
- `t110` reportes ES/EN · `t115` cuentas de liquidez · `t116` corte y pago · `t117` saldo anterior · `t125` más de 3 tarjetas
- `t135` movimientos y cambio de mes con sesión · `t136` saldos al mes nuevo · `t137` deuda al mes nuevo · `t138` quitar una cuenta · `t139` ahorro en otra moneda

**Sincronización, seguridad y entorno**
- `t118` seguridad del navegador · `t119` dos pestañas · `t120` verificación en dos pasos · `t122` recordatorios · `t126` versión Cloudflare · `t130` ids y campos en la nube
- `t131` producción y pruebas · `t132` datos manipulados · `t140` dos dispositivos · `t141` conflictos · `t142` sin internet y primer uso · `t143` gráficos sin frenar la app

## Pruebas en paralelo (`paralelo.js`)
- Cada `t*.js` y cada escáner abre su propio navegador, así que corren a la vez (por defecto la mitad de tus núcleos, entre 2 y 8; cámbialo con `PRUEBAS_HILOS=4`). **Una prueba nueva `tNNN.js` se incluye sola.**
- Levanta el servidor si no está corriendo, genera `wrap-repo.html` una vez y muestra una línea por trabajo con su tiempo. Las más lentas arrancan primero (los tiempos se guardan en `.tiempos-pruebas.json`, que no se sube).
- Lo que falla se vuelve a correr **a solas, una vez**: si pasa, se avisa como «intermitente»; si falla otra vez, es un fallo real.
- **El sello solo se guarda si la app no cambió mientras corrían las pruebas.** No la edites mientras corre.
- Todo en serie (más lento, por si se sospecha de la carga): `npm run verificar:serie`, `test:serie`, `scan:serie`. Esa lista de `package.json` sí se mantiene a mano.
- GitHub repite lint, regla de oro, `npm audit`, pruebas, escáneres y el simulacro de respaldo en cada subida (`.github/workflows/revision.yml`).
