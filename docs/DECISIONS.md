# Registro de decisiones (ADR)

> **Nota (nov. 2026).** Las primeras decisiones son de cuando el proyecto era una plantilla personal sobre Google Sheets; siguen aquí como historia. La web pública de **MiS²oles** usa Supabase (ver [ARQUITECTURA](ARQUITECTURA.md)).

Decisiones de arquitectura y producto de este proyecto, con su contexto, las
alternativas que descarté y las consecuencias. Formato ADR (Architecture Decision
Record), pensado para dejar claro el *por qué* detrás de cada elección.

---

## ADR-001 · La hoja de cálculo es la base de datos

**Contexto.** Necesitaba persistir los datos y poder usarlos desde el navegador y
el celular, sin pagar infraestructura ni ceder el control de la información.

**Decisión.** Usar la propia Google Sheet del usuario como base de datos (pestañas
`Registro` y `Config`), en lugar de montar un backend con su propia base de datos.

**Alternativas consideradas.**
- Backend propio (Supabase/Postgres): más potente, pero costo, mantenimiento y una
  dependencia externa para un uso de una sola persona.
- Solo almacenamiento local del navegador: simple, pero sin respaldo ni acceso
  entre dispositivos.

**Consecuencias.** Cero costo, el usuario es dueño de sus datos y puede abrirlos sin
la app. A cambio: no es multiusuario y tiene techo de escala (irrelevante para
finanzas personales). La hoja queda como fuente de verdad y respaldo a la vez.

---

## ADR-002 · Las tarjetas de crédito se modelan como crédito, no como gasto

**Contexto.** Registrar una compra con tarjeta como "gasto del mes" distorsiona el
mes: el dinero no sale hasta que se paga la tarjeta.

**Decisión.** Una compra con tarjeta sube la deuda y baja el crédito disponible,
pero **no cuenta como gasto**. El gasto se registra **cuando se paga la tarjeta**.

**Alternativas consideradas.**
- Tratar la tarjeta como una cuenta más y descontar al comprar: simple, pero miente
  sobre el gasto real del mes.

**Consecuencias.** Los números del mes reflejan el dinero que de verdad salió. A
cambio, se pierde la categoría de cada compra individual con tarjeta. Decidí que la
fidelidad del mes vale más que esa granularidad.

---

## ADR-003 · Una sola página, sin framework

**Contexto.** El proyecto lo desarrollo iterando rápido, y quería que fuera fácil de
servir en cualquier lado y de mantener a futuro.

**Decisión.** Un único archivo HTML con CSS y JavaScript "a mano" (vanilla), con
Chart.js como única dependencia para los gráficos.

**Alternativas consideradas.**
- React u otro framework: mejor para apps grandes, pero agrega build, dependencias y
  peso para algo que no lo necesita.

**Consecuencias.** Portable, sin paso de compilación, fácil de incrustar como
artifact o servir desde Apps Script. A cambio: menos ecosistema de componentes.

---

## ADR-004 · Un solo código, dos formas de abrirlo

**Contexto.** Quería iterar rápido asistido por IA, pero entregar un producto que
viviera sin esa dependencia y sin pedir login de terceros.

**Decisión.** La misma página detecta su entorno y usa la capa de datos adecuada:
el conector dentro de la herramienta de IA, o `google.script.run` cuando corre como
app web de Google (Apps Script). Una sola base de código, dos backends.

**Consecuencias.** Velocidad de iteración + independencia del producto final. A
cambio, una capa de abstracción extra en la sincronización (`backend.read/write`).

---

## ADR-005 · Descontar del origen, con corrección reversible

**Contexto.** Una herramienta de dinero solo sirve si los saldos cuadran. Un error
al registrar no debe dejar la cuenta mal para siempre.

**Decisión.** Cada gasto guarda de qué cuenta salió y cuánto se descontó. Borrar o
editar un movimiento **devuelve el monto exacto** a esa cuenta, aunque sea días
después.

**Consecuencias.** Integridad de datos y confianza: el usuario puede corregirse sin
miedo. A cambio, más lógica de reconciliación y un campo extra por movimiento.

---

## ADR-006 · Registro en dos modos: Manual por pasos o Automático (nov. 2026)

**Contexto.** En la beta, el formulario de registro abrumaba: muchos botones y grupos de opciones a la vez. A la vez, la gente que registra con prisa necesita una vía rápida (y a futuro, por voz).

**Decisión.** Al tocar «+» (y en cada «+ Agregar…») aparece primero una ventana con dos opciones: **Automático** (una frase como «almuerzo 25 yape», con una tarjeta de confirmación antes de guardar) y **Manual** (un asistente por pasos: una ventana por decisión — movimiento → tipo → tarjeta/cuenta → de dónde sale → monto y concepto). Los botones «+ Agregar …» ya conocen el tipo y se lo saltan. Editar y las acciones de ahorro/tarjeta mantienen el formulario completo.

**Alternativas consideradas.** Un solo formulario con más secciones plegadas (menos pasos, pero seguía abrumando); registrar solo por texto (más rápido, pero menos guiado para quien empieza).

**Consecuencias.** Más toques en Manual (4 o 5), a cambio de claridad; lo rápido queda en Automático y en los atajos. Si Automático no sabe la cuenta, no guarda a ciegas: pasa al formulario completo y la pide.

---

## ADR-007 · «Hormiga» pasa a llamarse «Cotidiano» (nov. 2026)

**Decisión.** La sección `hor` se muestra como **Cotidiano** (gastos del día a día) junto a **Fijo**; en el formulario, «Fijo» va primero. El código y los datos siguen usando `hor`, así que no hay migración. En la landing se conserva «gasto hormiga» solo en la calculadora, porque es el término que la gente conoce y busca.

**Consecuencias.** Textos, gráficos, alertas e inglés cambian; las capturas de la landing se regeneran. La clase (fijo/cotidiano) se elige sola según el historial del concepto, y se puede cambiar a mano.

---

## ADR-008 · Los atajos de un toque salen solo de lo que la persona configura (nov. 2026)

**Contexto.** Una primera versión sugería atajos desde el historial (los conceptos más usados); llenaba la pantalla de botones que nadie había pedido.

**Decisión.** Un atajo aparece únicamente si es un gasto **recurrente** que la persona configuró en Ajustes o creó marcando «Repetir cada mes» en «Más detalles». Un toque lo registra (con «Deshacer»). Sin recurrentes no hay atajos.

**Consecuencias.** El formulario sale limpio por defecto. No se añadió ningún campo nuevo a los datos: se reutiliza la lista de recurrentes (`cfg.rec`).

---

## ADR-009 · Los ingresos se suman a la cuenta donde se reciben (nov. 2026)

**Contexto.** Los gastos descontaban de la cuenta de origen, pero un ingreso solo se anotaba: los saldos de Yape, Plin o efectivo no cambiaban, y la app no preguntaba dónde se depositaba. Un tester lo notó.

**Decisión.** Al registrar un ingreso se pregunta en qué cuenta se deposita (con la opción «No sumar a ninguna cuenta», que conserva el comportamiento anterior). El monto se suma al saldo y se guarda en la fila con signo negativo en `_d`, de modo que editar, borrar o deshacer lo revierten con la misma lógica que los gastos. Automático entiende «sueldo 500 yape».

**Consecuencias.** Los saldos reflejan los ingresos. Los ingresos ya registrados no cambian (no tenían cuenta).

---

## ADR-010 · Métricas anónimas y reporte de errores, apagados hasta aprobar la tabla (nov. 2026)

**Contexto.** En la beta se decide a ciegas: no se sabe qué modo de registro usan, en qué paso se traba la gente ni qué errores ocurren en los teléfonos de los testers.

**Decisión.** La app puede enviar eventos anónimos (modo, paso, tipo de movimiento, errores de JavaScript) a una tabla `eventos` de Supabase, con un id aleatorio del dispositivo. No viajan montos, conceptos, cuentas, correos ni el id del usuario. La tabla solo permite insertar con la clave pública (con un freno contra el spam) y solo el dueño la lee. El código se publicó **apagado** y se encendió (`TRACK_DEFAULT=true`, 16 nov. 2026) solo después de que el dueño aprobó aplicar el SQL y de actualizar la política de privacidad. Para usuarios desconocidos se reevaluará pasarlo a «solo si aceptan». Cada persona puede apagarlo en Ajustes.

**Alternativas consideradas.** Un servicio externo de analítica (PostHog, Sentry): más completo, pero manda datos a un tercero y añade una dependencia; se reevalúa cuando haya usuarios de pago.

**Consecuencias.** Se podrá medir días activos, modos usados y abandono por paso; a cambio, una tabla más que mantener (retención sugerida de 90 días).

---

## ADR-011 · La moneda rota entre soles y las monedas que la persona activa (nov. 2026)

**Contexto.** El botón de moneda junto al monto recorría siempre tres opciones (S/, $, €). Se probó preguntar la moneda en el primer paso del asistente y luego limitar el botón a una sola «segunda moneda»; el dueño pidió mantener la opción de siempre junto al monto y que **rote por todas las monedas** del usuario.

**Decisión.** El botón de moneda (una píldora a la derecha del recuadro del monto, que resalta junto con su símbolo) rota entre soles y las monedas marcadas en Ajustes → «Monedas al registrar» (dólares y euros, ambas activas por defecto). Quien no usa una de ellas la desmarca y deja de aparecer; sin ninguna, el botón se oculta. El primer paso del asistente no pregunta la moneda. No cambia cómo se guardan ni se convierten los montos.

**Consecuencias.** Un campo nuevo en la configuración (`monedas`, lista), validado al cargar; la clave `monedaAlt` de una versión intermedia se descarta. El comportamiento por defecto es el de siempre.

---

## ADR-012 · El nombre pasa a MiS²oles (nov. 2026)

**Contexto.** El dueño quiso un nombre con juego tipográfico y un guiño a «soles al cuadrado», manteniendo el logo «S/».

**Decisión.** El nombre visible es **MiS²oles**. Los nombres grandes llevan el «2» elevado sobre la S, junto a las letras (sin separarlas); el texto corrido usa el carácter «²». Para lectores de pantalla, voz y buscadores se mantiene «MiSoles» (`aria-label`, `alternateName` en la landing).

**Alternativas consideradas.** Dejar «MisSoles» (gramaticalmente correcto: «mis soles») y cambiar solo el logo a «S²»; se descartó porque el dueño prefería conservar el logo.

**Consecuencias.** Unas 85 menciones cambiadas (app, landing, legal, reportes, documentos); hay que verificar misoles.pe e Indecopi antes de reservar el dominio o registrar la marca, y cambiar el nombre en los correos de Supabase.

---

## ADR-013 · Saldo insuficiente: avisar, ofrecer otra cuenta y pedir confirmación (nov. 2026)

**Contexto.** Un gasto que superaba el saldo de su cuenta se guardaba y la cuenta quedaba en negativo sin avisar. Existía un aviso, pero estaba en el grupo de cuentas del formulario clásico y se perdió al pasar al asistente por pasos y al modo Automático.

**Decisión.** Un solo aviso (`#sshort`) bajo el monto, visible en todos los modos, con el saldo, lo que falta y otras cuentas a las que sí les alcanza (un toque para cambiar). Por defecto no se impide: el botón pasa a «Guardar igual», porque los saldos los lleva la persona y pueden estar desactualizados. Quien prefiere cero negativos lo activa en Ajustes (`cfg.bloquearNeg`) y el guardado se bloquea. Un atajo de un toque no se guarda sin avisar.

**Alternativas consideradas.** Bloquear siempre (frustra a quien no ha actualizado sus saldos); una ventana de confirmación aparte (un paso más sin aportar información que el aviso en línea no dé).

**Consecuencias.** Cubre gastos, pagos de tarjeta, depósitos y movimientos de ahorro; no cubre la edición en línea de montos ni «Cargar recurrentes» (pendiente).

**Ampliación (17 nov. 2026):** si la cuenta tiene saldo parcial, el aviso ofrece dividir el pago: dos filas normales (lo que alcanza + el resto en otra cuenta). Se descartó un campo «pago dividido» en los datos por no tocar la estructura.

## ADR-014 · Tres grupos de categorías: Necesidades, Deseos y Ahorro e inversión (nov. 2026)

> **Reemplazada (27 nov. 2026)** por ADR-021: ya no hay categorías.

**Decisión:** la persona clasifica sus categorías de gasto en uno de tres grupos (Ajustes → Categorías de gastos) y el mes muestra «¿Dónde gastas más?»: el total y el porcentaje por grupo, y dentro de cada uno sus categorías de mayor a menor. La regla 50/30/20 usa la misma clasificación.

**Cómo:** `cfg.catGrupo` = {nombre en minúscula: need|want|ai|-} (`saneCfg` descarta lo inválido). Sin clasificar, el gasto sigue su sección (fijos → necesidades, cotidianos → deseos) y los nombres «Necesidad…»/«Deseo…» de siempre: así los números de quien no clasifica no cambian. El grupo «Ahorro e inversión» recibe automáticamente lo ahorrado e invertido del mes y también los gastos de categorías que la persona ponga ahí. Sin campos nuevos en los movimientos ni en Supabase (la clasificación va en la configuración, que ya se sincroniza).

**Descartado:** clasificar cada movimiento por separado (más trabajo para la persona) y pre-clasificar categorías por nombre (cambiaría números sin avisar).

**Corrección (17 nov. 2026):** la clasificación no debía quedarse solo en Ajustes: se pregunta al registrar el gasto, como los demás pasos (grupo → categoría dentro del grupo). Elegir una categoría sin clasificar la deja en ese grupo. Ajustes sigue sirviendo para revisar o mover categorías.

## ADR-015 · Automático entiende palabras, «ayer» y varios gastos (nov. 2026)

**Decisión:** la frase del modo Automático acepta números en palabras, «lucas/soles», «dos mil», dólares y euros, «ayer/anteayer» y varios gastos separados por coma, «+» o «y». Con varios, la tarjeta de confirmación los lista con su total y avisa si una cuenta no alcanza para todos; un solo Deshacer los revierte.

**Detalle que importa:** en Perú «luca» es un sol ("diez lucas" = S/ 10), no mil como en Argentina o Chile. Se confirmó con fuentes (SpanishDict, Enigma Perú). Por eso «lucas» se ignora como multiplicador.

**Límites a propósito:** varios gastos solo si todos son fijos/cotidianos (un ingreso o un ahorro en la misma frase no se mezcla); si no hay un separador claro entre dos montos, se toma solo el primero, como antes; no se pregunta grupo ni categoría en Automático.

## ADR-016 · Dictado por voz con el reconocimiento del navegador (nov. 2026)

**Decisión:** botón de micrófono en el registro Automático usando la Web Speech API del navegador. No se pasa el audio por servidores propios ni de terceros contratados por nosotros: lo procesa el servicio de voz del navegador (en Chrome lo envía a Google; en Safari lo maneja Apple). MiS²oles solo recibe el texto.

**Por qué:** cero costo y cero infraestructura (coherente con la beta sin gastar), y el texto dictado pasa por el mismo analizador que el escrito (números en palabras, «lucas», «ayer», varios gastos).

**Privacidad:** aviso la primera vez, el micrófono solo se activa al tocar, la frase se revisa antes de guardar, y la política (ES y EN) lo declara con una fila nueva en la tabla de encargados. Fecha de la política: 17 nov. 2026.

**Límites:** Firefox no la trae (el botón se oculta); depende de internet en Chrome; la precisión la decide el servicio del navegador. Se descartó Whisper/otro servicio propio por costo y por tener que alojar audio.

## ADR-017 · Pestañas en la pantalla del mes en celular (nov. 2026)

**Problema:** en el celular, el mes era una sola columna de ~7,500 px (unas 9 pantallas) con todas las tarjetas al mismo nivel; el panel de cuentas y el presupuesto empujaban lo demás fuera de la vista y los atajos «Ir a…» solo saltaban por la página.

**Decisión:** seis pestañas (Resumen, Movimientos, Tarjetas, Ahorro, Análisis, Todo), con el hero compacto fuera de Resumen. Se eligió esto antes que acordeones (la gente tendría que abrir cada tarjeta) y antes que partir en pantallas distintas (cambiaría las rutas por hash y las pruebas).

**Cuidados:** es presentación pura (mismos datos y mismas tarjetas, ocultas con CSS), «Todo» conserva la vista anterior para quien la prefiera, escritorio no cambia, y la barra es navegación con `aria-current`, botones de 44 px y desplazamiento horizontal.

## ADR-018 · Landing con bento, pantalla partida, masonry, entrada a pantalla completa y columnas editoriales (nov. 2026)

**Pedido del dueño:** llevar estos cinco patrones de layout a la landing y a la app.

**Reparto en la landing:** entrada a pantalla completa (lo más característico: papel cuadriculado y la boleta), bento para las funciones (eran cuatro filas largas de teléfono + texto, la mitad de la página), pantalla partida donde hay dos mitades que se responden (calculadora → boleta; invitación → formulario), columnas editoriales asimétricas donde hay texto que debe respirar (datos, precios, preguntas) y masonry solo para la galería de capturas.

**Por qué no masonry en la app:** el orden de lectura de columnas CSS salta y rompe el arrastre y el cambio de tamaño de «Personalizar»; en la app se prefiere bento (cuadrícula de 12 con celdas de tamaño variable y `grid-auto-flow:dense`), que conserva ambos.

**Cuidados:** esquinas de 3 px y sombras duras (como Cuadre) en vez de tarjetas redondas iguales; nada de una sola palabra resaltada en el titular; sin etiquetas en mayúsculas encima de cada sección; la numeración solo en los tutoriales (que sí son una secuencia). La página mide ~8,900 px en escritorio y ~12,000 en celular (antes ~8,800 y ~12,400).

**Fase 2 (18 nov. 2026):** el acceso pasa a pantalla partida en escritorio y el Resumen a bento con la cuadrícula de 12 columnas que ya tiene «Personalizar» (anchos 7/5, 8/4, 4/4/4, 7/5), sin masonry y sin tocar el modelo de datos. Quedan para después el hero del mes a pantalla completa y el bento del mes.

**Fase 3 (18 nov. 2026):** la pantalla del mes en escritorio recibe el encabezado a pantalla completa (papel cuadriculado oscuro de borde a borde, el saldo disponible en tamaño editorial) y su bento sobre la misma cuadrícula de 12 columnas. Con eso los cinco patrones están en la landing y en la app (el masonry solo en la galería de la landing, por lo explicado arriba).

**Fase 4 (18 nov. 2026):** Ajustes pasa de una tarjeta de ~2,600 px a tarjetas por tema en bento (con título propio y sin tocar el sistema de «Personalizar»), y el alta inicial usa el mismo panel partido que el acceso, con el recorrido de pasos a la vista. Se descartó reutilizar `.bcard` en Ajustes porque comparte el grupo de diseño `resumen` con el Resumen y mezclaría el orden que la persona guardó.

> **Cambio posterior (26 nov. 2026):** Ajustes dejó el bento. Desde 1101 px va en una columna con índice lateral, cada tarjeta a su alto, para no dejar huecos.

## ADR-019 · Dictado con estructura: concepto, precio, moneda y cuenta (nov. 2026)

**Pedido del dueño:** al dictar, la frase debe llevar concepto, precio, tipo de moneda (puede gastar en dólares o euros) y la cuenta de donde se descontará.

**Decisión:** el analizador reconoce cualquier cuenta por su nombre y la moneda dicha por cada gasto, y la tarjeta de confirmación muestra los cuatro datos con fichas para corregir moneda y cuenta con un toque. Si falta la cuenta, se pide ahí mismo en vez de pasar al formulario manual: así quien dicta no pierde la frase ni cambia de modo.

**Por qué fichas y no solo reconocer:** el reconocimiento de voz se equivoca con nombres propios y con «dólares/soles»; una ficha corrige en un toque y la persona siempre ve qué se va a guardar.

**Límites:** la moneda hablada no se infiere por la cuenta; con varios gastos las fichas solo fijan la cuenta de los que no la dicen; aho/inv siguen con su flujo.

## ADR-020 · Registro en una pantalla (22 y 23 nov. 2026)

**Decisión:** el «+» abre una sola pantalla con monto y concepto primero; tipo, grupo y cuenta se proponen por el historial y se corrigen con un toque. Sirve para todos los movimientos. Manual y Automático siguen disponibles.

**Cuidados:** no se pisa lo que la persona cambió y nada se guarda sin una cuenta visible.

## ADR-021 · Solo tres grupos de gasto, sin categorías (27 nov. 2026)

**Pedido del dueño.** Reemplaza a ADR-014.

**Decisión:** quedan Necesidades, Deseos y Ahorro e inversión. La persona escribe conceptos y cada gasto lleva su grupo.

**Cuidados:** los movimientos antiguos no se reescriben: conservan su palabra y se traducen al grupo al leerlos, así los totales no cambian.

## ADR-022 · Partir el código en `src/` sin cambiar lo publicado (25 nov. 2026)

**Decisión:** el código vive en piezas de `src/` que `dev/armar.js` une por orden de nombre, sin transformar nada. `index.html` queda byte por byte igual.

**Por qué:** se gana orden al editar sin que quienes prueban la app noten nada.

**Pospuesto hasta después de la beta:** cargar varios archivos en producción, compilar o minificar.

## ADR-023 · Dos entornos: producción y pruebas (25 nov. 2026)

**Decisión:** solo la web oficial usa la base real; cualquier otra copia usa un proyecto de pruebas sin datos reales y lo avisa en pantalla. Los cambios de base de datos se aplican primero en pruebas.

## ADR-024 · Respaldo externo cifrado (23 a 25 nov. 2026)

**Por qué:** el plan gratuito de Supabase no trae copias.

**Decisión:** copia diaria cifrada de lo que las personas guardan, en un repositorio privado, 30 días, leída con un usuario de solo lectura. Un simulacro de restauración con datos inventados corre en cada subida. Detalle en [respaldo/LEEME.md](../respaldo/LEEME.md).

## ADR-025 · Saldos, deudas y moneda extranjera (28 nov. 2026)

**Decisiones del dueño:** los saldos y la deuda de tarjetas pasan solos al mes nuevo y siguen al anterior si se corrige algo, sin pisar lo escrito a mano; «Traer del mes anterior» ya no copia los gastos fijos (quedaban marcados como pagados); el ahorro en otra moneda se valora al cambio del mes que se mira.

**Por qué lo último:** convirtiendo cada movimiento con el cambio de su mes, retirar todo podía dejar un saldo negativo.

## ADR-026 · Dos dispositivos: elegir, no juntar (28 nov. 2026)

**Decisión:** la escritura en la nube es condicional (nadie pisa a nadie). Si hay conflicto, la persona ve las diferencias, elige un lado y lo descartado queda guardado en su equipo.

**Descartado:** juntar movimientos automáticamente, porque obligaría a recalcular los saldos de las cuentas.

## ADR-027 · El Resumen muestra solo lo que ya dice algo (29 nov. 2026)

**Decisión:** sin datos, el Resumen muestra los primeros pasos; con uno o dos meses, se omiten los gráficos que aún no dicen nada y una tarjeta explica qué los hará aparecer. Con tres meses o más no cambia.

## ADR-028 · Listas del mes de lo más reciente a lo más antiguo (30 nov. 2026)

**Pedido del dueño:** al cambiar la fecha de un movimiento, debía quedar donde le corresponde.

**Decisión:** las listas se ordenan por día solo en pantalla. El orden guardado no se toca, porque la posición identifica cada fila. El historial por cuenta sigue de antiguo a reciente, porque muestra el saldo corrido.

## ADR-029 · «Te queda» cuenta lo que ya tienes en tus cuentas (1 dic. 2026)

**Pedido del dueño:** «Te queda según tu presupuesto» solo miraba los ingresos y gastos del mes y salía en negativo aunque hubiera miles en cuentas.

**Decisión:** el número pasa a ser lo que traías al empezar el mes, más ingresos, menos gastos, ahorro e inversión. Se calcula desde lo que tienes hoy en cuentas más lo que no pasó por ninguna cuenta, así que con todo ligado a cuentas coincide con «Tienes disponible».

**Descartado:** «lo que tienes menos lo que falta pagar» (tarjetas y gastos fijos por pagar); queda como posible mejora.

**Límites:** los reportes y el 50/30/20 siguen con el flujo del mes (ingresos − gastos − ahorro − inversión); lo que se registró con «No descontar» o sin cuenta sí resta o suma aquí.

## ADR-030 · Los saldos se cambian solo con «Cuadrar» (1 dic. 2026)

**Pedido del dueño:** «Editar» en «Dónde está tu dinero» dejaba escribir cualquier saldo sin decir cuánto cambió, y se solapaba con «Cuadrar cuentas».

**Decisión:** «Editar» queda para administrar cuentas (nombre, agregar, quitar, recuperar) y el saldo se ve de solo lectura. «Cuadrar» pasa a un botón del propio panel y es el único camino para cambiar un saldo: muestra la diferencia antes de aplicar y rechaza un monto que no entiende.

**Descartado:** quitar «Editar» por completo (es el único lugar donde se quita y se recupera una cuenta) y dejar «Cuadrar cuentas» escondido en el cierre de mes.

**Pendiente:** que la diferencia quede como un movimiento «Ajuste» (ver la guía del proyecto, punto 14).

## ADR-031 · Personalizar: arreglar lo roto antes de rediseñar (1 dic. 2026)

**Pedido del dueño:** Personalizar era «muy malo»: mover las tarjetas, la pantalla que subía en cada clic y una flecha para volver arriba.

**Hallazgo:** el arrastre y el cambio de tamaño no funcionaban desde el 16 nov. (dos funciones con el mismo nombre en el mismo ámbito), y cada clic dentro del mes subía la pantalla por un escuchador demasiado amplio. Se corrigió la causa y se agregó una regla de lint contra nombres repetidos.

**Decisión:** en Personalizar el contenido de las tarjetas no responde; mover con fantasma, hueco, animación y desplazamiento continuo; alternativas sin arrastre (teclado y botones en ⚙); el orden guardado se fusiona. La flecha para subir aparece al bajar.

**Descartado:** más botones en la barra de cada tarjeta (no caben en las de 1/4 de ancho) y bloquear el desplazamiento al redibujar (el salto no venía de ahí).

**Corrección (1 dic. 2026, tarde):** el dueño probó en computadora y dijo que la tarjeta no quedaba donde la soltaba, que no se veía adónde caería y que faltaba ver todo junto. Se cambió el arrastre: ya no reordena en vivo; muestra un cuadro punteado con el lugar exacto de destino y mueve una sola vez al soltar (Escape cancela). Se agregó una **vista compacta** (cada tarjeta se reduce a su título con su ancho) que en escritorio viene encendida. «Mover varias a la vez» no se hizo; queda por decidir si hace falta.

## ADR-032 · Las diferencias al cuadrar quedan anotadas (2 dic. 2026)

**Pedido del dueño:** al cuadrar, la diferencia con el banco desaparecía sin rastro.

**Decisión:** cada cuenta que cambia al cuadrar deja un ajuste con la diferencia, el día y una nota opcional. No es un movimiento: no cuenta como ingreso ni gasto, para no alterar el presupuesto ni los reportes. Se ve en el historial de la cuenta (no en las listas del mes) y se puede deshacer.

**Descartado:** registrarlo como ingreso o gasto («Otros»), porque mezclaría errores de anotación con gastos reales.

## ADR-033 · «Te queda libre»: lo que tienes menos lo que falta pagar (3 dic. 2026) — revertida, ver ADR-034

**Problema:** el dueño vio «Te queda» en S/ 4,246.92 con S/ 1,224.42 en sus cuentas. La fórmula del 1 dic. sumaba los movimientos sin cuenta, y un ingreso sin cuenta casi siempre ya está en los saldos cuadrados: se contaba dos veces. Quitar solo los ingresos tampoco servía: con los datos de ejemplo salía S/ −1,407, porque los gastos sin cuenta también ya están en los saldos. Además, «No descontar» se guarda igual que una fila antigua sin cuenta, así que la app no puede saber cuál ya está reflejada.

**Decisión (del dueño, opción C):** «Te queda libre» = lo que tienes hoy en tus cuentas − lo que aún falta pagar ese mes (los recurrentes de «Por pagar» sin registrar y la deuda de tarjetas; en el mes actual, solo lo del periodo si hay día de corte). Ya no mira los movimientos sin cuenta. La barra del encabezado reparte lo disponible en «Por pagar», «Tarjetas» y «Te queda»; si no alcanza dice «Te faltan». En meses pasados no se muestra (no queda nada por pagar).

**Descartado:** igualarla a «Tienes disponible» (sería redundante) y volver a la fórmula del 1 dic. con un aviso para ligar ingresos.

## ADR-034 · Se vuelve a «Te queda según tu presupuesto» (4 dic. 2026)

**Qué pasó:** «Te queda libre» (ADR-033) restaba la deuda de las tarjetas y en el mes del dueño toda la barra salió morada («Te faltan S/ 2,825»). El dueño no quiso que la deuda de tarjetas se refleje en todo el encabezado.

**Decisión del dueño:** volver a la fórmula del 1 dic. (lo que tienes + ingresos − gastos, ahorro e inversión que no nombran una cuenta), con su barra por fijos, cotidiano, ahorro e inversión. La deuda de tarjetas queda como **un recordatorio** en «Para tener en cuenta», y el detalle se mira en la sección de tarjetas. Lo registrado sin cuenta lo corrige cada persona (decisión del 2 dic.).

## ADR-035 · Las inversiones son cuentas con valor acumulado (4 dic. 2026)

**Contexto:** en diciembre el dueño veía sus cuentas de ahorro con su saldo, pero la tarjeta Inversiones salía vacía: cada inversión era solo un movimiento del mes, sin saldo que pasara de un mes a otro, ni forma de anotar ganancias, pérdidas o retiros.

**Decisión:** cada nombre de inversión es una cuenta con valor acumulado, visible en cualquier mes, con «Actualizar valor» (ganancia o pérdida, que no cambia lo que te queda) y «Retirar» (a una cuenta o sin cuenta, como en Ahorros). Se guarda **dentro de `m.inv`** con la marca `t:'aj'`/`t:'ret'` en vez de una sección nueva: `saneMonth` y la nube ya conservan esas filas, así un celular con la versión anterior no las borra al guardar (solo las vería como aportes hasta actualizarse). La identidad es el nombre, como en Ahorros; para no partir una inversión en dos, al aportar se ofrecen los nombres existentes y se puede renombrar (junta los meses).

**Lo que no cambia:** los aportes no descuentan de ninguna cuenta; «Te queda», el 50/30/20 y los reportes cuentan aportes menos retiros, nunca los cambios de valor. Sin tasas ni «quitar cuenta» por ahora.

## ADR-036 · Scripts sin 'unsafe-inline': huellas en la CSP (4 dic. 2026)

**Contexto:** la CSP de las tres páginas permitía `unsafe-inline` en `script-src` porque la app no se compila: si alguien lograba meter HTML (un respaldo manipulado, un dato sin escapar), un `<script>` o un `onerror` inyectado se habría ejecutado. Estaba pospuesto para después de la beta; el dueño pidió tratarlo ahora.

**Decisión:** quitar `unsafe-inline` de `script-src` sin compilar ni cambiar archivos que reciben los testers: cada script en línea va con su huella `sha256` en la CSP. `dev/csp.js` las calcula; `armar.js` las mantiene al día (en la pieza de la cabecera, en la landing y en la página legal) y el gancho de commit no deja subir una huella vieja, porque una huella vieja deja la página en blanco. Las pruebas corren todas con la CSP real.

**Lo que queda:** `style-src` conserva `unsafe-inline`: la app arma cientos de `style="…"` y quitarlo exige reescribir cómo se pintan colores y anchos; el riesgo de inyectar estilos es mucho menor que el de scripts. Se revisa al compilar, después de la beta.


## ADR-037 · El Resumen muestra lo que valen tus inversiones, no la suma de los meses (4 dic. 2026)

**Contexto:** la casilla «Invertido · Suma de los meses» del Resumen sumaba lo aportado menos lo retirado en el año. Desde ADR-035 las inversiones son cuentas con valor, y el dueño vio una cifra distinta a lo que tiene invertido: no contaba años anteriores ni lo ganado o perdido.

**Decisión:** la casilla se llama «Tus inversiones» y muestra su valor de hoy (en un año pasado, «al cierre», con diciembre), igual que el «Valor total» de la tarjeta Inversiones. Debajo va lo aportado en el año («Aportaste S/ X en 2026», o «Retiraste…» si sacaste más). Prueba: `dev/t158.js`.

## ADR-038 · Un solo fondo de emergencia (4 dic. 2026)

**Contexto:** el Resumen mostraba dos fondos de emergencia distintos: la tarjeta del fondo (todo lo ahorrado contra 8 meses de gastos fijos, p. ej. S/ 46,778) y la meta «Fondo de emergencia» en «Metas de ahorro» (lo asignado contra el objetivo que puso el dueño, p. ej. S/ 37,566). Además, el avance de una meta podía pasar de lo que de verdad hay ahorrado, porque los retiros sin meta no se le restan.

**Decisión:** si existe una meta llamada «Fondo de emergencia» (sin importar mayúsculas ni espacios) con objetivo, manda ella: la tarjeta del fondo y la barra del inicio usan su objetivo y lo asignado, y no se repite en «Metas de ahorro». Así se respeta la decisión de que el objetivo lo define el usuario. Ajustes avisa que los meses de gastos fijos solo cuentan si se quita esa meta. Sin esa meta, todo sigue como antes. El avance de cualquier meta se muestra con tope en el saldo ahorrado. Prueba: `dev/t159.js`.

## ADR-039 · Sello «Cuadra» al cuadrar todas las cuentas (4 dic. 2026)

**Contexto:** la idea central de la app (que tus cuentas cuadren con el banco) solo existía en la propuesta visual; no había ninguna señal de que un mes estuviera cuadrado.

**Decisión:** al usar «Cuadrar» escribiendo el saldo real de **todas** las cuentas visibles, el mes guarda `m.cq = {f:'22-nov'}` (hoy en el mes en curso; el último día si se cuadra un mes pasado) y «Dónde está tu dinero» muestra una estampa «✓ Cuadra · 22 nov». Si todo coincide, ya no se queda en «No hay diferencias»: pone el sello y cierra. Escribir solo algunas cuentas no lo da (y si cambia un saldo, lo quita); poner los saldos por primera vez tampoco; un saldo escrito a mano lo quita; «Deshacer» lo devuelve como estaba. Es un hecho con fecha: los movimientos registrados después no lo quitan. Solo cubre las cuentas de liquidez, que es lo que revisa «Cuadrar». Viaja a la nube como fila `_Cq` (como `_Aj`), sin cambios en Supabase. Diseño propio en la identidad Cuadre (no se encontró la propuesta original): sello verde de tinta en la tira de papel; en Original y Escalón usa el color del texto. Pruebas: `dev/t160.js`, `dev/t135.js` (paso 7, nube) y `dev/t132.js`.

## ADR-040 · Las metas no suman más de lo que tienes ahorrado (4 dic. 2026)

**Contexto:** el avance de cada meta es lo que le asignaste al depositar; un retiro sin meta no se le resta a ninguna. Con ADR-038 cada meta tenía tope en el saldo, pero la suma de todas podía pasarlo (p. ej. fondo S/ 5,000 + viaje S/ 800 con S/ 5,000 ahorrados).

**Decisión:** si lo asignado a todas las metas suma más que el saldo ahorrado, lo ahorrado se reparte en proporción a lo asignado a cada una (la meta del fondo de emergencia incluida), y «Metas de ahorro» lo explica en una línea. Si cabe, cada meta muestra lo suyo, sin aviso. Se eligió la proporción porque no exige preguntar de qué meta salió cada retiro viejo; si un día se pide, el siguiente paso sería elegir la meta al retirar. Prueba: `dev/t159.js`.

## ADR-041 · La tarjeta muestra sus periodos y las compras de cada uno (8 dic. 2026)

**Contexto:** con día de corte la app ya calculaba cuánto toca pagar y cuánto va al periodo siguiente, pero no decía de qué fecha a qué fecha iba cada periodo ni qué compras lo formaban.

**Decisión (del dueño):** los periodos salen solos del día de corte (del día siguiente al corte anterior hasta el corte), sin escribir fechas cada mes. En el mes actual la tarjeta muestra dos fichas (el dueño las eligió frente a pestañas o línea de tiempo): el periodo que cerró (total = lo que toca pagar) y el que está en curso (con su fecha de pago). Las compras van escondidas y se quitaron las frases repetidas; los consumos del mes quedan plegados para editarlos. Lo que hace falta para cuadrar el total y no es una compra sale en una línea: «Saldo de antes (menos tus pagos)» o «Pagos y abonos». No hay datos nuevos ni cambios en Supabase. Si un banco mueve el corte según el mes, quedaría pendiente poder escribir las fechas. Prueba: `dev/t161.js`.

## ADR-042 · Ayuda para quien no conoce de finanzas: «?» y recorrido (8 dic. 2026)

**Contexto:** la app asumía vocabulario (corte, línea de crédito, TREA, fondo de emergencia, 50/30/20) y no enseñaba dónde está cada cosa.

**Decisión (del dueño):** primero botones «?» junto a las palabras difíciles, con una explicación corta y un ejemplo; después un recorrido guiado de 5 paradas (dinero de hoy, registrar, tarjetas, ahorros, resumen). El recorrido se ofrece en la bienvenida y en Ajustes, se puede saltar y repetir.

**Alternativas no hechas todavía:** cambiar términos por palabras de todos los días y una sugerencia según el avance; se decidirán tras ver a un tester sin conocimientos usando la app solo.

**Consecuencias:** las explicaciones son texto fijo del producto (no llevan datos de la persona); toda palabra nueva se agrega a `AYUDA` y al diccionario EN. Las explicaciones no sustituyen asesoría financiera.

## ADR-043 · Compras en cuotas: deuda entera, pago por cuota (9 dic. 2026)

**Contexto:** una compra en cuotas metida como un solo consumo inflaba el «Por pagar» del periodo y no mostraba cuánto faltaba.

**Decisión (del dueño):** se anota el **total y el número de cuotas**; el «Debes» cuenta la compra entera desde el inicio, pero al «Por pagar» de cada periodo solo entra su cuota; cada compra muestra «cuota N de M» y lo que falta.

**Alternativas no hechas:** interés por cuota (se añade cuando haya un estado de cuenta real con cuotas); anotar la cuota en vez del total (se puede ofrecer después); leer «en 12 cuotas» del registro rápido por frase.

**Consecuencias:** el dato nuevo es `cuo` en la fila; borrar o editar la compra reparte de nuevo todo solo. La cuota 1 se cobra en el estado que cierra después de la compra (supuesto).

## ADR-044 · Fichas-resumen de Ingresos y Gastos, y aviso «¡Pago listo!» (9 dic. 2026)

**Contexto:** las tarjetas de crédito y las de ahorro e inversiones ya tenían una ficha que resume el mes; Ingresos y Gastos solo mostraban el total y la lista.

**Decisión (del dueño):** Ingresos, Gastos fijos y Gastos cotidianos llevan una ficha con el total, la comparación con el mes pasado, el reparto por grupo (necesidad, gusto, ahorro e inversión) y el número de movimientos. Al pagar una tarjeta por completo aparece un aviso breve «¡Pago listo!» con un check animado. **Es el único cambio de diseño pedido:** no se agrupan las listas por día, no se rediseña «Resumen del mes» ni se añade un paquete general de animaciones.

**Alternativas no hechas:** listas agrupadas por día, paquete de animaciones, nuevo «Resumen del mes» (descartadas por el dueño).

**Consecuencias:** `fichaMesInner` repinta con `refreshMonth1`; el aviso se anima una sola vez (no repite al repintar) y respeta «reducir movimiento». Los textos nuevos están en `I18N_EN`/`I18N_PAT`. Pruebas: `t165` y `t166`.

## ADR-045 · «Pago al mes siguiente del corte» por tarjeta (9 dic. 2026)

**Contexto:** la app deducía el mes del pago solo comparando días: pago mayor que corte = el mismo mes. El BCP (Amex) cierra el 20 y paga el 21 **del mes siguiente**, así que la app mostraba la cuenta vencida hace 18 días y el periodo en curso con pago un mes antes.

**Decisión (del dueño):** una casilla por tarjeta, dentro de «Saldo anterior, línea, corte y pago», «Pago al mes siguiente del corte». Sin marcar, todo funciona como antes; marcada, el pago cae siempre el mes que sigue al corte.

**Alternativas no hechas:** calendario de fechas distinto por mes (el BCP las mueve según fines de semana y feriados; se haría con el cronograma del banco); deducir el mes del banco (no hay forma fiable).

**Consecuencias:** dato nuevo `cfg.pagoSig`; los dos textos nuevos están en `I18N_EN`; prueba `t167`. Las fechas del BCP siguen siendo aproximadas, porque el banco las mueve de mes en mes.


## ADR-046 · Tarjetas con dos monedas: la deuda se lleva por moneda (11 dic. 2026)

**Contexto:** cada tarjeta guardaba una sola deuda en soles y convertía todo a ese número. Un pago en dólares bajaba la deuda en soles, así que con un pago de más en dólares «Por pagar» salía más bajo de lo que pide el banco (pasó con una tarjeta real: faltaban unos S/ 350 por pagar).

**Decisión (del dueño, «deuda real por moneda»):** el banco lleva cada moneda aparte, y la app también en lo que se paga: `cardEndingX` da el saldo por moneda (compras − pagos + saldo anterior), `cardStmt` calcula «Por pagar», «En curso» y cuotas por moneda (la de la tarjeta sale en `due/next/fut` como siempre; las otras, en `X`; los saldos a favor, en `favor`), y las fichas muestran `S/ … + $ …` con un botón de pago por moneda. Un pago en una moneda solo baja lo que se debe en ella; lo que sobra queda «a favor» y no compensa otra moneda. Un pago en una moneda en la que la tarjeta no tiene nada se convierte a la moneda de la tarjeta, como antes.

**Lo que no cambia, a propósito:** la deuda «de un número» (`cardEnding`: «Debes», línea disponible, resumen, reportes, patrimonio) sigue sumada en la moneda de la tarjeta; ahí un saldo a favor en dólares sí compensa. Sin otra moneda, el resultado es idéntico al de antes.

**Datos:** `m.copen[k]` sigue siendo un número (el saldo anterior en la moneda de la tarjeta); el de las otras monedas va aparte en `m.copenX[k][moneda]` (puede ser negativo = a favor), saneado en `saneMonth`, heredado junto a `copen` (`copiaDeuda`), exportado en `_Card` (`_x`) y editable en «Saldo anterior en dólares». Una pestaña con la versión anterior ignora `copenX` hasta recargar.

**Migración:** los saldos anteriores escritos a mano antes de esto siguen siendo un solo total en soles; los heredados se recalculan solos por moneda. Si una tarjeta tenía deuda en dólares dentro de ese total, hay que escribir una vez el «Saldo anterior en dólares» y restarla del de soles.

**Alternativas no hechas:** convertir cada pago a la moneda de la compra (el banco no lo hace); borrar la deuda de un número (la línea disponible la necesita); copiar `copenX` a `cfg.tarjetasD` (las tarjetas extra se recalculan al heredar).

**Consecuencias:** prueba `t169`; textos nuevos en `I18N_EN`/`I18N_PAT`.

## ADR-047 · Bloques <style> sin 'unsafe-inline': huellas en style-src-elem; la minificación no se hace (11 dic. 2026)

**Contexto:** ADR-036 quitó `unsafe-inline` de los scripts y dejó pendiente `style-src`, junto con «compilar y minificar», para después de la beta. El dueño pidió tratarlo ahora.

**Decisión (del dueño, «bloques <style> + minificar», con un cambio de rumbo por lo medido):** las CSP de las tres páginas llevan `style-src-elem 'self' 'sha256-…' https://fonts.googleapis.com` con la huella de cada bloque `<style>` (las calcula `dev/csp.js`, igual que las de los scripts; `armar.js` las mantiene y `revisar` falla si no corresponden) y `style-src-attr 'unsafe-inline'`: los `style="…"` siguen permitidos (89 fijos y unos 66 armados desde JavaScript). Un `<style>` inyectado ya no se aplica; la prueba es `t156`. `style-src` conserva `unsafe-inline` solo como respaldo para navegadores viejos que no entienden los dos nuevos.

**Minificar: se midió y no se hace.** Con esbuild, `index.html` baja de 711 KB a 612 KB (sin comprimir) y de **227 KB a 194 KB con gzip, que es lo que viaja por la red** (−15 %; solo quitando espacios, −11 %). A cambio: el sitio publicado deja de ser legible, las pruebas que leen el código por nombre (`t92`, `t123`…) se rompen o exigen no renombrar, los errores reportados pierden su línea, y cada cambio de huella se mueve. No compensa para 33 KB por visita con caché; se reabre si el peso pasa a importar (p. ej. con Cloudflare, que ya comprime con brotli).

**Lo que queda:** los `style="…"` inyectables (riesgo mucho menor que el de scripts: sin `<style>` no hay selectores de atributo para extraer datos). Quitarlos exige pasar ~155 estilos a clases o variables CSS; no se hace sin un motivo nuevo.

**Consecuencias:** un `<style>` nuevo o editado cambia su huella: correr `node dev/armar.js` (el gancho de commit no deja subir una vieja). Un `<style>` creado desde JavaScript queda bloqueado: usa clases o `el.style`.

## ADR-048 · Unión por id en la app al chocar dos dispositivos, sin tabla de movimientos (11 dic. 2026)

**Contexto:** el punto 8 de pendientes (tabla de movimientos con unión por id) exigía SQL, migración y cambio del respaldo. El dueño eligió la versión mínima: unir en el cliente con los ids de la fase 1 (ADR de 25 nov.), sin tocar Supabase.

**Decisión:** la cuenta sigue guardada como un solo bloque con sello. Cada equipo guarda una *base*: lo último que subió o bajó (huella de cada fila, saldos de las cuentas, ajustes y disposición, con el sello de esa versión). Cuando otro dispositivo guardó antes, en vez de abrir «Resolver» se intenta una unión de tres vías (base, aquí, cuenta) dentro de un sobre estrecho; fuera de él todo queda como antes. Los saldos de una cuenta cambiada en los dos lados se unen por suma de diferencias (no se recalculan con tipos de cambio). Antes de aplicar se guarda una copia local propia.

**Consecuencias:** quien usa celular y PC deja de ver «Resolver» en el caso común. El primer choque tras actualizar sigue preguntando (aún no hay base). El mismo gasto anotado en los dos equipos queda duplicado. Los datos que viajan y la política de privacidad no cambian (la base vive solo en el equipo y se borra al cerrar sesión). Si algún día se hace la tabla real (fase 2), la base y esta lógica se sustituyen.

## ADR-049 · Ajustes menores tras la revisión de seguridad (12 dic. 2026)

**Contexto:** revisión de solo lectura del 12 dic. (RLS, permisos, funciones, funciones edge, CodeQL, dependencias). Sin fallos graves; cuatro ajustes menores, aprobados por el dueño.

**Decisión:** (1) `recordatorio_quitar` exige también el segundo paso (`private.mfa_ok()`), como `recordatorio_guardar` y `delete_my_account`; (2) `historial_validar` (función de disparador) pierde `EXECUTE` para `public`, `anon` y `authenticated`; ambos en `supabase/ajustes-seguridad.sql`, probados antes en `misoles-pruebas`; (3) el código de moneda que se pinta en el aviso del pago de tarjeta pasa por `esc()` (dos alertas de CodeQL `js/xss-through-dom`; la otra, en `cper-`, solo concatena números ya convertidos con `+`, falso positivo); (4) las funciones `tipo-cambio` y `recordatorios` siguen con `verify_jwt:false` y CORS `*` **a propósito**: una devuelve un dato público de SUNAT (caché de 15 min) y la otra la clave pública VAPID; su POST exige el secreto `x-cron`, comparado en tiempo constante.

**Revisado después (13 dic. 2026):** límites de intentos de acceso correctos para la beta; el captcha no debe activarse sin que la app envíe su token. De esa revisión salió que hace falta un SMTP propio antes de invitar testers (`docs/PENDIENTES.md`, punto 1).

## ADR-050 · «La tira»: el mes en celular es una tira de sumadora (12 dic. 2026)

**Contexto:** el dueño pidió que la app se vea mucho mejor, mirando apps de referencia. En el celular las cuentas (Yape, Plin, efectivo) quedaban bajo el pliegue. Probó un prototipo y aprobó implementarlo.

**Decisión:** solo en el estilo Cuadre y sin framework ni librerías. En celular, el total y las cuentas forman una sola tira de papel que sale de una ranura, antes del presupuesto (solo CSS: `order`). En cualquier tamaño: la tira se imprime una vez por sesión, el total rueda cuando cambia y un gasto anotado desde una cuenta sale impreso con el sello «Anotado» y una vibración corta. `#hL` tiene siempre el valor final; el contador es una capa encima que se retira sola. Con «reducir movimiento» no hay nada de esto.

**Consecuencias:** `dev/entorno-pruebas.js` fija `reducedMotion: reduce` para que las pruebas sean estables; `t171` lo activa. La línea impresa no se guarda: desaparece al volver a pintar. Escalón y Original no cambian. Se descartó crear un cuarto estilo.

## ADR-051 · «La tira, sin ruido»: menos cosas en la pantalla del celular (14 dic. 2026)

**Contexto:** el dueño pidió una interfaz limpia y minimalista. Vio dos direcciones en maqueta y eligió simplificar Cuadre («A, la tira») en vez de cambiar de cara.

**Decisión:** solo en Cuadre y por debajo de 900 px, la pantalla se limpia solo con CSS: sin cuadrícula ni bloque oscuro; el mes se cambia con ← → y la tira de meses queda en Resumen; el encabezado lleva marca, año y «Personalizar» (como ícono); «Cuadrar» y «Editar» pasan a enlaces discretos. El idioma se agregó a Ajustes (en todos los estilos), donde ya estaba el tema. Fuera de eso, computadora, Original y Escalón no cambian.

**Registro rápido (mismo alcance):** un gasto nuevo muestra clase, cuenta y grupo como fichas; tocar una abre sus opciones y «Ver todo» se recuerda (`cuadra-reg-todo`, preferencia del dispositivo). La cuenta sin elegir se ve siempre. Ingreso, ahorro, tarjeta, edición, pasos y frase no cambian.

**Consecuencias:** `t61` y `t82` cambian tema e idioma desde Ajustes en celular. Las pruebas entran con «Ver todo» puesto (`entorno-pruebas.js`); `t172` prueba el plegado.

**Computadora (mismo día):** tras verlo en el celular, el dueño pidió lo mismo en escritorio: sin cuadrícula ni bloque oscuro, cuentas en papel con ranura, «Cuadrar»/«Editar» discretos y el registro rápido plegado. La tira de meses, «Personalizar» con texto, «Tema» y el idioma se quedan en el encabezado, porque hay espacio.

## ADR-052 · Refinamiento del estilo Cuadre: más oficio, mismas funciones (15 dic. 2026)
**Contexto:** tras publicar la pantalla limpia (ADR-051), el dueño la vio «muy sencilla». Se probaron dos direcciones nuevas (billete y manta, solo maquetas) y las rechazó: quería **el estilo actual, un poco más sofisticado en el diseño, no en las funciones**.

**Decisión:** solo CSS, al final de `140-piel-cuadre.css` (solo Cuadre): fondo de papel cálido en claro; encabezado de cristal esmerilado; fichas con filo de luz y sombra en capas; rótulos de las cuatro cifras en frase normal y apagada; el mes y el total más grandes, ligeros y apretados; encabezados de ficha sin franja de color (punto con halo); barras más finas; botones principales que suben al pasar el cursor y se hunden al pulsar; anillo de foco doble. Se probó un grano de papel en la tira y se quitó: se veía como rayas.

**Consecuencias:** sin cambios de texto ni de estructura, así que las pruebas no cambian. Las tendencias consultadas (agencias y portafolios, no estudios) pesaron poco: calma y confianza, profundidad en capas y tipografía grande.

**Tercera vuelta (mismo día):** a petición del dueño, lo mismo en Movimientos y Tarjetas: la ficha «Este mes» pierde su caja y queda con un fondo apenas teñido; las insignias van en frase normal y sin borde; las cifras, más grandes y apretadas; la cara de cada tarjeta de crédito, un punto más oscura y con filo de luz. Al subir el título grande del mes a celular, la prueba `t61` falló en GitHub (otra tipografía): el título grande es solo de computadora.

**Cuarta vuelta (mismo día):** lo mismo en Ahorro (cuentas sin caja ni borde grueso), Ajustes (estilo, tema e idioma como un control segmentado con el rótulo arriba) y la barra del resumen del año (más fina).

**Quinta vuelta (mismo día):** la ventana de registrar (monto más ligero y con borde fino, sombra suave, asa en celular). Quedan sin tocar a propósito los gráficos (Chart.js los pinta aparte), la pantalla de acceso, la landing y `legal.html`.

**Sexta vuelta (mismo día):** la página legal (papel cálido en lugar de la cuadrícula fría y ficha con sombra suave) y la pantalla de acceso (solo títulos y campos; mantiene sus esquinas rectas, que fija t157). La landing (`inicio/`) ya estaba al nivel y no se tocó.

